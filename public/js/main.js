/**
 * ATLAS Main JavaScript
 * Core functionality for the contribution portal
 */

// Global variables
let currentQuantity = 1;
let wallet = null;
let connectedWalletName = null;
let connectedWalletAdapter = null;
let termsAccepted = false;
let currentStorySlide = 0;
let storyInterval = null;
let storyIntroCompleted = localStorage.getItem('storyIntroCompleted') === 'true';

// Configuration
const NFT_PRICE = 0.5; // SOL per NFT
const MAX_QUANTITY = 10;

    // Initialize when DOM is loaded
    document.addEventListener('DOMContentLoaded', function() {
        console.log('🚀 ATLAS Portal initialized');
        
        // Initialize story intro if not completed
        if (!storyIntroCompleted) {
            initStoryIntro();
        } else {
            // Hide story intro if already completed
            const storyIntro = document.getElementById('storyIntro');
            if (storyIntro) {
                storyIntro.style.display = 'none';
            }
        }
        
        // Restore wallet connection from localStorage
        restoreWalletConnection();
        
        // Setup event listeners
        setupEventListeners();
        
        // Load initial stats
        loadStats();
        
        // Check for available wallets
        checkAvailableWallets();
    });

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Quantity buttons
    const qtyButtons = document.querySelectorAll('.qty-btn');
    qtyButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const onclickAttr = this.getAttribute('onclick');
            const change = parseInt(onclickAttr.match(/-?\d+/)[0]);
            adjustQuantity(change);
        });
    });
    
    // Terms checkbox
    const termsCheckbox = document.getElementById('acceptTermsCheckbox');
    if (termsCheckbox) {
        termsCheckbox.addEventListener('change', updateAcceptButton);
    }
    
    // Modal close buttons
    const modalCloses = document.querySelectorAll('.modal-close');
    modalCloses.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal-overlay');
            modal.classList.remove('active');
        });
    });
    
    // Close modals on overlay click
    const modalOverlays = document.querySelectorAll('.modal-overlay');
    modalOverlays.forEach(overlay => {
        overlay.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });
}

/**
 * Adjust NFT quantity
 */
function adjustQuantity(change) {
    const newQuantity = currentQuantity + change;
    
    if (newQuantity >= 1 && newQuantity <= MAX_QUANTITY) {
        currentQuantity = newQuantity;
        updateDisplay();
    }
}

/**
 * Update display elements
 */
function updateDisplay() {
    // Update quantity display
    const qtyDisplay = document.getElementById('qtyDisplay');
    if (qtyDisplay) {
        qtyDisplay.textContent = currentQuantity;
    }
    
    // Update total display
    const totalDisplay = document.getElementById('totalDisplay');
    if (totalDisplay) {
        const total = (currentQuantity * NFT_PRICE).toFixed(1);
        totalDisplay.textContent = total + ' SOL';
    }
    
    // Update button states
    updateQuantityButtons();
}

/**
 * Update quantity button states
 */
function updateQuantityButtons() {
    const minusBtn = document.querySelector('.qty-btn[onclick*="adjustQuantity(-1)"]');
    const plusBtn = document.querySelector('.qty-btn[onclick*="adjustQuantity(1)"]');
    
    if (minusBtn) {
        minusBtn.disabled = currentQuantity <= 1;
    }
    if (plusBtn) {
        plusBtn.disabled = currentQuantity >= MAX_QUANTITY;
    }
}

