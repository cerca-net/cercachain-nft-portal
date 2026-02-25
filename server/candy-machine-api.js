/**
 * ATLAS Candy Machine API Routes - Simplified Version
 * Handles mint simulation
 */

const express = require('express');
const router = express.Router();
const database = require('./database');
const { getClientIP, getCountryFromIP } = require('./api');

const NFT_PRICE = 0.5; // SOL per NFT
const TOTAL_SUPPLY = 1000;

/**
 * Simulate NFT minting
 */
router.post('/mint', async (req, res) => {
    try {
        const { walletAddress, quantity } = req.body;
        
        // Validate inputs
        if (!walletAddress || !quantity || quantity <= 0 || quantity > 10) {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid parameters. Wallet address and quantity (1-10) required.' 
            });
        }
        
        // Check if we have available NFTs
        const totalMinted = await database.getTotalMinted();
        if (totalMinted >= TOTAL_SUPPLY) {
            return res.status(400).json({ 
                success: false, 
                error: 'All NFTs have been minted' 
            });
        }
        
        if (totalMinted + quantity > TOTAL_SUPPLY) {
            return res.status(400).json({ 
                success: false, 
                error: `Only ${TOTAL_SUPPLY - totalMinted} NFTs remaining` 
            });
        }
        
        // Simulate minting process
        const mintResults = [];
        const startNumber = totalMinted + 1;
        
        for (let i = 0; i < quantity; i++) {
            const mintNumber = startNumber + i;
            const mintAddress = 'ATLAS_NFT_' + mintNumber + '_' + Date.now();
            const signature = 'mock_sig_' + Math.random().toString(36).substr(2, 16);
            
            mintResults.push({
                mintNumber: mintNumber,
                mintAddress: mintAddress,
                signature: signature,
                name: `ATLAS Commerce Supporter #${mintNumber}`,
                uri: `https://atlas.io/metadata/${mintNumber}.json`
            });
        }

        const totalAmount = (quantity * NFT_PRICE).toFixed(2);
        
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
            walletAddress: walletAddress,
            quantity: quantity,
            amount: totalAmount,
            date: new Date().toISOString(),
            signature: mintResults[0].signature,
            country: countryData.country,
            countryCode: countryData.code,
            ipAddress: clientIP
        });
        
        console.log(`🎉 Mint simulation completed! ${quantity} NFT(s) for ${totalAmount} SOL`);
        
        res.json({
            success: true,
            mintResults: mintResults,
            totalAmount: totalAmount,
            successCount: quantity,
            errors: []
        });
        
    } catch (error) {
        console.error('❌ Error in mint simulation:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            mintResults: [],
            errors: [error]
        });
    }
});

/**
 * Get mint stats
 */
router.get('/stats', async (req, res) => {
    try {
        const totalMinted = await database.getTotalMinted();
        const totalAvailable = TOTAL_SUPPLY - totalMinted;
        
        res.json({
            success: true,
            stats: {
                totalMinted: totalMinted,
                totalAvailable: totalAvailable,
                percentageMinted: (totalMinted / TOTAL_SUPPLY * 100).toFixed(2),
                pricePerNft: NFT_PRICE
            }
        });
    } catch (error) {
        console.error('Error getting mint stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Get candy machine configuration
 */
router.get('/config', (req, res) => {
    try {
        const config = {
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
 * Get purchase history for specific wallet
 */
router.get('/history/:walletAddress', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        
        if (!walletAddress || walletAddress.length < 32) {
            return res.status(400).json({ success: false, error: 'Invalid wallet address' });
        }
        
        const result = await require('./candy-machine').getPurchaseHistory(walletAddress);
        res.json(result);
        
    } catch (error) {
        console.error('Error fetching purchase history:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;