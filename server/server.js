/**
 * ATLAS NFT Contribution Portal Server
 * Express server for the ATLAS community support platform
 */

const express = require('express');
const path = require('path');
const cors = require('cors');
const database = require('./database');
const blockchain = require('./blockchain-service');
const apiRouter = require('./api').router;
const candyMachineRouter = require('./candy-machine-api');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
app.use('/api', apiRouter);
app.use('/api/candy-machine', candyMachineRouter);

// Route for contributors map page
app.get('/contributors', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'contributors.html'));
});

// Route for dashboard page
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'dashboard.html'));
});

// Route for purchase history page
app.get('/purchase-history', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'purchase-history.html'));
});

// Route for terms page
app.get('/terms', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'terms.html'));
});

// Route for privacy page
app.get('/privacy', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'privacy.html'));
});

// Route for risk page (create if needed)
app.get('/risk', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'risk.html'));
});

// Additional API endpoint for NFT history
app.get('/api/nfts', (req, res) => {
    res.json({
        success: true,
        message: 'ATLAS Commerce Supporter Collection',
        totalSupply: 1000,
        pricePerNft: 0.5,
        currency: 'SOL',
        treasuryAddress: blockchain.TREASURY_ADDRESS
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'ATLAS NFT Portal is running',
        timestamp: new Date().toISOString(),
        network: blockchain.NETWORK.includes('devnet') ? 'devnet' : 'mainnet'
    });
});

// Root route - serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ 
        success: false, 
        error: 'Internal server error',
        message: err.message 
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ 
        success: false, 
        error: 'Route not found' 
    });
});

// Start server
app.listen(PORT, async () => {
    console.log(`\n🚀 ATLAS NFT Portal Server Starting...`);
    console.log(`📍 Server running on http://localhost:${PORT}`);
    console.log(`🔗 Network: ${blockchain.NETWORK.includes('devnet') ? 'devnet' : 'mainnet'}`);
    console.log(`💰 Treasury: ${blockchain.TREASURY_ADDRESS}`);
    
    try {
        // Add sample data for testing
        await database.addSampleData();
        
        // Test database connection
        const stats = await database.getStats();
        console.log(`📊 Current Stats - Contributors: ${stats.unique_contributors}, NFTs: ${stats.total_nfts}, SOL: ${stats.total_raised}`);
        
        console.log(`\n✅ Server fully operational!`);
        console.log(`\n📋 Available endpoints:`);
        console.log(`   Main:     http://localhost:${PORT}/`);
        console.log(`   Dashboard: http://localhost:${PORT}/dashboard`);
        console.log(`   Map:      http://localhost:${PORT}/contributors`);
        console.log(`   History:  http://localhost:${PORT}/purchase-history`);
        console.log(`   Health:   http://localhost:${PORT}/health`);
        console.log(`\n🎉 Ready for contributions!`);
        
    } catch (error) {
        console.error('❌ Error during server startup:', error);
        process.exit(1);
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    process.exit(0);
});

process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err);
    process.exit(1);
});

module.exports = app;