/**
 * Load stats from server
 */
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        
        if (data.success) {
            // Update settlement grid
            const raisedDisplay = document.getElementById('totalRaisedDisplay');
            const supporterDisplay = document.getElementById('supporterCountDisplay');
            
            if (raisedDisplay) {
                raisedDisplay.textContent = data.stats.totalRaised + ' SOL';
            }
            if (supporterDisplay) {
                supporterDisplay.textContent = data.stats.uniqueContributors;
            }
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

/**
 * Check available wallets
 */
function checkAvailableWallets() {
    const availableWallets = window.walletManager ? window.walletManager.getAvailableWallets() : [];
    
    const walletGrid = document.getElementById('walletGrid');
    if (!walletGrid) return;
    
    walletGrid.innerHTML = '';
    
    if (availableWallets.length === 0) {
        walletGrid.innerHTML = `
            <div class="wallet-option unavailable" style="grid-column: 1 / -1;">
                <div class="wallet-icon">❌</div>
                <div class="wallet-name">No Wallets Found</div>
                <div class="wallet-desc">Please install Phantom or Solflare wallet extension</div>
            </div>
        `;
        return;
    }
    
    availableWallets.forEach(wallet => {
        const walletElement = document.createElement('div');
        walletElement.className = 'wallet-option';
        walletElement.innerHTML = `
            <div class="wallet-icon">${wallet.icon}</div>
            <div class="wallet-name">${wallet.name}</div>
            <div class="wallet-desc">Connect your ${wallet.name} wallet</div>
        `;
        walletElement.onclick = () => selectAndConnect(wallet.id);
        walletGrid.appendChild(walletElement);
    });
}

/**
 * Show wallet modal
 */
function showWalletModal() {
    checkAvailableWallets();
    const modal = document.getElementById('walletModal');
    if (modal) {
        modal.classList.add('active');
    }
}

/**
 * Hide wallet modal
 */
function hideWalletModal() {
    const modal = document.getElementById('walletModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Select and connect to wallet
 */
async function selectAndConnect(walletId) {
    console.log(`🔄 Connecting to ${walletId}...`);
    
    try {
        const result = await window.walletManager.connect(walletId);
        
        if (result && result.publicKey) {
            console.log(`✅ Connected to ${walletId}`);
            updateWalletUI(result.publicKey.toString());
            hideWalletModal();
            
            // Show purchase section
            const purchaseSection = document.getElementById('purchaseSection');
            if (purchaseSection) {
                purchaseSection.classList.add('show');
            }
            
            // Hide connect button
            const connectBtn = document.querySelector('.connect-btn');
            if (connectBtn) {
                connectBtn.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('❌ Connection failed:', error);
        showStatus('Connection failed: ' + error.message, 'error');
    }
}

/**
 * Update wallet UI
 */
function updateWalletUI(address) {
    const connectedEl = document.getElementById('walletConnected');
    if (connectedEl) {
        connectedEl.innerHTML = `
            <span class="connected-icon">💼</span>
            <span><strong>${window.walletManager.connectedWalletName}</strong>: ${address.slice(0, 8)}...${address.slice(-4)}</span>
            <button class="disconnect-btn" onclick="disconnectWallet()" style="margin-left: 15px; padding: 5px 12px; background: rgba(255,107,107,0.2); border: 1px solid #FF6B6B; color: #FF6B6B; border-radius: 4px; cursor: pointer; font-size: 12px; font-family: Rajdhani, sans-serif;">Disconnect</button>
        `;
        connectedEl.style.display = 'flex';
    }
    
    // Hide connect section
    const connectSection = document.querySelector('.connect-section');
    if (connectSection) {
        const btn = connectSection.querySelector('.connect-btn');
        if (btn) btn.style.display = 'none';
    }
    
    // Save to localStorage for persistence
    localStorage.setItem('connectedWallet', address);
    localStorage.setItem('connectedWalletName', window.walletManager.connectedWalletName);
}

/**
 * Disconnect wallet
 */
async function disconnectWallet() {
    console.log('🔌 Disconnecting wallet...');
    
    try {
        await window.walletManager.disconnect();
        
        // Clear UI
        const connectedEl = document.getElementById('walletConnected');
        if (connectedEl) {
            connectedEl.innerHTML = '';
            connectedEl.style.display = 'none';
        }
        
        // Show connect button
        const connectSection = document.querySelector('.connect-section');
        if (connectSection) {
            const btn = connectSection.querySelector('.connect-btn');
            if (btn) btn.style.display = 'block';
        }
        
        // Hide purchase section
        const purchaseSection = document.getElementById('purchaseSection');
        if (purchaseSection) {
            purchaseSection.classList.remove('show');
        }
        
        // Clear localStorage
        localStorage.removeItem('connectedWallet');
        localStorage.removeItem('connectedWalletName');
        
        console.log('✅ Wallet disconnected');
        showStatus('Wallet disconnected', 'success');
        
    } catch (error) {
        console.error('❌ Disconnect error:', error);
        showStatus('Disconnect error: ' + error.message, 'error');
    }
}

/**
 * Restore wallet connection from localStorage
 */
function restoreWalletConnection() {
    const savedWallet = localStorage.getItem('connectedWallet');
    const savedWalletName = localStorage.getItem('connectedWalletName');
    
    if (savedWallet && savedWalletName) {
        console.log('🔄 Attempting to restore wallet:', savedWalletName);
        
        // Show previously connected wallet (user needs to manually reconnect for security)
        const connectedEl = document.getElementById('walletConnected');
        if (connectedEl) {
            connectedEl.innerHTML = `
                <span class="connected-icon">💼</span>
                <span><strong>${savedWalletName}</strong>: ${savedWallet.slice(0, 8)}...${savedWallet.slice(-4)}</span>
                <span style="opacity: 0.6; font-size: 12px; margin-left: 10px;">(Click Connect to reconnect)</span>
                <button class="disconnect-btn" onclick="disconnectWallet()" style="margin-left: 15px; padding: 5px 12px; background: rgba(255,107,107,0.2); border: 1px solid #FF6B6B; color: #FF6B6B; border-radius: 4px; cursor: pointer; font-size: 12px; font-family: Rajdhani, sans-serif;">Disconnect</button>
            `;
            connectedEl.style.display = 'flex';
        }
        
        // Show purchase section
        const purchaseSection = document.getElementById('purchaseSection');
        if (purchaseSection) {
            purchaseSection.classList.add('show');
        }
        
        // Hide connect button
        const connectSection = document.querySelector('.connect-section');
        if (connectSection) {
            const btn = connectSection.querySelector('.connect-btn');
            if (btn) btn.style.display = 'none';
        }
    }
}

/**
 * Process purchase
 */
async function processPurchase() {
    console.log('🚀 Starting purchase process...');
    
    if (!window.walletManager || !window.walletManager.isConnected()) {
        showStatus('Please connect your wallet first', 'error');
        return;
    }
    
    if (!termsAccepted) {
        showTermsModal();
        return;
    }
    
    const totalAmount = currentQuantity * NFT_PRICE;
    console.log(`💰 Processing purchase: ${currentQuantity} NFT(s) for ${totalAmount} SOL`);
    
    try {
        // Show progress tracker
        const progressTracker = document.getElementById('progressTracker');
        if (progressTracker) {
            progressTracker.classList.add('show');
        }
        
        // Step 1: Validating balance
        updateProgressStep(0, 'active');
        await sleep(1000);
        
        // Step 2: Preparing transaction
        updateProgressStep(1, 'active');
        await sleep(1000);
        
        // Step 3: Simulating
        updateProgressStep(2, 'active');
        await sleep(1500);
        
        // Step 4: Recording consent
        updateProgressStep(3, 'active');
        await sleep(800);
        
        // Step 5: Awaiting signature
        updateProgressStep(4, 'active');
        
        // Simulate minting
        const mintResult = await simulateMint(currentQuantity);
        
        if (mintResult.success) {
            // Step 6: Transmitting
            updateProgressStep(5, 'active');
            await sleep(1500);
            
            // Step 7: Minting
            updateProgressStep(6, 'active');
            await sleep(2000);
            
            // Complete
            updateProgressStep(7, 'completed');
            
            showStatus(`✅ Successfully minted ${mintResult.successCount} NFT(s)! Transaction: ${mintResult.mintResults[0].signature.slice(0, 8)}...`, 'success');
            
            // Reload stats
            loadStats();
            
            // Reset after delay
            setTimeout(() => {
                resetProgressTracker();
                currentQuantity = 1;
                updateDisplay();
                termsAccepted = false;
            }, 3000);
            
        } else {
            showStatus('❌ Mint failed: ' + mintResult.error, 'error');
            resetProgressTracker();
        }
        
    } catch (error) {
        console.error('❌ Purchase error:', error);
        showStatus('Purchase failed: ' + error.message, 'error');
        resetProgressTracker();
    }
}

/**
 * Simulate mint process
 */
async function simulateMint(quantity) {
    try {
        const walletAddress = window.walletManager.getConnectedWallet().publicKey.toString();
        
        // Simulate API call to backend
        const response = await fetch('/api/candy-machine/mint', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                walletAddress: walletAddress,
                quantity: quantity
            })
        });
        
        const result = await response.json();
        return result;
        
    } catch (error) {
        console.error('❌ Mint simulation error:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Show terms modal
 */
function showTermsModal() {
    const modal = document.getElementById('termsModal');
    if (modal) {
        modal.classList.add('active');
    }
}

/**
 * Hide terms modal
 */
function hideTermsModal() {
    const modal = document.getElementById('termsModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Accept terms and proceed
 */
function acceptTermsAndProceed() {
    const checkbox = document.getElementById('acceptTermsCheckbox');
    if (checkbox && checkbox.checked) {
        termsAccepted = true;
        hideTermsModal();
        
        // Continue with purchase
        processPurchase();
    }
}

/**
 * Update accept button state
 */
function updateAcceptButton() {
    const checkbox = document.getElementById('acceptTermsCheckbox');
    const acceptBtn = document.getElementById('acceptBtn');
    
    if (checkbox && acceptBtn) {
        acceptBtn.disabled = !checkbox.checked;
    }
}

/**
 * Update progress step
 */
function updateProgressStep(stepIndex, status) {
    const step = document.querySelector(`[data-step="${stepIndex}"]`);
    if (!step) return;
    
    // Remove previous statuses
    step.classList.remove('active', 'completed');
    
    // Add new status
    if (status === 'active') {
        step.classList.add('active');
    } else if (status === 'completed') {
        step.classList.add('completed');
    }
}

/**
 * Reset progress tracker
 */
function resetProgressTracker() {
    const progressTracker = document.getElementById('progressTracker');
    if (progressTracker) {
        progressTracker.classList.remove('show');
    }
    
    // Reset all steps
    const steps = document.querySelectorAll('.progress-step');
    steps.forEach(step => {
        step.classList.remove('active', 'completed');
    });
}

/**
 * Show status message
 */
function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('statusMessage');
    if (!statusEl) return;
    
    statusEl.textContent = message;
    statusEl.className = `status-message ${type} show`;
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        statusEl.classList.remove('show');
    }, 5000);
}

/**
 * Initialize story intro
 */
function initStoryIntro() {
    console.log('🎬 Initializing story intro');
    
    // Start auto-rotation
    startStoryRotation();
    
    // Add touch/swipe support
    addStorySwipeSupport();
}

/**
 * Start story rotation
 */
function startStoryRotation() {
    if (storyInterval) {
        clearInterval(storyInterval);
    }
    
    storyInterval = setInterval(() => {
        nextStorySlide();
    }, 4000); // 4 seconds per slide
}

/**
 * Navigate to specific story slide
 */
function goToSlide(slideIndex) {
    if (slideIndex < 0 || slideIndex > 2) return;
    
    currentStorySlide = slideIndex;
    
    const slidesWrapper = document.querySelector('.story-slides-wrapper');
    const slides = document.querySelectorAll('.story-slide');
    const dots = document.querySelectorAll('.story-dot');
    
    if (!slidesWrapper || !slides || !dots) return;
    
    // Update slide position
    slidesWrapper.style.transform = `translateX(-${slideIndex * 100}%)`;
    
    // Update active states
    slides.forEach((slide, index) => {
        slide.classList.toggle('active', index === slideIndex);
    });
    
    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === slideIndex);
    });
    
    console.log(`📖 Story slide ${slideIndex + 1} activated`);
}

/**
 * Next story slide
 */
function nextStorySlide() {
    const nextIndex = (currentStorySlide + 1) % 3;
    goToSlide(nextIndex);
}

/**
 * Previous story slide
 */
function previousStorySlide() {
    const prevIndex = (currentStorySlide - 1 + 3) % 3;
    goToSlide(prevIndex);
}

/**
 * Skip intro
 */
function skipIntro() {
    console.log('⏭️ Skipping story intro');
    
    // Stop rotation
    if (storyInterval) {
        clearInterval(storyInterval);
        storyInterval = null;
    }
    
    // Hide intro
    const storyIntro = document.getElementById('storyIntro');
    if (storyIntro) {
        storyIntro.style.display = 'none';
    }
    
    // Mark as completed
    localStorage.setItem('storyIntroCompleted', 'true');
    storyIntroCompleted = true;
}

/**
 * Add swipe support for story intro
 */
function addStorySwipeSupport() {
    const storyIntro = document.getElementById('storyIntro');
    if (!storyIntro) return;
    
    let touchStartX = 0;
    let touchEndX = 0;
    
    storyIntro.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    });
    
    storyIntro.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    });
    
    function handleSwipe() {
        const swipeThreshold = 50;
        const diff = touchStartX - touchEndX;
        
        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0) {
                // Swipe left - next slide
                nextStorySlide();
            } else {
                // Swipe right - previous slide
                previousStorySlide();
            }
            
            // Reset timer on manual navigation
            if (storyInterval) {
                clearInterval(storyInterval);
                startStoryRotation();
            }
        }
    }
}

/**
 * Sleep utility
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Utility functions
 */
window.adjustQuantity = adjustQuantity;
window.showWalletModal = showWalletModal;
window.hideWalletModal = hideWalletModal;
window.selectAndConnect = selectAndConnect;
window.disconnectWallet = disconnectWallet;
window.processPurchase = processPurchase;
window.showTermsModal = showTermsModal;
window.hideTermsModal = hideTermsModal;
window.acceptTermsAndProceed = acceptTermsAndProceed;
window.updateAcceptButton = updateAcceptButton;