/**
 * ATLAS Blockchain Service
 * Queries Solana blockchain for real-time data
 */

const { Connection, PublicKey } = require('@solana/web3.js');

const NETWORK = process.env.SOLANA_NETWORK || 'https://api.devnet.solana.com';
const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS || '25z9LAfBQ4CbqHGvkkcK1B9J5cFALt43GDCqEdk8efxZ';

let connection = null;

function getConnection() {
    if (!connection) {
        connection = new Connection(NETWORK, 'confirmed');
    }
    return connection;
}

/**
 * Get treasury wallet balance in SOL
 */
async function getTreasuryBalance() {
    try {
        const conn = getConnection();
        const treasuryPubkey = new PublicKey(TREASURY_ADDRESS);
        const balance = await conn.getBalance(treasuryPubkey);
        return balance / 1000000000; // Convert lamports to SOL
    } catch (error) {
        console.error('Error fetching treasury balance:', error.message);
        return 0;
    }
}

/**
 * Get transaction count for treasury wallet
 */
async function getTreasuryTransactionCount() {
    try {
        const conn = getConnection();
        const treasuryPubkey = new PublicKey(TREASURY_ADDRESS);
        const signatures = await conn.getSignaturesForAddress(treasuryPubkey, { limit: 1000 });
        return signatures.length;
    } catch (error) {
        console.error('Error fetching transaction count:', error.message);
        return 0;
    }
}

/**
 * Get recent transactions for treasury
 */
async function getRecentTransactions(limit = 10) {
    try {
        const conn = getConnection();
        const treasuryPubkey = new PublicKey(TREASURY_ADDRESS);
        const signatures = await conn.getSignaturesForAddress(treasuryPubkey, { limit });
        
        const transactions = [];
        for (const sig of signatures) {
            transactions.push({
                signature: sig.signature,
                blockTime: sig.blockTime,
                slot: sig.slot,
                date: sig.blockTime ? new Date(sig.blockTime * 1000).toISOString() : null
            });
        }
        
        return transactions;
    } catch (error) {
        console.error('Error fetching recent transactions:', error.message);
        return [];
    }
}

/**
 * Get collection mint count by checking treasury received transactions
 * This counts unique incoming SOL transfers to the treasury
 */
async function getCollectionMintCount() {
    try {
        const conn = getConnection();
        const treasuryPubkey = new PublicKey(TREASURY_ADDRESS);
        
        // Get all signatures for treasury
        const signatures = await conn.getSignaturesForAddress(treasuryPubkey, { limit: 1000 });
        
        let mintCount = 0;
        
        // For each signature, check if it's an incoming transfer of 0.5 SOL (NFT price)
        for (const sig of signatures.slice(0, 100)) {
            try {
                const tx = await conn.getParsedTransaction(sig.signature, { maxSupportedTransactionVersion: 0 });
                
                if (tx && tx.meta && !tx.meta.err) {
                    // Check if this is a transfer TO treasury
                    const preBalances = tx.meta.preBalances;
                    const postBalances = tx.meta.postBalances;
                    
                    // Find treasury index
                    const treasuryIndex = tx.transaction.message.accountKeys.findIndex(
                        key => key.pubkey.toString() === TREASURY_ADDRESS
                    );
                    
                    if (treasuryIndex >= 0) {
                        const balanceDiff = postBalances[treasuryIndex] - preBalances[treasuryIndex];
                        const solDiff = balanceDiff / 1000000000;
                        
                        // If treasury received ~0.5 SOL (with tolerance for fees), count as mint
                        if (solDiff >= 0.49 && solDiff <= 0.55) {
                            mintCount++;
                        } else if (solDiff > 0.55) {
                            // Multiple NFTs purchased
                            mintCount += Math.round(solDiff / 0.5);
                        }
                    }
                }
            } catch (e) {
                // Skip failed transaction parsing
                continue;
            }
        }
        
        return mintCount;
    } catch (error) {
        console.error('Error fetching mint count:', error.message);
        return 0;
    }
}

/**
 * Get comprehensive blockchain stats
 */
async function getBlockchainStats() {
    try {
        const [balance, txCount, recentTx] = await Promise.all([
            getTreasuryBalance(),
            getTreasuryTransactionCount(),
            getRecentTransactions(10)
        ]);
        
        return {
            success: true,
            stats: {
                treasury: TREASURY_ADDRESS,
                treasuryBalance: balance.toFixed(4),
                transactionCount: txCount,
                recentTransactions: recentTx,
                network: NETWORK.includes('devnet') ? 'devnet' : 'mainnet',
                lastUpdated: new Date().toISOString()
            }
        };
    } catch (error) {
        console.error('Error fetching blockchain stats:', error);
        return {
            success: false,
            error: error.message,
            stats: null
        };
    }
}

module.exports = {
    getConnection,
    getTreasuryBalance,
    getTreasuryTransactionCount,
    getRecentTransactions,
    getCollectionMintCount,
    getBlockchainStats,
    TREASURY_ADDRESS,
    NETWORK
};