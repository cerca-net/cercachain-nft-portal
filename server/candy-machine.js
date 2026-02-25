/**
 * ATLAS Candy Machine Module - Simplified Version
 * Handles NFT minting simulation for testing
 */

const database = require('./database');
const { getClientIP, getCountryFromIP } = require('./api');

const NFT_PRICE = 0.5; // SOL per NFT
const TOTAL_SUPPLY = 1000;

/**
 * Simulate NFT minting process
 */
async function mintNFTs(buyerAddress, quantity, req) {
    try {
        console.log(`🎨 Starting mint simulation for ${buyerAddress} - ${quantity} NFT(s)`);
        
        // Validate inputs
        if (!buyerAddress || quantity <= 0 || quantity > 10) {
            throw new Error('Invalid mint parameters');
        }
        
        // Check if we have available NFTs
        const totalMinted = await database.getTotalMinted();
        if (totalMinted >= TOTAL_SUPPLY) {
            throw new Error('All NFTs have been minted');
        }
        
        if (totalMinted + quantity > TOTAL_SUPPLY) {
            throw new Error(`Only ${TOTAL_SUPPLY - totalMinted} NFTs remaining`);
        }
        
        // Simulate minting process
        const mintResults = [];
        const startNumber = totalMinted + 1;
        
        for (let i = 0; i < quantity; i++) {
            const mintNumber = startNumber + i;
            const mintAddress = 'ATLAS_NFT_' + mintNumber + '_' + Date.now();
            const signature = 'mock_sig_' + Math.random().toString(36).substr(2, 16);
            
            console.log(`   📦 Simulating mint NFT #${mintNumber}...`);
            
            mintResults.push({
                mintNumber: mintNumber,
                mintAddress: mintAddress,
                signature: signature,
                name: `ATLAS Commerce Supporter #${mintNumber}`,
                uri: `https://atlas.io/metadata/${mintNumber}.json`
            });
        }

        const totalAmount = (quantity * NFT_PRICE).toFixed(2);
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
            signature: mintResults[0].signature,
            country: countryData.country,
            countryCode: countryData.code,
            ipAddress: clientIP
        });
        
        console.log(`\n🎉 Mint simulation completed!`);
        console.log(`   ✅ Successfully simulated: ${successCount}/${quantity} NFTs`);
        console.log(`   💰 Total amount: ${totalAmount} SOL`);
        
        return {
            success: true,
            mintResults: mintResults,
            totalAmount: totalAmount,
            successCount: successCount,
            errors: []
        };
        
    } catch (error) {
        console.error('❌ Error in mint simulation:', error);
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
function getCandyMachineConfig() {
    return {
        price: NFT_PRICE,
        treasuryAddress: '25z9LAfBQ4CbqHGvkkcK1B9J5cFALt43GDCqEdk8efxZ',
        supply: TOTAL_SUPPLY,
        sellerFeeBasisPoints: 500, // 5%
        creators: [
            {
                address: 'ATLAS_MINTING_AUTHORITY',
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
 * Get mint stats
 */
async function getMintStats() {
    try {
        const totalMinted = await database.getTotalMinted();
        const totalAvailable = TOTAL_SUPPLY - totalMinted;
        
        return {
            success: true,
            stats: {
                totalMinted: totalMinted,
                totalAvailable: totalAvailable,
                percentageMinted: (totalMinted / TOTAL_SUPPLY * 100).toFixed(2),
                pricePerNft: NFT_PRICE
            }
        };
    } catch (error) {
        console.error('Error getting mint stats:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Get purchase history for specific wallet
 */
async function getPurchaseHistory(walletAddress) {
    try {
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
        
        return {
            success: true,
            walletAddress: walletAddress,
            purchases: formattedPurchases,
            totalPurchases: purchases.length,
            totalNfts: purchases.reduce((sum, p) => sum + p.quantity, 0),
            totalAmount: purchases.reduce((sum, p) => sum + p.amount, 0)
        };
    } catch (error) {
        console.error('Error fetching purchase history:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

module.exports = {
    mintNFTs,
    getCandyMachineConfig,
    getPurchaseHistory
};