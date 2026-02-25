/**
 * ATLAS Candy Machine Module
 * Handles NFT minting with Metaplex SDK and IP geolocation
 */

const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const { Metaplex, keypairIdentity, bundlrStorage } = require('@metaplex-foundation/js');
const database = require('./database');
const blockchain = require('./blockchain-service');
const { getClientIP, getCountryFromIP } = require('./api');

const NETWORK = process.env.SOLANA_NETWORK || 'https://api.devnet.solana.com';
const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS || '25z9LAfBQ4CbqHGvkkcK1B9J5cFALt43GDCqEdk8efxZ';
const NFT_PRICE = 0.5; // SOL per NFT

// Minting keypair (should be stored securely in production)
// This is a demo keypair - replace with your actual minting keypair
const MINTING_KEYPAIR = Keypair.generate();

let metaplex = null;
let connection = null;

function getMetaplex() {
    if (!metaplex) {
        connection = new Connection(NETWORK, 'confirmed');
        metaplex = Metaplex.make(connection)
            .use(keypairIdentity(MINTING_KEYPAIR))
            .use(bundlrStorage());
    }
    return metaplex;
}

/**
 * Initialize candy machine configuration
 */
function getCandyMachineConfig() {
    return {
        price: NFT_PRICE,
        treasuryAddress: TREASURY_ADDRESS,
        supply: 1000,
        sellerFeeBasisPoints: 500, // 5%
        creators: [
            {
                address: MINTING_KEYPAIR.publicKey.toString(),
                share: 100,
                verified: true
            }
        ],
        collection: {
            name: 'ATLAS Commerce Supporter',
            family: 'ATLAS',
            symbol: 'ATLAS-CS'
        }
    };
}

/**
 * Get next available NFT number
 */
async function getNextAvailableNFT() {
    try {
        // Query database for next unminted NFT
        const db = require('./database');
        const mintedNFTs = await new Promise((resolve, reject) => {
            const sqlite3 = require('sqlite3').verbose();
            const db = new sqlite3.Database(path.join(__dirname, 'nft_purchases.db'));
            
            db.all(`SELECT id FROM nft_state WHERE minted = 1 ORDER BY id`, (err, rows) => {
                if (err) reject(err);
                else resolve(rows.map(row => row.id));
                db.close();
            });
        });
        
        // Find first available number (0-999)
        for (let i = 0; i < 1000; i++) {
            if (!mintedNFTs.includes(i)) {
                return i;
            }
        }
        
        return -1; // No available NFTs
    } catch (error) {
        console.error('Error getting next available NFT:', error);
        return -1;
    }
}

/**
 * Generate NFT metadata
 */
function generateNFTMetadata(nftNumber) {
    const config = getCandyMachineConfig();
    
    return {
        name: `${config.collection.name} #${nftNumber}`,
        symbol: config.collection.symbol,
        description: 'Digital collectible acknowledging community support for ATLAS development',
        image: `https://atlas.io/assets/nft-${nftNumber}.png`, // Update with actual IPFS URI
        attributes: [
            {
                trait_type: 'Type',
                value: 'Genesis'
            },
            {
                trait_type: 'Rarity',
                value: 'Common'
            },
            {
                trait_type: 'Collection',
                value: config.collection.name
            },
            {
                trait_type: 'Number',
                value: nftNumber.toString()
            }
        ],
        properties: {
            files: [
                {
                    uri: `https://atlas.io/assets/nft-${nftNumber}.png`,
                    type: 'image/png'
                }
            ],
            category: 'image',
            creators: config.creators
        }
    };
}

/**
 * Mint NFTs using Metaplex
 */
