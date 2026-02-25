/**
 * 游戏UI控制器
 * 处理交互逻辑、界面更新和用户反馈
 */
class GameUIController {
    constructor() {
        this.systemStatus = null;
        this.selectedTier = null;
        this.tierCosts = {
            bronze: { min: 0.1, max: 0.5, name: '青铜' },
            silver: { min: 0.5, max: 1.0, name: '白银' },
            gold: { min: 1.0, max: 2.5, name: '黄金' },
            platinum: { min: 2.5, max: null, name: '铂金' }
        };
        
        this.eventListeners = {};
        this.timers = {};
        this.modals = {};
        this.isInitialized = false;
    }
    
    init() {
        if (this.isInitialized) return;
        
        // 等待增强系统初始化
        this.waitForEnhancedSystem().then(() => {
            this.setupEventListeners();
            this.updateUI();
            this.startPeriodicUpdates();
            this.isInitialized = true;
            
            // 显示欢迎消息
            this.showNotification('欢迎来到 Cercachain 增强体验版！', 'info');
            
            // 如果是新玩家，显示教程
            const saveData = localStorage.getItem('enhancedSystem');
            if (!saveData || !JSON.parse(saveData).tutorialCompleted) {
                this.showTutorial();
            }
            
            console.log('游戏UI控制器已初始化');
        }).catch(error => {
            console.error('初始化游戏UI失败:', error);
        });
    }
    
