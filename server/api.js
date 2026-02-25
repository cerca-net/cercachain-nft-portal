/**
 * ATLAS API Routes - Simplified Version
 * REST API endpoints without heavy dependencies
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

// Simple country lookup (mock for now)
async function getCountryFromIP(ip) {
    // Skip localhost and private IPs
    if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
        return { country: 'Local', code: 'LOCAL' };
    }
    
    // Mock country data for testing
    const mockCountries = [
        { country: 'United States', code: 'US' },
        { country: 'Germany', code: 'DE' },
        { country: 'Japan', code: 'JP' },
        { country: 'United Kingdom', code: 'GB' },
        { country: 'Canada', code: 'CA' }
    ];
    
    return mockCountries[Math.floor(Math.random() * mockCountries.length)];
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

// Get roadmap data
router.get('/roadmap', async (req, res) => {
    try {
        const roadmap = [
            {
                date: 'Q1 2026',
                title: 'Foundation Phase',
                description: 'Core blockchain infrastructure, wallet integration, and basic NFT minting system.',
                status: 'in-progress'
            },
            {
                date: 'Q2 2026',
                title: 'Community Launch',
                description: 'Achievements system, global contributor map, and community engagement features.',
                status: 'future'
            },
            {
                date: 'Q3 2026',
                title: 'Governance Integration',
                description: 'DAO voting system, treasury management, and community proposal system.',
                status: 'future'
            },
            {
                date: 'Q4 2026',
                title: 'Mainnet Migration',
                description: 'Transition from devnet to mainnet with enhanced security and scalability.',
                status: 'future'
            }
        ];

        res.json({
            success: true,
            roadmap: roadmap,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching roadmap:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Oracle roadmap endpoint (for dashboard)
router.get('/oracle/roadmap', async (req, res) => {
    try {
        const roadmap = [
            {
                date: 'Q1 2026',
                title: 'Foundation Phase',
                description: 'Core blockchain infrastructure, wallet integration, and basic NFT minting system.',
                status: 'in-progress'
            },
            {
                date: 'Q2 2026',
                title: 'Community Launch',
                description: 'Achievements system, global contributor map, and community engagement features.',
                status: 'future'
            },
            {
                date: 'Q3 2026',
                title: 'Governance Integration',
                description: 'DAO voting system, treasury management, and community proposal system.',
                status: 'future'
            },
            {
                date: 'Q4 2026',
                title: 'Mainnet Migration',
                description: 'Transition from devnet to mainnet with enhanced security and scalability.',
                status: 'future'
            }
        ];

        res.json({
            success: true,
            roadmap: roadmap,
            lastUpdated: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching roadmap:', error);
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
                currentValue: contributorCount,
                threshold: 1
            },
            {
                id: 'community_builder',
                name: 'Community Builder',
                description: 'Reached 10 contributors',
                unlocked: contributorCount >= 10,
                currentValue: contributorCount,
                threshold: 10
            },
            {
                id: 'momentum_builder',
                name: 'Momentum Builder',
                description: 'Reached 50 contributors',
                unlocked: contributorCount >= 50,
                currentValue: contributorCount,
                threshold: 50
            },
            {
                id: 'community_hub',
                name: 'Community Hub',
                description: 'Reached 100 contributors',
                unlocked: contributorCount >= 100,
                currentValue: contributorCount,
                threshold: 100
            },
            {
                id: 'funded_development',
                name: 'Funded Development',
                description: 'Reached 10 SOL raised',
                unlocked: totalRaised >= 10,
                currentValue: totalRaised,
                threshold: 10
            },
            {
                id: 'treasury_backed',
                name: 'Treasury Backed',
                description: 'Reached 50 SOL raised',
                unlocked: totalRaised >= 50,
                currentValue: totalRaised,
                threshold: 50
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

// Oracle leaderboard endpoint (for dashboard)
router.get('/oracle/leaderboard', async (req, res) => {
    try {
        const purchases = await database.getAllPurchases();
        const leaderboard = {};

        purchases.forEach(purchase => {
            const address = purchase.wallet_address;
            if (!leaderboard[address]) {
                leaderboard[address] = {
                    wallet_address: address,
                    total_nfts: 0,
                    total_sol: 0,
                    contributions: 0
                };
            }
            leaderboard[address].total_nfts += purchase.quantity;
            leaderboard[address].total_sol += purchase.amount;
            leaderboard[address].contributions += 1;
        });

        const sortedLeaderboard = Object.values(leaderboard)
            .sort((a, b) => b.total_sol - a.total_sol)
            .slice(0, 10)
            .map((item, index) => ({
                rank: index + 1,
                wallet_address: item.wallet_address,
                total_nfts: item.total_nfts,
                total_sol: item.total_sol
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

// Oracle achievements endpoint (for dashboard)
router.get('/oracle/achievements', async (req, res) => {
    try {
        const stats = await database.getStats();
        const purchases = await database.getAllPurchases();
        const contributorCount = stats.unique_contributors || purchases.length;
        const totalRaised = stats.total_raised || 0;
        const totalNfts = stats.total_nfts || 0;

        const achievements = [
            {
                id: 'first_contributor',
                name: 'First Contributor',
                description: 'Welcome the first community contributor',
                unlocked: contributorCount >= 1,
                currentValue: contributorCount,
                threshold: 1
            },
            {
                id: 'community_builder',
                name: 'Community Builder',
                description: 'Reached 10 contributors',
                unlocked: contributorCount >= 10,
                currentValue: contributorCount,
                threshold: 10
            },
            {
                id: 'momentum_builder',
                name: 'Momentum Builder',
                description: 'Reached 50 contributors',
                unlocked: contributorCount >= 50,
                currentValue: contributorCount,
                threshold: 50
            },
            {
                id: 'community_hub',
                name: 'Community Hub',
                description: 'Reached 100 contributors',
                unlocked: contributorCount >= 100,
                currentValue: contributorCount,
                threshold: 100
            },
            {
                id: 'funded_development',
                name: 'Funded Development',
                description: 'Reached 10 SOL raised',
                unlocked: totalRaised >= 10,
                currentValue: totalRaised,
                threshold: 10
            },
            {
                id: 'treasury_backed',
                name: 'Treasury Backed',
                description: 'Reached 50 SOL raised',
                unlocked: totalRaised >= 50,
                currentValue: totalRaised,
                threshold: 50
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

module.exports = {
    router,
    getClientIP,
    getCountryFromIP
};