async function mintNFTs(buyerAddress, quantity, req) {
    try {
        console.log(`🎨 Starting mint process for ${buyerAddress} - ${quantity} NFT(s)`);
        
        const metaplex = getMetaplex();
        const config = getCandyMachineConfig();
        
        // Validate inputs
        if (!buyerAddress || quantity <= 0 || quantity > 10) {
            throw new Error('Invalid mint parameters');
        }
        
        // Check if buyer has sufficient balance
        const buyerPubkey = new PublicKey(buyerAddress);
        const buyerBalance = await metaplex.connection.getBalance(buyerPubkey);
        const requiredAmount = quantity * config.price * 1000000000; // Convert to lamports
        
        if (buyerBalance < requiredAmount) {
            throw new Error(`Insufficient balance. Required: ${config.price * quantity} SOL, Available: ${buyerBalance / 1000000000} SOL`);
        }
        
        const mintResults = [];
        const errors = [];
        
        // Mint each NFT
        for (let i = 0; i < quantity; i++) {
            try {
                const currentMintNumber = await getNextAvailableNFT();
                
                if (currentMintNumber === -1) {
                    throw new Error('No available NFTs remaining');
                }
                
                console.log(`   📦 Minting NFT #${currentMintNumber + 1}...`);
                
                // Generate NFT metadata
                const nftName = `${config.collection.name} #${currentMintNumber + 1}`;
                const nftUri = `https://atlas.io/metadata/${currentMintNumber}.json`; // Update with actual IPFS URI
                
                // Create NFT with Metaplex
                const createResult = await metaplex.nfts().create({
                    uri: nftUri,
                    name: nftName,
                    sellerFeeBasisPoints: config.sellerFeeBasisPoints,
                    isMutable: false,
                    creators: config.creators.map(creator => ({
                        address: new PublicKey(creator.address),
                        verified: creator.verified,
                        share: creator.share
                    })),
                    // This is key: mint to buyer's wallet
                    tokenOwner: buyerAddress,
                    // Link to collection if available
                    collection: config.collection ? { address: new PublicKey(config.creators[0].address), updateAuthority: metaplex.identity() } : undefined,
                });

                if (createResult && createResult.nft) {
                    const nft = createResult.nft;
                    const mintAddress = nft.address.toString();
                    const signature = createResult.response?.signature || 'local';
                    
                    console.log(`   ✅ NFT #${currentMintNumber + 1} minted!`);
                    console.log(`   📍 Mint Address: ${mintAddress}`);
                    console.log(`   🔗 TX: ${signature}`);
                    
                    mintResults.push({
                        mintNumber: currentMintNumber + 1,
                        mintAddress: mintAddress,
                        signature: signature,
                        name: nftName,
                        uri: nftUri
                    });

                    // Mark NFT as minted in database
                    await database.markNFTMinted(currentMintNumber + 1);
                } else {
                    throw new Error('NFT creation returned undefined result');
                }
                
            } catch (mintError) {
                console.error(`   ❌ Error minting NFT #${currentMintNumber + 1}:`, mintError.message);
                console.error('   Full error:', mintError);
                errors.push({
                    mintNumber: currentMintNumber + 1,
                    error: mintError.message
                });
            }
        }

        const totalAmount = (quantity * config.price).toFixed(2);
        const successCount = mintResults.length;
        
        // Get IP and country for geographic tracking
        const clientIP = getClientIP(req);
        let countryData = { country: 'Unknown', code: 'XX' };
        try {
            countryData = await getCountryFromIP(clientIP);
        } catch (e) {
            console.warn('Could not determine country:', e.message);
        }
        
        // Save purchase record with location data
        await database.savePurchase({
            walletAddress: buyerAddress,
            quantity: successCount,
            amount: totalAmount,
            date: new Date().toISOString(),
            signature: mintResults.length > 0 ? mintResults[0].signature : 'local',
            country: countryData.country,
            countryCode: countryData.code,
            ipAddress: clientIP
        });
        
        // Update oracle with new contribution
        try {
            const allPurchases = await database.getAllPurchases();
            const totalRaised = allPurchases.reduce((sum, p) => sum + parseFloat(p.amount), 0);
            const uniqueContributors = new Set(allPurchases.map(p => p.wallet_address)).size;
            
            // Get current balance from treasury
            let currentBalance = totalRaised;
            try {
                const balance = await blockchain.getTreasuryBalance();
                currentBalance = balance;
            } catch (e) {}
            
            // Update oracle treasury data (if oracle module exists)
            try {
                const oracle = require('./oracle');
                oracle.updateTreasury(totalRaised, currentBalance);
                oracle.checkContributorAchievements(uniqueContributors);
            } catch (e) {
                console.log('Oracle not available, skipping update');
            }
            
        } catch (oracleError) {
            console.warn('Error updating oracle:', oracleError.message);
        }

        console.log(`\n🎉 Mint process completed!`);
        console.log(`   ✅ Successfully minted: ${successCount}/${quantity} NFTs`);
        console.log(`   💰 Total amount: ${totalAmount} SOL`);
        
        return {
            success: true,
            mintResults: mintResults,
            totalAmount: totalAmount,
            successCount: successCount,
            errors: errors
        };
        
    } catch (error) {
        console.error('❌ Error in mint process:', error);
        return {
            success: false,
            error: error.message,
            mintResults: [],
            errors: [error]
        };
    }
}

/**
 * Get candy machine configuration
 */
router.get('/config', (req, res) => {
    try {
        const config = getCandyMachineConfig();
        res.json({
            success: true,
            config: config
        });
    } catch (error) {
        console.error('Error getting candy machine config:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Get mint stats
 */
router.get('/stats', async (req, res) => {
    try {
        const totalMinted = await database.getTotalMinted();
        const totalAvailable = 1000 - totalMinted;
        
        res.json({
            success: true,
            stats: {
                totalMinted: totalMinted,
                totalAvailable: totalAvailable,
                percentageMinted: (totalMinted / 1000 * 100).toFixed(2),
                pricePerNft: NFT_PRICE
            }
        });
    } catch (error) {
        console.error('Error getting mint stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Get purchase history for specific wallet
 */
router.get('/history/:walletAddress', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        
        if (!walletAddress || walletAddress.length < 32) {
            return res.status(400).json({ success: false, error: 'Invalid wallet address' });
        }
        
        const purchases = await database.getPurchaseHistory(walletAddress);
        
        // Format for candy machine response
        const formattedPurchases = purchases.map(purchase => ({
            signature: purchase.signature,
            date: purchase.date,
            quantity: purchase.quantity,
            amount: purchase.amount,
            country: purchase.country,
            countryCode: purchase.country_code
        }));
        
        res.json({
            success: true,
            walletAddress: walletAddress,
            purchases: formattedPurchases,
            totalPurchases: purchases.length,
            totalNfts: purchases.reduce((sum, p) => sum + p.quantity, 0),
            totalAmount: purchases.reduce((sum, p) => sum + p.amount, 0)
        });
    } catch (error) {
        console.error('Error fetching purchase history:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = {
    mintNFTs,
    getCandyMachineConfig,
    generateNFTMetadata
};