    waitForEnhancedSystem() {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 50; // 最多等待5秒
            
            const checkSystem = () => {
                attempts++;
                
                if (window.enhancedSystem && window.enhancedSystem.isInitialized) {
                    resolve();
                } else if (attempts >= maxAttempts) {
                    reject(new Error('增强系统初始化超时'));
                } else {
                    setTimeout(checkSystem, 100);
                }
            };
            
            checkSystem();
        });
    }
    
    setupEventListeners() {
        // 贡献层级选择
        document.querySelectorAll('.tier-card').forEach(card => {
            card.addEventListener('click', () => {
                this.selectTier(card.dataset.tier);
            });
        });
        
        // 贡献按钮
        document.getElementById('contributeBtn').addEventListener('click', () => {
            this.processContribution();
        });
        
        // 邮箱和金额输入验证
        document.getElementById('email').addEventListener('input', this.validateForm.bind(this));
        document.getElementById('amount').addEventListener('input', this.validateForm.bind(this));
        
        // 导航按钮
        document.getElementById('saveBtn').addEventListener('click', this.showSaveDialog.bind(this));
        document.getElementById('loadBtn').addEventListener('click', this.showLoadDialog.bind(this));
        document.getElementById('settingsBtn').addEventListener('click', this.showSettingsDialog.bind(this));
        document.getElementById('walletBtn').addEventListener('click', connectWallet.bind(this));
        
        // 任务系统按钮
        document.getElementById('refreshTasksBtn').addEventListener('click', this.refreshTasks.bind(this));
        document.getElementById('newTaskBtn').addEventListener('click', this.createNewTask.bind(this));
        
        // 社交系统按钮
        document.getElementById('findConnectionsBtn').addEventListener('click', this.findNewConnections.bind(this));
        document.getElementById('viewAllConnectionsBtn').addEventListener('click', this.viewAllConnections.bind(this));
        
        // 随机事件按钮
        document.getElementById('checkEventsBtn').addEventListener('click', this.checkRandomEvents.bind(this));
        
        // 技能树点击事件
        document.querySelectorAll('.skill').forEach(skill => {
            skill.addEventListener('click', () => {
                this.tryUpgradeSkill(skill.dataset.skill);
            });
        });
        
        // 系统事件监听
        this.setupSystemEventListeners();
    }
    
    setupSystemEventListeners() {
        // 等级提升事件
        document.addEventListener('playerLevelUp', (event) => {
            this.updatePlayerLevel();
            this.showCelebrationEffect('level-up', event.detail);
        });
        
        // 成就解锁事件
        document.addEventListener('achievementUnlocked', (event) => {
            this.updateAchievements();
            this.showCelebrationEffect('achievement', event.detail);
        });
        
        // 任务完成事件
        document.addEventListener('taskCompleted', (event) => {
            this.updateTaskList();
            this.showNotification(`任务完成: ${event.detail.name}`, 'success');
        });
        
        // 技能升级事件
        document.addEventListener('skillUpgraded', (event) => {
            this.updateSkillTree();
            this.showNotification(`技能升级: ${event.detail.skill.name}`, 'success');
        });
        
        // 随机事件触发
        document.addEventListener('newRandomEvent', (event) => {
            this.updateRandomEvents();
        });
        
        // 社交连接事件
        document.addEventListener('connectionCreated', (event) => {
            this.updateConnectionsList();
            this.showNotification(`新连接: ${event.detail.name}`, 'info');
        });
        
        // 难度变化事件
        document.addEventListener('difficultyChanged', (event) => {
            this.updateDifficultyDisplay();
            this.showNotification(`难度已调整为: ${event.detail.difficultyLevel}`, 'info');
        });
    }
    
    selectTier(tierId) {
        // 移除之前的选中状态
        document.querySelectorAll('.tier-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // 添加新的选中状态
        document.querySelector(`[data-tier="${tierId}"]`).classList.add('selected');
        
        // 更新选中的层级
        this.selectedTier = tierId;
        const tierInfo = this.tierCosts[tierId];
        
        // 更新表单
        document.getElementById('selectedTier').value = tierInfo.name;
        document.getElementById('amount').min = tierInfo.min;
        document.getElementById('amount').placeholder = tierInfo.min;
        
        // 如果没有最大值，则移除最大限制
        if (tierInfo.max === null) {
            document.getElementById('amount').removeAttribute('max');
        } else {
            document.getElementById('amount').max = tierInfo.max;
        }
        
        // 验证表单
        this.validateForm();
        
        // 显示选择反馈
        this.showNotification(`已选择${tierInfo.name}层级`, 'info');
    }
    
    validateForm() {
        const email = document.getElementById('email').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const contributeBtn = document.getElementById('contributeBtn');
        
        // 基本验证
        const isValidEmail = email && email.includes('@');
        const isValidAmount = amount && amount > 0;
        
        // 如果选择了层级，验证金额是否在层级范围内
        let isValidAmountForTier = true;
        if (this.selectedTier && isValidAmount) {
            const tierInfo = this.tierCosts[this.selectedTier];
            if (tierInfo.min && amount < tierInfo.min) {
                isValidAmountForTier = false;
            }
            if (tierInfo.max && amount > tierInfo.max) {
                isValidAmountForTier = false;
            }
        }
        
        // 启用/禁用提交按钮
        contributeBtn.disabled = !(isValidEmail && isValidAmountForTier);
        
        return contributeBtn.disabled === false;
    }
    
    async processContribution() {
        if (!this.validateForm()) {
            this.showNotification('请填写所有必填字段', 'error');
            return;
        }
        
        const email = document.getElementById('email').value;
        const amount = parseFloat(document.getElementById('amount').value);
        
        try {
            // 显示加载状态
            this.showLoading(true);
            
            // 调用原始贡献函数
            const result = await sendContribution();
            
            if (result.success) {
                // 添加玩家经验（基于贡献金额和当前难度）
                const difficultyMultiplier = window.enhancedSystem.difficultySystem.getDifficultyMultipliers().contributionReward;
                const experienceGained = Math.round(amount * 100 * difficultyMultiplier);
                window.enhancedSystem.progressSystem.addExperience(experienceGained);
                
                // 创建贡献任务
                window.enhancedSystem.taskSystem.createTask('contribution', amount);
                
                // 显示成功消息
                this.showStatus(`
                    <div class="success-message">
                        <h3>✅ 贡献已发送！</h3>
                        <p>交易: ${result.signature.slice(0, 20)}...</p>
                        <p><strong>金额:</strong> ${amount} SOL</p>
                        <p><strong>获得经验:</strong> ${experienceGained} XP</p>
                        <p>您的NFT将很快铸造到: ${wallet.publicKey.toString().slice(0, 8)}...</p>
                        <p class="note">📝 注意: 本地测试环境下，NFT铸造是模拟的。在生产环境中，NFT将通过Candy Machine铸造。</p>
                    </div>
                `, 'success');
                
                // 创建贡献完成事件
                const contributionEvent = {
                    amount: amount,
                    timestamp: new Date(),
                    tier: this.selectedTier,
                    experience: experienceGained
                };
                
                document.dispatchEvent(new CustomEvent('contributionCompleted', {
                    detail: contributionEvent
                }));
                
                // 重置表单
                document.getElementById('contributionForm').reset();
                document.querySelectorAll('.tier-card').forEach(card => {
                    card.classList.remove('selected');
                });
                this.selectedTier = null;
                this.validateForm();
                
            } else {
                throw new Error(result.error);
            }
            
        } catch (error) {
            console.error('贡献错误:', error);
            this.showStatus(`
                <div class="error-message">
                    <h3>❌ 贡献失败</h3>
                    <p>错误: ${error.message}</p>
                </div>
            `, 'error');
        } finally {
            this.showLoading(false);
        }
    }
    
    showLoading(show) {
        const loadingElement = document.getElementById('loading');
        loadingElement.style.display = show ? 'block' : 'none';
    }
    
    showStatus(message, type) {
        const statusElement = document.getElementById('statusMessage');
        
        if (message) {
            statusElement.innerHTML = message;
            statusElement.className = 'card ' + type;
            statusElement.style.display = 'block';
            
            // 滚动到状态消息
            statusElement.scrollIntoView({ behavior: 'smooth' });
            
            // 对于成功消息，自动隐藏
            if (type === 'success') {
                setTimeout(() => {
                    statusElement.style.display = 'none';
                }, 10000);
            }
        } else {
            statusElement.style.display = 'none';
        }
    }
    
    showNotification(message, type = 'info', duration = 5000) {
        const container = document.getElementById('notificationContainer');
        
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-message">${message}</div>
        `;
        
        // 添加到容器
        container.appendChild(notification);
        
        // 自动移除
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-out forwards';
            setTimeout(() => {
                if (container.contains(notification)) {
                    container.removeChild(notification);
                }
            }, 300);
        }, duration);
    }
    
    updateUI() {
        this.updatePlayerLevel();
        this.updateTaskList();
        this.updateSkillTree();
        this.updateConnectionsList();
        this.updateRandomEvents();
        this.updateDifficultyDisplay();
    }
    
    updatePlayerLevel() {
        if (!window.enhancedSystem || !window.enhancedSystem.progressSystem) return;
        
        const progressSystem = window.enhancedSystem.progressSystem;
        const level = progressSystem.getPlayerLevel();
        const experience = progressSystem.getPlayerExperience();
        const progress = progressSystem.getProgressToNextLevel();
        
        // 更新UI元素
        document.getElementById('playerLevel').textContent = level;
        document.getElementById('currentXP').textContent = Math.round(progress.current);
        document.getElementById('nextLevelXP').textContent = progress.total;
        document.getElementById('xpProgress').style.width = `${progress.progress * 100}%`;
        
        // 更新玩家头像（基于等级）
        const avatar = document.getElementById('playerAvatar');
        if (level < 10) {
            avatar.textContent = 'P';
            avatar.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
        } else if (level < 25) {
            avatar.textContent = 'S';
            avatar.style.background = 'linear-gradient(135deg, #3498db, #9b59b6)';
        } else if (level < 50) {
            avatar.textContent = 'G';
            avatar.style.background = 'linear-gradient(135deg, #f39c12, #e74c3c)';
        } else {
            avatar.textContent = 'L';
            avatar.style.background = 'linear-gradient(135deg, #f1c40f, #e67e22)';
        }
    }
    
    updateTaskList() {
        if (!window.enhancedSystem || !window.enhancedSystem.taskSystem) return;
        
        const taskSystem = window.enhancedSystem.taskSystem;
        const taskListElement = document.getElementById('taskList');
        
        const activeTasks = taskSystem.getActiveTasks();
        
        if (activeTasks.length === 0) {
            taskListElement.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">当前没有活动任务</p>';
            return;
        }
        
        taskListElement.innerHTML = '';
        
        activeTasks.forEach(task => {
            const taskElement = document.createElement('div');
            taskElement.className = 'task-item';
            taskElement.innerHTML = `
                <div class="task-icon">${task.icon}</div>
                <div class="task-details">
                    <div class="task-name">${task.name}</div>
                    <div class="task-description">${task.description}</div>
                </div>
                <div class="task-reward">
                    <div class="reward-xp">+${task.reward.experience} XP</div>
                    <button class="btn btn-sm btn-primary" data-task-id="${task.id}">完成</button>
                </div>
            `;
            
            // 添加完成按钮事件
            const completeBtn = taskElement.querySelector('[data-task-id]');
            completeBtn.addEventListener('click', () => {
                this.completeTask(task.id);
            });
            
            taskListElement.appendChild(taskElement);
        });
    }
    
    updateSkillTree() {
        if (!window.enhancedSystem || !window.enhancedSystem.skillTreeSystem) return;
        
        const skillSystem = window.enhancedSystem.skillTreeSystem;
        const skillTreeElement = document.getElementById('skillTree');
        
        // 更新技能点显示
        document.getElementById('skillPoints').textContent = skillSystem.skillPoints;
        
        // 更新每个技能状态
        document.querySelectorAll('.skill').forEach(skillElement => {
            const skillId = skillElement.dataset.skill;
            const skill = skillSystem.skills[skillId];
            
            if (!skill) return;
            
            // 更新等级显示
            const levelElement = skillElement.querySelector('.skill-level');
            levelElement.textContent = `${skill.currentLevel}/${skill.maxLevel}`;
            
            // 检查是否可以升级
            const canUpgrade = skillSystem.canUpgradeSkill(skillId);
            
            // 更新样式
            if (skill.currentLevel === 0) {
                skillElement.classList.add('locked');
            } else {
                skillElement.classList.remove('locked');
            }
            
            if (canUpgrade) {
                skillElement.style.border = '2px solid #4CAF50';
                skillElement.style.cursor = 'pointer';
            } else {
                skillElement.style.border = 'none';
                skillElement.style.cursor = skill.currentLevel > 0 ? 'pointer' : 'not-allowed';
            }
        });
    }
    
    updateConnectionsList() {
        if (!window.enhancedSystem || !window.enhancedSystem.socialSystem) return;
        
        const socialSystem = window.enhancedSystem.socialSystem;
        const connectionsListElement = document.getElementById('connectionsList');
        
        const connections = socialSystem.getConnections();
        
        if (connections.length === 0) {
            connectionsListElement.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">还没有社交连接</p>';
            return;
        }
        
        // 只显示前3个连接，其余通过按钮查看
        const displayConnections = connections.slice(0, 3);
        
        connectionsListElement.innerHTML = '';
        
        displayConnections.forEach(connection => {
            const connectionElement = document.createElement('div');
            connectionElement.className = 'connection-item';
            connectionElement.innerHTML = `
                <div class="connection-avatar">${connection.name.charAt(0)}</div>
                <div class="connection-info">
                    <div class="connection-name">${connection.name}</div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">等级 ${connection.level}</div>
                </div>
                <div class="connection-status ${connection.status === 'offline' ? 'offline' : ''}"></div>
            `;
            
            connectionsListElement.appendChild(connectionElement);
        });
    }
    
    updateRandomEvents() {
        if (!window.enhancedSystem || !window.enhancedSystem.eventSystem) return;
        
        const eventSystem = window.enhancedSystem.eventSystem;
        const randomEventsElement = document.getElementById('randomEvents');
        
        const activeEvents = eventSystem.getActiveEvents();
        
        if (activeEvents.length === 0) {
            randomEventsElement.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">当前没有活动的事件</p>';
            return;
        }
        
        randomEventsElement.innerHTML = '';
        
        activeEvents.forEach(event => {
            const eventElement = document.createElement('div');
            eventElement.className = 'event-item';
            eventElement.innerHTML = `
                <div class="event-header">
                    <div class="event-icon">${event.eventTemplate.icon}</div>
                    <div class="event-title">${event.eventTemplate.name}</div>
                </div>
                <div class="event-description">${event.eventTemplate.description}</div>
                ${event.hasBeenAccepted === null ? `
                    <div class="event-actions">
                        <button class="btn btn-primary" data-event-id="${event.id}" data-action="accept">接受</button>
                        <button class="btn btn-secondary" data-event-id="${event.id}" data-action="decline">拒绝</button>
                    </div>
                ` : ''}
            `;
            
            // 添加接受/拒绝按钮事件
            if (event.hasBeenAccepted === null) {
                const acceptBtn = eventElement.querySelector('[data-action="accept"]');
                const declineBtn = eventElement.querySelector('[data-action="decline"]');
                
                acceptBtn.addEventListener('click', () => {
                    eventSystem.acceptEvent(event.id);
                    this.updateRandomEvents();
                });
                
                declineBtn.addEventListener('click', () => {
                    eventSystem.declineEvent(event.id);
                    this.updateRandomEvents();
                });
            }
            
            randomEventsElement.appendChild(eventElement);
        });
    }
    
    updateDifficultyDisplay() {
        if (!window.enhancedSystem || !window.enhancedSystem.difficultySystem) return;
        
        const difficultySystem = window.enhancedSystem.difficultySystem;
        const difficultyLevel = difficultySystem.getDifficultyLevel();
        const difficultyBadge = document.getElementById('difficultyBadge');
        
        difficultyBadge.textContent = `难度: ${difficultyLevel}`;
        
        // 根据难度等级更新样式
        difficultyBadge.className = '';
        switch (difficultyLevel) {
            case 'EASY':
                difficultyBadge.style.color = '#4CAF50';
                difficultyBadge.style.fontWeight = 'normal';
                break;
            case 'NORMAL':
                difficultyBadge.style.color = '#2196F3';
                difficultyBadge.style.fontWeight = 'normal';
                break;
            case 'HARD':
                difficultyBadge.style.color = '#FF9800';
                difficultyBadge.style.fontWeight = 'bold';
                break;
            case 'EXTREME':
                difficultyBadge.style.color = '#F44336';
                difficultyBadge.style.fontWeight = 'bold';
                break;
        }
    }
    
    // 完成任务方法
    completeTask(taskId) {
        if (!window.enhancedSystem || !window.enhancedSystem.taskSystem) return;
        
        const taskSystem = window.enhancedSystem.taskSystem;
        const task = taskSystem.activeTasks.find(t => t.id === taskId);
        
        if (!task) return;
        
        // 根据任务类型执行不同的完成逻辑
        let isCompleted = false;
        
        switch (task.type) {
            case 'contribution':
                // 检查是否已完成贡献
                isCompleted = this.checkContributionTask(task);
                break;
            case 'social':
                // 检查社交活动
                isCompleted = this.checkSocialTask(task);
                break;
            case 'learning':
                // 检查学习活动
                isCompleted = this.checkLearningTask(task);
                break;
            case 'creative':
                // 检查创造性任务
                isCompleted = this.checkCreativeTask(task);
                break;
            case 'exploration':
                // 探索任务模拟完成
                isCompleted = true;
                break;
        }
        
        if (isCompleted) {
            taskSystem.completeTask(taskId);
            this.updateUI();
            this.showNotification(`任务完成: ${task.name}`, 'success');
        } else {
            this.showNotification('任务条件尚未满足', 'warning');
        }
    }
    
    // 任务检查方法（简化版）
    checkContributionTask(task) {
        // 模拟检查：如果有钱包连接且最近有贡献，则认为完成
        return wallet && task.requirements.minAmount && 
               parseFloat(document.getElementById('amount').value) >= task.requirements.minAmount;
    }
    
    checkSocialTask(task) {
        // 简化检查：如果社交系统中有连接，则认为完成
        return window.enhancedSystem.socialSystem.getConnections().length > 0;
    }
    
    checkLearningTask(task) {
        // 简化检查：模拟学习完成
        return Math.random() > 0.3; // 70%的概率已完成
    }
    
    checkCreativeTask(task) {
        // 简化检查：模拟创造性任务完成
        return Math.random() > 0.4; // 60%的概率已完成
    }
    
    // 技能升级
    tryUpgradeSkill(skillId) {
        if (!window.enhancedSystem || !window.enhancedSystem.skillTreeSystem) return;
        
        const skillSystem = window.enhancedSystem.skillTreeSystem;
        
        if (skillSystem.upgradeSkill(skillId)) {
            this.updateSkillTree();
            this.showNotification(`技能升级成功！`, 'success');
            
            // 添加视觉反馈
            const skillElement = document.querySelector(`[data-skill="${skillId}"]`);
            this.playAnimation('pulse', skillElement);
            this.createParticles('sparkles', skillElement);
        }
    }
    
    // 创建新任务
    createNewTask() {
        if (!window.enhancedSystem || !window.enhancedSystem.taskSystem) return;
        
        const taskTypes = ['contribution', 'social', 'learning', 'creative', 'exploration'];
        const randomType = taskTypes[Math.floor(Math.random() * taskTypes.length)];
        
        const task = window.enhancedSystem.taskSystem.createTask(randomType, 1.0);
        
        if (task) {
            this.updateTaskList();
            this.showNotification(`新任务: ${task.name}`, 'info');
        }
    }
    
    // 刷新任务列表
    refreshTasks() {
        if (!window.enhancedSystem || !window.enhancedSystem.taskSystem) return;
        
        window.enhancedSystem.taskSystem.update();
        this.updateTaskList();
        this.showNotification('任务列表已刷新', 'info');
    }
    
    // 查找新连接
    findNewConnections() {
        if (!window.enhancedSystem || !window.enhancedSystem.socialSystem) return;
        
        // 模拟查找新连接
        const newConnectionId = 'profile_' + Math.random().toString(36).substr(2, 9);
        const newConnection = window.enhancedSystem.socialSystem.createConnection(
            newConnectionId, 
            '新朋友' + Math.floor(Math.random() * 100)
        );
        
        this.updateConnectionsList();
    }
    
    // 查看所有连接
    viewAllConnections() {
        // 实现显示所有连接的对话框
        if (!window.enhancedSystem || !window.enhancedSystem.socialSystem) return;
        
        const connections = window.enhancedSystem.socialSystem.getConnections();
        
        // 创建模态框
        const modal = this.createModal('所有社交连接', `
            <div class="connections-list">
                ${connections.length === 0 ? 
                    '<p style="text-align: center; color: var(--text-secondary);">还没有社交连接</p>' :
                    connections.map(conn => `
                        <div class="connection-item">
                            <div class="connection-avatar">${conn.name.charAt(0)}</div>
                            <div class="connection-info">
                                <div class="connection-name">${conn.name}</div>
                                <div style="font-size: 0.875rem; color: var(--text-secondary);">等级 ${conn.level} • 声望 ${conn.reputation}</div>
                            </div>
                            <div class="connection-status ${conn.status === 'offline' ? 'offline' : ''}"></div>
                        </div>
                    `).join('')
                }
            </div>
        `);
        
        this.showModal(modal);
    }
    
    // 检查随机事件
    checkRandomEvents() {
        if (!window.enhancedSystem || !window.enhancedSystem.eventSystem) return;
        
        window.enhancedSystem.eventSystem.checkRandomEvents();
        this.updateRandomEvents();
    }
    
    // 显示教程
    showTutorial() {
        const tutorialModal = this.createModal('欢迎来到 Cercachain 增强体验版', `
            <div style="line-height: 1.6;">
                <h3>🎮 游戏化增强功能</h3>
                <p>这个版本添加了全新的游戏化元素，让您的贡献体验更加丰富有趣！</p>
                
                <h4>🏆 玩家进度系统</h4>
                <p>通过完成贡献和任务获得经验值，提升等级解锁新功能。</p>
                
                <h4>📜 技能树</h4>
                <p>使用技能点解锁和升级技能，增强您的贡献能力。</p>
                
                <h4>📋 任务系统</h4>
                <p>完成各种类型任务获取额外奖励和经验。</p>
                
                <h4>👥 社交互动</h4>
                <p>与其他社区成员建立连接，参与社区活动。</p>
                
                <h4>🎲 随机事件</h4>
                <p>随机触发的特殊事件，提供独特的挑战和奖励。</p>
                
                <h4>🎁 动态难度</h4>
                <p>游戏会根据您的表现自动调整难度，提供最佳体验。</p>
                
                <p style="margin-top: 1rem;">让我们一起构建 Cercachain 社区的美好未来！</p>
            </div>
        `, [
            { text: '开始探索', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        
        this.showModal(tutorialModal);
        
        // 标记教程已完成
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.tutorialCompleted = true;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    // 显示保存对话框
    showSaveDialog() {
        const saveModal = this.createModal('保存游戏', `
            <div class="form-group">
                <label class="form-label">存档描述:</label>
                <input type="text" id="saveDescription" class="form-input" placeholder="输入存档描述...">
            </div>
            <div class="form-group">
                <label class="form-label">选择存档槽位:</label>
                <select id="saveSlot" class="form-input">
                    <option value="1">槽位 1</option>
                    <option value="2">槽位 2</option>
                    <option value="3">槽位 3</option>
                    <option value="4">槽位 4</option>
                    <option value="5">槽位 5</option>
                </select>
            </div>
        `, [
            { text: '保存', class: 'btn-primary', action: () => this.saveGame() },
            { text: '取消', class: 'btn-secondary', action: () => this.closeModal() }
        ]);
        
        this.showModal(saveModal);
    }
    
    // 保存游戏
    saveGame() {
        if (!window.enhancedSystem || !window.enhancedSystem.saveSystem) return;
        
        const description = document.getElementById('saveDescription').value;
        const slotId = parseInt(document.getElementById('saveSlot').value);
        
        try {
            window.enhancedSystem.saveSystem.save(slotId, description);
            this.closeModal();
            this.showNotification(`游戏已保存到槽位 ${slotId}`, 'success');
        } catch (error) {
            this.showNotification(`保存失败: ${error.message}`, 'error');
        }
    }
    
    // 显示加载对话框
    showLoadDialog() {
        if (!window.enhancedSystem || !window.enhancedSystem.saveSystem) return;
        
        const saveSlots = window.enhancedSystem.saveSystem.getSaveSlots();
        
        if (saveSlots.length === 0) {
            this.showNotification('没有可用的存档', 'info');
            return;
        }
        
        const loadModal = this.createModal('加载游戏', `
            <div class="save-list">
                ${saveSlots.map(slot => `
                    <div class="save-item" data-slot-id="${slot.slotId}">
                        <div class="save-header">
                            <div class="save-title">槽位 ${slot.slotId}: ${slot.description}</div>
                            <div class="save-date">${new Date(slot.timestamp).toLocaleString()}</div>
                        </div>
                        <div class="save-info">
                            <div>游戏时间: ${this.formatPlayTime(slot.playTime)}</div>
                            <div>玩家等级: ${slot.data.enhancedSystem.playerProgress ? slot.data.enhancedSystem.playerProgress.level : 1}</div>
                        </div>
                        <button class="btn btn-primary" data-slot-id="${slot.slotId}">加载</button>
                    </div>
                `).join('')}
            </div>
        `, [
            { text: '取消', class: 'btn-secondary', action: () => this.closeModal() }
        ]);
        
        this.showModal(loadModal);
        
        // 添加加载按钮事件
        document.querySelectorAll('[data-slot-id].btn-primary').forEach(btn => {
            btn.addEventListener('click', () => {
                const slotId = parseInt(btn.dataset.slotId);
                this.loadGame(slotId);
            });
        });
    }
    
    // 加载游戏
    loadGame(slotId) {
        if (!window.enhancedSystem || !window.enhancedSystem.saveSystem) return;
        
        try {
            if (confirm('加载存档将覆盖当前进度，确定继续吗？')) {
                window.enhancedSystem.saveSystem.load(slotId);
                this.closeModal();
                this.updateUI();
                this.showNotification(`游戏已从槽位 ${slotId} 加载`, 'success');
                
                // 1秒后刷新页面以确保所有系统正确初始化
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            }
        } catch (error) {
            this.showNotification(`加载失败: ${error.message}`, 'error');
        }
    }
    
    // 显示设置对话框
    showSettingsDialog() {
        const settingsModal = this.createModal('设置', `
            <div class="settings-form">
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" id="soundEnabled" checked> 启用音效
                    </label>
                </div>
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" id="musicEnabled" checked> 启用背景音乐
                    </label>
                </div>
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" id="animationsEnabled" checked> 启用动画效果
                    </label>
                </div>
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" id="notificationsEnabled" checked> 启用通知
                    </label>
                </div>
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" id="autoSaveEnabled" checked> 自动保存
                    </label>
                </div>
                <div class="form-group">
                    <label class="form-label">难度重置:</label>
                    <button class="btn btn-secondary" id="resetDifficultyBtn">重置难度</button>
                </div>
                <div class="form-group">
                    <label class="form-label">数据管理:</label>
                    <button class="btn btn-secondary" id="exportDataBtn">导出数据</button>
                    <button class="btn btn-secondary" id="importDataBtn">导入数据</button>
                    <button class="btn btn-danger" id="clearDataBtn">清除所有数据</button>
                </div>
            </div>
        `, [
            { text: '保存设置', class: 'btn-primary', action: () => this.saveSettings() },
            { text: '取消', class: 'btn-secondary', action: () => this.closeModal() }
        ]);
        
        this.showModal(settingsModal);
        
        // 加载当前设置
        this.loadCurrentSettings();
        
        // 添加设置按钮事件
        document.getElementById('resetDifficultyBtn').addEventListener('click', () => {
            if (window.enhancedSystem && window.enhancedSystem.difficultySystem) {
                if (confirm('确定要重置难度到默认值吗？')) {
                    window.enhancedSystem.difficultySystem.resetDifficulty();
                    this.updateDifficultyDisplay();
                    this.showNotification('难度已重置', 'info');
                }
            }
        });
        
        document.getElementById('exportDataBtn').addEventListener('click', () => {
            if (window.enhancedSystem && window.enhancedSystem.saveSystem) {
                window.enhancedSystem.saveSystem.exportSave(1);
            }
        });
        
        document.getElementById('importDataBtn').addEventListener('click', () => {
            this.createImportFileDialog();
        });
        
        document.getElementById('clearDataBtn').addEventListener('click', () => {
            if (confirm('确定要清除所有数据吗？此操作不可撤销！')) {
                if (window.enhancedSystem && window.enhancedSystem.saveSystem) {
                    window.enhancedSystem.saveSystem.clearAllSaves();
                }
            }
        });
    }
    
    // 加载当前设置
    loadCurrentSettings() {
        if (!window.enhancedSystem || !window.enhancedSystem.feedbackSystem) return;
        
        const settings = window.enhancedSystem.feedbackSystem.getSettings();
        
        document.getElementById('soundEnabled').checked = settings.soundEnabled;
        document.getElementById('musicEnabled').checked = settings.musicEnabled;
        document.getElementById('animationsEnabled').checked = settings.animationsEnabled;
        document.getElementById('notificationsEnabled').checked = settings.notificationsEnabled;
        document.getElementById('autoSaveEnabled').checked = window.enhancedSystem.saveSystem.autoSaveEnabled;
    }
    
    // 保存设置
    saveSettings() {
        if (!window.enhancedSystem) return;
        
        const newSettings = {
            soundEnabled: document.getElementById('soundEnabled').checked,
            musicEnabled: document.getElementById('musicEnabled').checked,
            animationsEnabled: document.getElementById('animationsEnabled').checked,
            notificationsEnabled: document.getElementById('notificationsEnabled').checked
        };
        
        window.enhancedSystem.feedbackSystem.updateSettings(newSettings);
        
        if (window.enhancedSystem.saveSystem) {
            window.enhancedSystem.saveSystem.autoSaveEnabled = document.getElementById('autoSaveEnabled').checked;
        }
        
        this.closeModal();
        this.showNotification('设置已保存', 'success');
    }
    
    // 创建导入文件对话框
    createImportFileDialog() {
        const importModal = this.createModal('导入存档', `
            <div class="form-group">
                <label class="form-label">选择存档文件:</label>
                <input type="file" id="importFile" class="form-input" accept=".json">
            </div>
        `, [
            { text: '导入', class: 'btn-primary', action: () => this.importSave() },
            { text: '取消', class: 'btn-secondary', action: () => this.closeModal() }
        ]);
        
        this.showModal(importModal);
    }
    
    // 导入存档
    importSave() {
        if (!window.enhancedSystem || !window.enhancedSystem.saveSystem) return;
        
        const fileInput = document.getElementById('importFile');
        const file = fileInput.files[0];
        
        if (!file) {
            this.showNotification('请选择文件', 'warning');
            return;
        }
        
        window.enhancedSystem.saveSystem.importSave(file)
            .then(slotId => {
                this.closeModal();
                this.showNotification(`存档已导入到槽位 ${slotId}`, 'success');
            })
            .catch(error => {
                this.showNotification(`导入失败: ${error.message}`, 'error');
            });
    }
    
    // 庆祝效果
    showCelebrationEffect(type, data) {
        switch (type) {
            case 'level-up':
                const levelUpEl = document.createElement('div');
                levelUpEl.className = 'level-up-effect';
                levelUpEl.innerHTML = `
                    <div class="level-up-content">
                        <div class="level-up-title">等级提升!</div>
                        <div class="new-level">LV ${data.level}</div>
                        <div class="level-up-bonus">
                            经验加成 +${Math.round(data.bonusRewards.experienceMultiplier * 100)}%
                        </div>
                    </div>
                `;
                
                document.body.appendChild(levelUpEl);
                
                setTimeout(() => {
                    if (document.body.contains(levelUpEl)) {
                        document.body.removeChild(levelUpEl);
                    }
                }, 3000);
                
                this.playSound('level_up');
                this.createParticles('confetti', document.body);
                break;
                
            case 'achievement':
                const achievementEl = document.createElement('div');
                achievementEl.className = 'achievement-popup';
                achievementEl.innerHTML = `
                    <div class="achievement-icon">🏆</div>
                    <div class="achievement-content">
                        <div class="achievement-name">${data.name}</div>
                        <div class="achievement-rarity ${data.rarity}">${data.rarity.toUpperCase()}</div>
                    </div>
                `;
                
                document.body.appendChild(achievementEl);
                
                setTimeout(() => {
                    if (document.body.contains(achievementEl)) {
                        document.body.removeChild(achievementEl);
                    }
                }, 4000);
                
                this.playSound('achievement');
                this.createParticles('sparkles', document.body);
                break;
        }
    }
    
    // 动画效果
    playAnimation(animationName, element) {
        if (!element || !window.enhancedSystem || !window.enhancedSystem.feedbackSystem) return;
        
        window.enhancedSystem.feedbackSystem.playAnimation(animationName, element);
    }
    
    // 创建粒子效果
    createParticles(particleType, element) {
        if (!element || !window.enhancedSystem || !window.enhancedSystem.feedbackSystem) return;
        
        window.enhancedSystem.feedbackSystem.createParticles(particleType, element);
    }
    
    // 播放声音
    playSound(soundName) {
        if (!window.enhancedSystem || !window.enhancedSystem.feedbackSystem) return;
        
        window.enhancedSystem.feedbackSystem.playSound(soundName);
    }
    
    // 工具方法
    createModal(title, content, buttons = [{ text: '关闭', class: 'btn-secondary', action: () => this.closeModal() }]) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">${title}</h3>
                    <button class="modal-close" id="modalClose">&times;</button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
                <div class="modal-footer" style="display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1rem;">
                    ${buttons.map(btn => `
                        <button class="btn ${btn.class}" data-action="${btn.text}">${btn.text}</button>
                    `).join('')}
                </div>
            </div>
        `;
        
        // 添加按钮事件
        modal.querySelectorAll('.modal-footer button').forEach(button => {
            button.addEventListener('click', () => {
                const action = buttons.find(btn => btn.text === button.dataset.action);
                if (action && action.action) {
                    action.action();
                } else {
                    this.closeModal();
                }
            });
        });
        
        // 添加关闭按钮事件
        modal.querySelector('#modalClose').addEventListener('click', () => {
            this.closeModal();
        });
        
        // 点击模态框外部关闭
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                this.closeModal();
            }
        });
        
        return modal;
    }
    
    showModal(modal) {
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden'; // 防止背景滚动
    }
    
    closeModal() {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            document.body.removeChild(modal);
        });
        document.body.style.overflow = ''; // 恢复滚动
    }
    
    formatPlayTime(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) {
            return `${days} 天 ${hours % 24} 小时`;
        } else if (hours > 0) {
            return `${hours} 小时 ${minutes % 60} 分钟`;
        } else {
            return `${minutes} 分钟`;
        }
    }
    
    /**
     * 定期更新UI
     */
    startPeriodicUpdates() {
        // 每分钟更新一次UI
        this.timers.uiUpdate = setInterval(() => {
            this.updateUI();
        }, 60000);
    }
    
    /**
     * 清理资源
     */
    cleanup() {
        // 清理所有定时器
        for (const timerId in this.timers) {
            clearInterval(this.timers[timerId]);
        }
        
        // 清理所有模态框
        this.closeModal();
        
        // 清理通知容器
        const notificationContainer = document.getElementById('notificationContainer');
        if (notificationContainer) {
            notificationContainer.innerHTML = '';
        }
    }
}

// 创建全局UI控制器实例
window.gameUI = new GameUIController();