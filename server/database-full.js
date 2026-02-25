/**
 * ATLAS NFT Database Module
 * Handles SQLite operations for contribution tracking
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'nft_purchases.db');
const db = new sqlite3.Database(DB_PATH);

// Initialize database schema
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS purchases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        wallet_address TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        signature TEXT,
        country TEXT,
        country_code TEXT,
        ip_address TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS nft_state (
        id INTEGER PRIMARY KEY,
        minted INTEGER NOT NULL DEFAULT 0
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    )`);

    // Add columns if they don't exist (for existing databases)
    db.run(`ALTER TABLE purchases ADD COLUMN country TEXT`, (err) => { /* ignore if exists */ });
    db.run(`ALTER TABLE purchases ADD COLUMN country_code TEXT`, (err) => { /* ignore if exists */ });
    db.run(`ALTER TABLE purchases ADD COLUMN ip_address TEXT`, (err) => { /* ignore if exists */ });

    // Initialize 1000 NFT states
    for (let i = 0; i < 1000; i++) {
        db.run(`INSERT OR IGNORE INTO nft_state (id, minted) VALUES (?, 0)`, [i]);
    }
});

// Database operations
function savePurchase(purchase) {
    return new Promise((resolve, reject) => {
        db.run(
            `INSERT INTO purchases (wallet_address, quantity, amount, date, signature, country, country_code, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                purchase.walletAddress, 
                purchase.quantity, 
                purchase.amount, 
                purchase.date, 
                purchase.signature,
                purchase.country || null,
                purchase.countryCode || null,
                purchase.ipAddress || null
            ],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function getPurchaseHistory(walletAddress) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT * FROM purchases WHERE wallet_address = ? ORDER BY date DESC`,
            [walletAddress],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getAllPurchases() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM purchases ORDER BY date DESC`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

function markNFTMinted(mintNumber) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE nft_state SET minted = 1 WHERE id = ?`, [mintNumber], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
}

function getTotalMinted() {
    return new Promise((resolve, reject) => {
        db.get(`SELECT SUM(quantity) as total FROM purchases`, (err, row) => {
            if (err) reject(err);
            else resolve(row.total || 0);
        });
    });
}

function getStats() {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT 
                COUNT(DISTINCT wallet_address) as unique_contributors,
                SUM(quantity) as total_nfts,
                SUM(amount) as total_raised
            FROM purchases`,
            (err, row) => {
                if (err) reject(err);
                else resolve(row || { unique_contributors: 0, total_nfts: 0, total_raised: 0 });
            }
        );
    });
}

function getContributorCount() {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT COUNT(DISTINCT wallet_address) as count FROM purchases`,
            (err, row) => {
                if (err) reject(err);
                else resolve(row.count || 0);
            }
        );
    });
}

function getCountryStats() {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT 
                country_code as code,
                country as name,
                COUNT(DISTINCT wallet_address) as contributor_count,
                SUM(quantity) as nft_count,
                SUM(amount) as total_sol
            FROM purchases 
            WHERE country_code IS NOT NULL
            GROUP BY country_code, country
            ORDER BY contributor_count DESC`,
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getRecentActivity(limit = 20) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT 
                wallet_address,
                quantity,
                amount,
                date,
                country,
                country_code
            FROM purchases 
            ORDER BY date DESC 
            LIMIT ?`,
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function saveCollectionAddress(address) {
    return new Promise((resolve, reject) => {
        db.run(
            `INSERT OR REPLACE INTO config (key, value) VALUES ('collection_address', ?)`,
            [address],
            function(err) {
                if (err) reject(err);
                else resolve(this.changes);
            }
        );
    });
}

function getCollectionAddress() {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT value FROM config WHERE key = 'collection_address'`,
            (err, row) => {
                if (err) reject(err);
                else resolve(row ? row.value : null);
            }
        );
    });
}

// Add sample data for testing
async function addSampleData() {
    try {
        const samplePurchases = [
            {
                walletAddress: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
                quantity: 1,
                amount: 0.5,
                date: '2026-02-15T10:30:00.000Z',
                signature: 'test_sig_1',
                country: 'United States',
                countryCode: 'US',
                ipAddress: '85.123.45.67'
            },
            {
                walletAddress: '9ZzP8qW3FjVeLmKNRfBvYjLrEi9MHTXcFQVpYkxhqCm',
                quantity: 2,
                amount: 1.0,
                date: '2026-02-16T14:20:00.000Z',
                signature: 'test_sig_2',
                country: 'Germany',
                countryCode: 'DE',
                ipAddress: '91.45.67.89'
            },
            {
                walletAddress: '3KmkA7hvqG2wL8j1mNpQvR4yX6oB9tE0sA',
                quantity: 1,
                amount: 0.5,
                date: '2026-02-17T09:15:00.000Z',
                signature: 'test_sig_3',
                country: 'Japan',
                countryCode: 'JP',
                ipAddress: '133.55.77.99'
            }
        ];

        for (const purchase of samplePurchases) {
            await savePurchase(purchase);
        }
        console.log('✓ Sample data added successfully');
    } catch (error) {
        console.error('Error adding sample data:', error);
    }
}

module.exports = {
    savePurchase,
    getPurchaseHistory,
    getAllPurchases,
    markNFTMinted,
    getTotalMinted,
    getStats,
    getContributorCount,
    getCountryStats,
    getRecentActivity,
    saveCollectionAddress,
    getCollectionAddress,
    addSampleData
};