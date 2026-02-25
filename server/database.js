/**
 * ATLAS In-Memory Database
 * Simple memory-based storage for development/testing
 */

class InMemoryDatabase {
    constructor() {
        this.purchases = [];
        this.nftState = [];
        this.config = {};
        this.nextId = 1;
        
        // Initialize 1000 NFT states
        for (let i = 0; i < 1000; i++) {
            this.nftState.push({ id: i, minted: false });
        }
        
        // Add sample data
        this.addSampleData();
    }
    
    addSampleData() {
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
        
        samplePurchases.forEach(purchase => {
            this.savePurchase(purchase);
        });
    }
    
    savePurchase(purchase) {
        const newPurchase = {
            id: this.nextId++,
            wallet_address: purchase.walletAddress,
            quantity: purchase.quantity,
            amount: purchase.amount,
            date: purchase.date,
            signature: purchase.signature,
            country: purchase.country || null,
            country_code: purchase.countryCode || null,
            ip_address: purchase.ipAddress || null
        };
        
        this.purchases.push(newPurchase);
        return newPurchase.id;
    }
    
    getPurchaseHistory(walletAddress) {
        return this.purchases.filter(p => p.wallet_address === walletAddress);
    }
    
    getAllPurchases() {
        return [...this.purchases]; // Return copy
    }
    
    markNFTMinted(mintNumber) {
        if (mintNumber >= 0 && mintNumber < this.nftState.length) {
            this.nftState[mintNumber].minted = true;
            return 1;
        }
        return 0;
    }
    
    getTotalMinted() {
        return this.purchases.reduce((sum, p) => sum + p.quantity, 0);
    }
    
    getStats() {
        const uniqueContributors = new Set(this.purchases.map(p => p.wallet_address)).size;
        const totalNfts = this.getTotalMinted();
        const totalRaised = this.purchases.reduce((sum, p) => sum + p.amount, 0);
        
        return {
            unique_contributors: uniqueContributors,
            total_nfts: totalNfts,
            total_raised: totalRaised
        };
    }
    
    getContributorCount() {
        return new Set(this.purchases.map(p => p.wallet_address)).size;
    }

    getRecentActivity(limit = 20) {
        // Get the most recent purchases, but remove duplicates by ID
        const uniquePurchases = new Map();
        this.purchases.forEach(purchase => {
            uniquePurchases.set(purchase.id, purchase);
        });
        const sortedPurchases = Array.from(uniquePurchases.values())
            .sort((a, b) => b.id - a.id)
            .slice(0, limit);

        return sortedPurchases;
    }
    
    getCountryStats() {
        const countryMap = {};
        
        this.purchases.forEach(purchase => {
            if (purchase.country_code && purchase.country) {
                const key = purchase.country_code;
                if (!countryMap[key]) {
                    countryMap[key] = {
                        code: key,
                        name: purchase.country,
                        contributor_count: 0,
                        nft_count: 0,
                        total_sol: 0
                    };
                }
                
                countryMap[key].contributor_count++;
                countryMap[key].nft_count += purchase.quantity;
                countryMap[key].total_sol += purchase.amount;
            }
        });
        
        return Object.values(countryMap)
            .sort((a, b) => b.contributor_count - a.contributor_count);
    }
    
    getRecentActivity(limit = 20) {
        const uniquePurchases = new Map();
        this.purchases.forEach(purchase => {
            uniquePurchases.set(purchase.wallet_address, purchase);
        });
        return Array.from(uniquePurchases.values())
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, limit);
    }
    
    saveCollectionAddress(address) {
        this.config.collection_address = address;
        return 1;
    }
    
    getCollectionAddress() {
        return this.config.collection_address || null;
    }
}

// Export singleton instance
const database = new InMemoryDatabase();

module.exports = {
    savePurchase: (purchase) => database.savePurchase(purchase),
    getPurchaseHistory: (walletAddress) => database.getPurchaseHistory(walletAddress),
    getAllPurchases: () => database.getAllPurchases(),
    markNFTMinted: (mintNumber) => database.markNFTMinted(mintNumber),
    getTotalMinted: () => database.getTotalMinted(),
    getStats: () => database.getStats(),
    getContributorCount: () => database.getContributorCount(),
    getCountryStats: () => database.getCountryStats(),
    getRecentActivity: (limit) => database.getRecentActivity(limit),
    saveCollectionAddress: (address) => database.saveCollectionAddress(address),
    getCollectionAddress: () => database.getCollectionAddress(),
    addSampleData: () => database.addSampleData()
};