/**
 * ATLAS Wallet Manager - Simplified Version
 * Handles wallet connections for Phantom and Solflare
 */

class WalletManager {
    constructor() {
        this.connectedWallet = null;
        this.connectedWalletName = null;
        this.connectedWalletAdapter = null;
        this.wallets = {
            phantom: {
                name: 'Phantom',
                icon: '👻',
                connector: () => this.connectPhantom(),
                disconnector: () => this.disconnectPhantom()
            },
            solflare: {
                name: 'Solflare',
                icon: '☀️',
                connector: () => this.connectSolflare(),
                disconnector: () => this.disconnectSolflare()
            }
        };
    }

    /**
     * Get available wallets
     */
    getAvailableWallets() {
        const available = [];
        
        // Check Phantom
        if (typeof window !== 'undefined' && window.solana && window.solana.isPhantom) {
            available.push({
                id: 'phantom',
                name: this.wallets.phantom.name,
                icon: this.wallets.phantom.icon
            });
        }
        
        // Check Solflare
        if (typeof window !== 'undefined' && window.solflare && window.solflare.isSolflare) {
            available.push({
                id: 'solflare',
                name: this.wallets.solflare.name,
                icon: this.wallets.solflare.icon
            });
        }
        
        return available;
    }

    /**
     * Connect to specific wallet
     */
    async connect(walletId) {
        try {
            if (!this.wallets[walletId]) {
                throw new Error(`Unknown wallet: ${walletId}`);
            }
            
            console.log(`🔗 Connecting to ${this.wallets[walletId].name}...`);
            
            const result = await this.wallets[walletId].connector();
            
            if (result && result.publicKey) {
                this.connectedWallet = result;
                this.connectedWalletName = this.wallets[walletId].name;
                this.connectedWalletAdapter = this.wallets[walletId];
                
                console.log(`✅ Connected to ${this.connectedWalletName}`);
                console.log(`📍 Address: ${result.publicKey.toString()}`);
                
                // Save to localStorage for persistence
                if (typeof window !== 'undefined') {
                    localStorage.setItem('connectedWallet', result.publicKey.toString());
                    localStorage.setItem('connectedWalletName', this.connectedWalletName);
                }
                
                return result;
            } else {
                throw new Error('Connection failed - no public key returned');
            }
            
        } catch (error) {
            console.error('Wallet connection error:', error);
            throw error;
        }
    }

    /**
     * Disconnect current wallet
     */
    async disconnect() {
        try {
            if (this.connectedWalletAdapter && this.connectedWalletAdapter.disconnector) {
                await this.connectedWalletAdapter.disconnector();
            }
            
            this.connectedWallet = null;
            this.connectedWalletName = null;
            this.connectedWalletAdapter = null;
            
            // Clear localStorage
            if (typeof window !== 'undefined') {
                localStorage.removeItem('connectedWallet');
                localStorage.removeItem('connectedWalletName');
            }
            
            console.log('✅ Wallet disconnected');
            
        } catch (error) {
            console.error('Wallet disconnection error:', error);
            throw error;
        }
    }

    /**
     * Connect to Phantom wallet
     */
    async connectPhantom() {
        if (!window.solana || !window.solana.isPhantom) {
            throw new Error('Phantom wallet not detected');
        }
        
        try {
            // Request connection
            const response = await window.solana.connect();
            
            if (response && response.publicKey) {
                return {
                    publicKey: response.publicKey,
                    isConnected: true,
                    provider: window.solana
                };
            } else {
                throw new Error('Phantom connection failed');
            }
            
        } catch (error) {
            console.error('Phantom connection error:', error);
            throw new Error(`Phantom connection failed: ${error.message}`);
        }
    }

    /**
     * Disconnect from Phantom wallet
     */
    async disconnectPhantom() {
        if (window.solana && window.solana.disconnect) {
            await window.solana.disconnect();
        }
    }

    /**
     * Connect to Solflare wallet
     */
    async connectSolflare() {
        if (!window.solflare || !window.solflare.isSolflare) {
            throw new Error('Solflare wallet not detected');
        }
        
        try {
            // Request connection
            const response = await window.solflare.connect();
            
            if (response && response.publicKey) {
                return {
                    publicKey: response.publicKey,
                    isConnected: true,
                    provider: window.solflare
                };
            } else {
                throw new Error('Solflare connection failed');
            }
            
        } catch (error) {
            console.error('Solflare connection error:', error);
            throw new Error(`Solflare connection failed: ${error.message}`);
        }
    }

    /**
     * Disconnect from Solflare wallet
     */
    async disconnectSolflare() {
        if (window.solflare && window.solflare.disconnect) {
            await window.solflare.disconnect();
        }
    }

    /**
     * Get wallet configuration
     */
    getWalletConfig(walletId) {
        return this.wallets[walletId] || null;
    }

    /**
     * Check if wallet is connected
     */
    isConnected() {
        return this.connectedWallet !== null;
    }

    /**
     * Get connected wallet info
     */
    getConnectedWallet() {
        if (!this.isConnected()) {
            return null;
        }
        
        return {
            publicKey: this.connectedWallet.publicKey,
            name: this.connectedWalletName,
            provider: this.connectedWallet.provider
        };
    }

    /**
     * Restore wallet connection from localStorage
     */
    restoreConnection() {
        if (typeof window === 'undefined') return null;
        
        const savedWallet = localStorage.getItem('connectedWallet');
        const savedWalletName = localStorage.getItem('connectedWalletName');
        
        if (savedWallet && savedWalletName) {
            return {
                publicKey: savedWallet,
                name: savedWalletName,
                status: 'disconnected'
            };
        }
        
        return null;
    }
}

// Create global instance
const walletManager = new WalletManager();

// Make available globally
if (typeof window !== 'undefined') {
    window.walletManager = walletManager;
}

module.exports = walletManager;