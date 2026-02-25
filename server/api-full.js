/**
 * ATLAS API Routes
 * REST API endpoints for the contribution portal
 */

const express = require('express');
const router = express.Router();
const database = require('./database');
const blockchain = require('./blockchain-service');

// Get client IP address
function getClientIP(req) {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }
    return req.connection.remoteAddress || req.socket.remoteAddress || '127.0.0.1';
}

// Simple country lookup from IP (using free API in production, basic lookup here)
async function getCountryFromIP(ip) {
    // Skip localhost and private IPs
    if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
        return { country: 'Local', code: 'LOCAL' };
    }
    
    try {
        // Use free ip-api.com (no API key needed, 45 requests/min limit)
        const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode`);
        const data = await response.json();
        
        if (data.status === 'success') {
            return { country: data.country, code: data.countryCode };
        }
    } catch (error) {
        console.error('IP lookup error:', error.message);
    }
    
    return { country: 'Unknown', code: 'XX' };
}

// Get combined stats from database + blockchain
router.get('/stats', async (req, res) => {
    try {
        const [dbStats, treasuryBalance] = await Promise.all([
            database.getStats(),
            blockchain.getTreasuryBalance()
        ]);
        const totalMinted = await database.getTotalMinted();
        
        res.json({
            success: true,
            stats: {
                uniqueContributors: dbStats.unique_contributors || 0,
                totalNfts: totalMinted,
                totalRaised: dbStats.total_raised || 0,
                treasuryBalance: treasuryBalance,
                lastUpdated: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get purchase history for specific wallet
router.get('/purchases/:walletAddress', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        
        if (!walletAddress || walletAddress.length < 32) {
            return res.status(400).json({ success: false, error: 'Invalid wallet address' });
        }
        
        const purchases = await database.getPurchaseHistory(walletAddress);
        
        res.json({
            success: true,
            purchases: purchases,
            walletAddress: walletAddress
        });
    } catch (error) {
        console.error('Error fetching purchases:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get community data (for dashboard)
router.get('/community', async (req, res) => {
    try {
        const [recentActivity, countryStats] = await Promise.all([
            database.getRecentActivity(20),
            database.getCountryStats()
        ]);
        
        res.json({
            success: true,
            recentActivity: recentActivity,
            countryStats: countryStats,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching community data:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get contributor map data
router.get('/contributors/map', async (req, res) => {
    try {
        const countryStats = await database.getCountryStats();
        
        res.json({
            success: true,
            mapData: countryStats,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching map data:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get contributor activity data
router.get('/contributors/activity', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const activity = await database.getRecentActivity(limit);
        
        res.json({
            success: true,
            activity: activity,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching activity:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get on-chain achievements
router.get('/achievements', async (req, res) => {
    try {
        const stats = await database.getStats();
        const contributorCount = stats.unique_contributors || 0;
        const totalRaised = stats.total_raised || 0;
        const totalNfts = stats.total_nfts || 0;
        
        const achievements = [
            {
                id: 'first_contributor',
                name: 'First Contributor',
                description: 'Welcome the first community contributor',
                unlocked: contributorCount >= 1,
                progress: Math.min(100, contributorCount * 100),
                threshold: 1,
                currentValue: contributorCount
            },
            {
                id: 'community_builder',
                name: 'Community Builder',
                description: 'Reached 10 contributors',
                unlocked: contributorCount >= 10,
                progress: Math.min(100, (contributorCount / 10) * 100),
                threshold: 10,
                currentValue: contributorCount
            },
            {
                id: 'momentum_builder',
                name: 'Momentum Builder',
                description: 'Reached 50 contributors',
                unlocked: contributorCount >= 50,
                progress: Math.min(100, (contributorCount / 50) * 100),
                threshold: 50,
                currentValue: contributorCount
            },
            {
                id: 'community_hub',
                name: 'Community Hub',
                description: 'Reached 100 contributors',
                unlocked: contributorCount >= 100,
                progress: Math.min(100, (contributorCount / 100) * 100),
                threshold: 100,
                currentValue: contributorCount
            },
            {
                id: 'funded_development',
                name: 'Funded Development',
                description: 'Reached 10 SOL raised',
                unlocked: totalRaised >= 10,
                progress: Math.min(100, (totalRaised / 10) * 100),
                threshold: 10,
                currentValue: totalRaised
            },
            {
                id: 'treasury_backed',
                name: 'Treasury Backed',
                description: 'Reached 50 SOL raised',
                unlocked: totalRaised >= 50,
                progress: Math.min(100, (totalRaised / 50) * 100),
                threshold: 50,
                currentValue: totalRaised
            }
        ];
        
        res.json({
            success: true,
            achievements: achievements,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching achievements:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get blockchain stats
router.get('/blockchain', async (req, res) => {
    try {
        const blockchainStats = await blockchain.getBlockchainStats();
        res.json(blockchainStats);
    } catch (error) {
        console.error('Error fetching blockchain stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get oracle stats (for dashboard)
router.get('/oracle/achievements', async (req, res) => {
    try {
        const stats = await database.getStats();
        const contributorCount = stats.unique_contributors || 0;
        const totalRaised = stats.total_raised || 0;
        
        const achievements = [
            {
                id: 'first_contributor',
                name: 'Genesis Supporter',
                description: 'First contributor to ATLAS development',
                unlocked: contributorCount >= 1,
                progress: Math.min(100, contributorCount * 100),
                threshold: 1,
                currentValue: contributorCount
            },
            {
                id: 'community_builder',
                name: 'Community Builder',
                description: 'Reached 10 contributors',
                unlocked: contributorCount >= 10,
                progress: Math.min(100, (contributorCount / 10) * 100),
                threshold: 10,
                currentValue: contributorCount
            },
            {
                id: 'momentum_builder',
                name: 'Momentum Builder',
                description: 'Reached 50 contributors',
                unlocked: contributorCount >= 50,
                progress: Math.min(100, (contributorCount / 50) * 100),
                threshold: 50,
                currentValue: contributorCount
            },
            {
                id: 'community_hub',
                name: 'Community Hub',
                description: 'Reached 100 contributors',
                unlocked: contributorCount >= 100,
                progress: Math.min(100, (contributorCount / 100) * 100),
                threshold: 100,
                currentValue: contributorCount
            },
            {
                id: 'funding_tier_1',
                name: 'Development Funded',
                description: 'Reached 10 SOL in contributions',
                unlocked: totalRaised >= 10,
                progress: Math.min(100, (totalRaised / 10) * 100),
                threshold: 10,
                currentValue: totalRaised
            },
            {
                id: 'funding_tier_2',
                name: 'Major Milestone',
                description: 'Reached 50 SOL in contributions',
                unlocked: totalRaised >= 50,
                progress: Math.min(100, (totalRaised / 50) * 100),
                threshold: 50,
                currentValue: totalRaised
            }
        ];
        
        res.json({
            success: true,
            achievements: achievements,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching oracle achievements:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get oracle leaderboard (for dashboard)
router.get('/oracle/leaderboard', async (req, res) => {
    try {
        const allPurchases = await database.getAllPurchases();
        const leaderboard = {};
        
        // Aggregate by wallet address
        allPurchases.forEach(purchase => {
            const address = purchase.wallet_address;
            if (!leaderboard[address]) {
                leaderboard[address] = {
                    wallet_address: address,
                    total_contributions: 0,
                    total_nfts: 0,
                    total_sol: 0
                };
            }
            leaderboard[address].total_contributions++;
            leaderboard[address].total_nfts += purchase.quantity;
            leaderboard[address].total_sol += purchase.amount;
        });
        
        // Convert to array and sort
        const sortedLeaderboard = Object.values(leaderboard)
            .sort((a, b) => b.total_sol - a.total_sol)
            .map((entry, index) => ({
                ...entry,
                rank: index + 1
            }));
        
        res.json({
            success: true,
            leaderboard: sortedLeaderboard,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = {
    router,
    getClientIP,
    getCountryFromIP
};