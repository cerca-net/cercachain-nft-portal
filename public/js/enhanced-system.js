/**
 * 增强系统 - 实现所有改进功能的主类
 */

class EnhancedSystem {
    constructor() {
        this.isInitialized = false;
        this.setupStorage();
        this.initializeSystems();
    }
    
    setupStorage() {
        // 检查本地存储支持
        if (typeof(Storage) !== "undefined") {
            if (!localStorage.getItem('enhancedSystem')) {
                // 首次使用，初始化默认数据
                const initialData = {
                    playerProgress: this.createDefaultPlayerProgress(),
                    gameSettings: this.createDefaultGameSettings(),
                    unlockedAchievements: [],
                    tutorialCompleted: false,
                    lastSaveDate: new Date().toISOString()
                };
                localStorage.setItem('enhancedSystem', JSON.stringify(initialData));
            }
        } else {
            console.error("本地存储不支持，某些功能可能无法使用。");
        }
    }
    
    initializeSystems() {
        this.difficultySystem = new DynamicDifficultySystem();
        this.progressSystem = new PlayerProgressSystem();
        this.taskSystem = new MultiTaskSystem();
        this.skillTreeSystem = new SkillTreeSystem();
        this.socialSystem = new SocialInteractionSystem();
        this.eventSystem = new RandomEventSystem();
        this.feedbackSystem = new VisualAudioFeedbackSystem();
        this.saveSystem = new SaveGameSystem();
        
        this.isInitialized = true;
        console.log("增强系统已初始化");
    }
    
    createDefaultPlayerProgress() {
        return {
            level: 1,
            experience: 0,
            currentTier: 'none',
            contributionHistory: [],
            completedTasks: [],
            unlockedSkills: [],
            socialConnections: 0,
            eventsTriggered: 0,
            achievements: [],
            playTime: 0,
            lastLoginDate: new Date().toISOString()
        };
    }
    
    createDefaultGameSettings() {
        return {
            difficulty: 1.0,
            soundEnabled: true,
            musicEnabled: true,
            animationsEnabled: true,
            notificationsEnabled: true,
            autoSave: true,
            theme: 'default'
        };
    }
    
    // 综合更新方法
    update() {
        if (!this.isInitialized) return;
        
        this.difficultySystem.update();
        this.progressSystem.update();
        this.taskSystem.update();
        this.eventSystem.checkRandomEvents();
        
        // 自动保存
        if (this.saveSystem.needsAutoSave()) {
            this.saveSystem.save();
        }
    }
    
    // 获取综合状态
    getSystemStatus() {
        return {
            initialized: this.isInitialized,
            difficulty: this.difficultySystem.getCurrentDifficulty(),
            playerLevel: this.progressSystem.getPlayerLevel(),
            activeTaskCount: this.taskSystem.getActiveTaskCount(),
            unlockedSkillCount: this.skillTreeSystem.getUnlockedSkillCount(),
            socialConnections: this.socialSystem.getConnectionCount(),
            pendingEvents: this.eventSystem.getPendingEventsCount()
        };
    }
}

/**
 * 动态难度调整系统
 */
class DynamicDifficultySystem {
    constructor() {
        this.baseDifficulty = 1.0;
        this.currentDifficulty = 1.0;
        this.adjustmentRate = 0.1;
        this.minDifficulty = 0.5;
        this.maxDifficulty = 2.0;
        
        this.performanceMetrics = {
            recentContributions: [],
            taskCompletionRate: 0.8,
            contributionFrequency: 1.0,
            averageTaskTime: 30
        };
        
        this.init();
    }
    
    init() {
        // 从本地存储加载难度设置
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.currentDifficulty = savedData.currentDifficulty || 1.0;
            this.performanceMetrics = savedData.performanceMetrics || this.performanceMetrics;
        }
    }
    
    update() {
        this.updatePerformanceMetrics();
        this.adjustDifficulty();
        this.saveToStorage();
    }
    
    updatePerformanceMetrics() {
        // 更新最近的贡献记录（保持最近10次）
        const newContribution = this.getLatestContribution();
        if (newContribution) {
            this.performanceMetrics.recentContributions.push(newContribution);
            if (this.performanceMetrics.recentContributions.length > 10) {
                this.performanceMetrics.recentContributions.shift();
            }
            
            // 更新其他指标
            this.calculateTaskCompletionRate();
            this.calculateContributionFrequency();
            this.calculateAverageTaskTime();
        }
    }
    
    adjustDifficulty() {
        // 基于玩家表现调整难度
        let adjustment = 0;
        
        // 基于任务完成率调整
        if (this.performanceMetrics.taskCompletionRate > 0.9) {
            adjustment += this.adjustmentRate; // 增加难度
        } else if (this.performanceMetrics.taskCompletionRate < 0.6) {
            adjustment -= this.adjustmentRate; // 降低难度
        }
        
        // 基于贡献频率调整
        if (this.performanceMetrics.contributionFrequency > 1.5) {
            adjustment += this.adjustmentRate * 0.5; // 轻微增加难度
        } else if (this.performanceMetrics.contributionFrequency < 0.5) {
            adjustment -= this.adjustmentRate * 0.5; // 轻微降低难度
        }
        
        // 应用调整
        this.currentDifficulty = Math.max(
            this.minDifficulty, 
            Math.min(this.maxDifficulty, this.currentDifficulty + adjustment)
        );
        
        // 记录难度变化事件
        if (adjustment !== 0) {
            this.triggerDifficultyChangeEvent(adjustment);
        }
    }
    
    getDifficultyMultipliers() {
        // 返回当前难度下的各种乘数
        return {
            contributionReward: 1.0 / this.currentDifficulty,
            taskComplexity: this.currentDifficulty,
            eventFrequency: 1.0 + (this.currentDifficulty - 1.0) * 0.5,
            skillCost: this.currentDifficulty
        };
    }
    
    triggerDifficultyChangeEvent(change) {
        const difficultyEvent = new CustomEvent('difficultyChanged', {
            detail: {
                newDifficulty: this.currentDifficulty,
                change: change,
                difficultyLevel: this.getDifficultyLevel()
            }
        });
        document.dispatchEvent(difficultyEvent);
    }
    
    getDifficultyLevel() {
        if (this.currentDifficulty < 0.7) return 'easy';
        if (this.currentDifficulty < 1.3) return 'normal';
        if (this.currentDifficulty < 1.7) return 'hard';
        return 'extreme';
    }
    
    // 辅助方法
    getLatestContribution() {
        // 这里需要与主系统交互，获取最新贡献
        // 暂时返回模拟数据
        return {
            amount: Math.random() * 2.0 + 0.1,
            timestamp: new Date(),
            success: Math.random() > 0.1
        };
    }
    
    calculateTaskCompletionRate() {
        // 计算任务完成率
        const totalTasks = 10; // 示例数据，实际应从系统获取
        const completedTasks = Math.round(totalTasks * (0.7 + Math.random() * 0.3));
        this.performanceMetrics.taskCompletionRate = completedTasks / totalTasks;
    }
    
    calculateContributionFrequency() {
        // 计算贡献频率（每周贡献次数）
        this.performanceMetrics.contributionFrequency = 1.0 + (Math.random() - 0.5);
    }
    
    calculateAverageTaskTime() {
        // 计算平均任务完成时间
        this.performanceMetrics.averageTaskTime = 25 + Math.random() * 20;
    }
    
    getCurrentDifficulty() {
        return this.currentDifficulty;
    }
    
    getDifficultyLevel() {
        if (this.currentDifficulty < 0.8) return 'EASY';
        if (this.currentDifficulty < 1.3) return 'NORMAL';
        if (this.currentDifficulty < 1.6) return 'HARD';
        return 'EXTREME';
    }
    
    saveToStorage() {
        const dataToSave = {
            currentDifficulty: this.currentDifficulty,
            performanceMetrics: this.performanceMetrics
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.difficultySystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.difficultySystem || null;
    }
    
    resetDifficulty() {
        this.currentDifficulty = this.baseDifficulty;
        this.performanceMetrics = {
            recentContributions: [],
            taskCompletionRate: 0.8,
            contributionFrequency: 1.0,
            averageTaskTime: 30
        };
        this.saveToStorage();
    }
}

/**
 * 玩家进度跟踪系统
 */
class PlayerProgressSystem {
    constructor() {
        this.playerLevel = 1;
        this.playerExperience = 0;
        this.levelThresholds = this.generateLevelThresholds();
        
        this.progressHistory = [];
        this.achievements = [];
        
        this.init();
    }
    
    init() {
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.playerLevel = savedData.playerLevel || 1;
            this.playerExperience = savedData.playerExperience || 0;
            this.progressHistory = savedData.progressHistory || [];
            this.achievements = savedData.achievements || [];
        }
    }
    
    generateLevelThresholds() {
        const thresholds = [0]; // 等级1的阈值为0
        for (let i = 2; i <= 50; i++) {
            // 递增式阈值，每个等级需要更多经验
            const threshold = thresholds[i - 2] + (i - 1) * 100;
            thresholds.push(threshold);
        }
        return thresholds;
    }
    
    update() {
        // 检查并更新玩家等级
        while (this.canLevelUp()) {
            this.levelUp();
        }
        
        // 记录进度历史
        this.recordProgress();
    }
    
    canLevelUp() {
        const nextLevelThreshold = this.getNextLevelThreshold();
        return nextLevelThreshold && this.playerExperience >= nextLevelThreshold;
    }
    
    levelUp() {
        this.playerLevel++;
        const rewards = this.calculateLevelUpRewards();
        
        // 触发升级事件
        this.triggerLevelUpEvent(rewards);
        
        // 检查成就
        this.checkAchievements();
        
        // 保存进度
        this.saveToStorage();
        
        return rewards;
    }
    
    addExperience(amount) {
        const oldLevel = this.playerLevel;
        this.playerExperience += amount;
        
        // 检查是否升级
        while (this.canLevelUp()) {
            this.levelUp();
        }
        
        // 触发经验增加事件
        this.triggerExperienceGainedEvent(amount, oldLevel);
        
        this.saveToStorage();
    }
    
    calculateLevelUpRewards() {
        return {
            level: this.playerLevel,
            bonusRewards: {
                experienceMultiplier: 1 + (this.playerLevel * 0.05),
                contributionDiscount: 0.01 * this.playerLevel,
                unlockSlots: 1 + Math.floor(this.playerLevel / 5)
            }
        };
    }
    
    triggerLevelUpEvent(rewards) {
        const levelUpEvent = new CustomEvent('playerLevelUp', {
            detail: rewards
        });
        document.dispatchEvent(levelUpEvent);
        
        // 显示升级通知
        this.showNotification(`恭喜升级到等级 ${this.playerLevel}!`, 'success');
    }
    
    triggerExperienceGainedEvent(amount, oldLevel) {
        const xpEvent = new CustomEvent('experienceGained', {
            detail: {
                amount: amount,
                oldLevel: oldLevel,
                newLevel: this.playerLevel,
                currentXP: this.playerExperience,
                nextLevelXP: this.getNextLevelThreshold()
            }
        });
        document.dispatchEvent(xpEvent);
    }
    
    checkAchievements() {
        // 检查各种成就条件
        if (this.playerLevel >= 10 && !this.hasAchievement('level_10')) {
            this.unlockAchievement('level_10', '达到等级10', 'expert', 100);
        }
        
        if (this.playerLevel >= 25 && !this.hasAchievement('level_25')) {
            this.unlockAchievement('level_25', '达到等级25', 'master', 250);
        }
        
        if (this.playerLevel >= 50 && !this.hasAchievement('level_50')) {
            this.unlockAchievement('level_50', '达到等级50', 'legendary', 500);
        }
    }
    
    hasAchievement(achievementId) {
        return this.achievements.some(achievement => achievement.id === achievementId);
    }
    
    unlockAchievement(id, description, rarity, bonusXP) {
        const achievement = {
            id: id,
            name: description,
            rarity: rarity,
            unlockedAt: new Date(),
            bonusXP: bonusXP
        };
        
        this.achievements.push(achievement);
        this.addExperience(bonusXP);
        
        // 触发成就解锁事件
        const achievementEvent = new CustomEvent('achievementUnlocked', {
            detail: achievement
        });
        document.dispatchEvent(achievementEvent);
        
        // 显示成就通知
        this.showNotification(`🏆 成就解锁: ${description}`, 'achievement');
    }
    
    recordProgress() {
        const now = new Date();
        this.progressHistory.push({
            timestamp: now,
            level: this.playerLevel,
            experience: this.playerExperience,
            achievementCount: this.achievements.length
        });
        
        // 只保留最近30天的历史
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        this.progressHistory = this.progressHistory.filter(entry => entry.timestamp >= thirtyDaysAgo);
    }
    
    getNextLevelThreshold() {
        if (this.playerLevel < this.levelThresholds.length) {
            return this.levelThresholds[this.playerLevel];
        }
        return null;
    }
    
    getProgressToNextLevel() {
        const currentThreshold = this.playerLevel > 1 ? this.levelThresholds[this.playerLevel - 1] : 0;
        const nextThreshold = this.getNextLevelThreshold();
        
        if (!nextThreshold) return { progress: 1, remaining: 0 };
        
        const totalNeeded = nextThreshold - currentThreshold;
        const currentProgress = this.playerExperience - currentThreshold;
        
        return {
            progress: Math.min(1, currentProgress / totalNeeded),
            current: currentProgress,
            total: totalNeeded,
            remaining: Math.max(0, nextThreshold - this.playerExperience)
        };
    }
    
    getPlayerLevel() {
        return this.playerLevel;
    }
    
    getPlayerExperience() {
        return this.playerExperience;
    }
    
    getAchievements() {
        return this.achievements;
    }
    
    showNotification(message, type) {
        // 实际项目中会使用更复杂的通知UI
        console.log(`[${type.toUpperCase()}] ${message}`);
        
        // 简单的浮动通知示例（在实际HTML页面中需要有相应的HTML结构）
        const notificationEl = document.getElementById('gameNotification');
        if (notificationEl) {
            notificationEl.textContent = message;
            notificationEl.className = 'notification ' + type;
            notificationEl.style.display = 'block';
            
            setTimeout(() => {
                notificationEl.style.display = 'none';
            }, 5000);
        }
    }
    
    saveToStorage() {
        const dataToSave = {
            playerLevel: this.playerLevel,
            playerExperience: this.playerExperience,
            progressHistory: this.progressHistory,
            achievements: this.achievements
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.progressSystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.progressSystem || null;
    }
    
    exportData() {
        return {
            level: this.playerLevel,
            experience: this.playerExperience,
            achievements: this.achievements
        };
    }
    
    importData(data) {
        this.playerLevel = data.level || 1;
        this.playerExperience = data.experience || 0;
        this.achievements = data.achievements || [];
        
        this.saveToStorage();
        
        if (_paq) {
            _paq.push(['trackEvent', 'Progress', 'DataImported', 'PlayerData']);
        }
        
        // 通知刷新UI
        window.location.reload();
    }
}

/**
 * 多任务并行系统
 */
class MultiTaskSystem {
    constructor() {
        this.activeTasks = [];
        this.completedTasks = [];
        this.maxConcurrentTasks = 3;
        this.taskTypes = this.defineTaskTypes();
        
        this.init();
    }
    
    init() {
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.activeTasks = savedData.activeTasks || [];
            this.completedTasks = savedData.completedTasks || [];
            this.maxConcurrentTasks = savedData.maxConcurrentTasks || 3;
        }
    }
    
    defineTaskTypes() {
        return {
            contribution: {
                name: '贡献任务',
                description: '完成指定金额的贡献',
                icon: '💎',
                baseReward: 50,
                baseTime: 5,
                color: '#00BCD4'
            },
            social: {
                name: '社交任务',
                description: '与社区成员互动',
                icon: '👥',
                baseReward: 30,
                baseTime: 10,
                color: '#795548'
            },
            learning: {
                name: '学习任务',
                description: '了解项目知识',
                icon: '📚',
                baseReward: 20,
                baseTime: 15,
                color: '#607D8B'
            },
            creative: {
                name: '创意任务',
                description: '创建或分享内容',
                icon: '🎨',
                baseReward: 40,
                baseTime: 20,
                color: '#9C27B0'
            },
            exploration: {
                name: '探索任务',
                description: '发现新功能或区域',
                icon: '🔍',
                baseReward: 25,
                baseTime: 12,
                color: '#FF9800'
            }
        };
    }
    
    update() {
        // 更新活跃任务
        this.updateActiveTasks();
        
        // 检查任务完成
        this.checkTaskCompletion();
        
        // 清理过期任务
        this.cleanExpiredTasks();
        
        this.saveToStorage();
    }
    
    createTask(type, difficulty = 1.0) {
        const taskType = this.taskTypes[type];
        if (!taskType) return null;
        
        if (this.activeTasks.length >= this.maxConcurrentTasks) {
            this.showNotification('任务槽位已满，请先完成现有任务', 'warning');
            return null;
        }
        
        const task = {
            id: this.generateTaskId(),
            type: type,
            name: taskType.name,
            description: this.generateTaskDescription(type, difficulty),
            icon: taskType.icon,
            color: taskType.color,
            difficulty: difficulty,
            progress: 0,
            isCompleted: false,
            startTime: new Date(),
            timeLimit: this.calculateTimeLimit(type, difficulty),
            reward: this.calculateReward(taskType, difficulty),
            requirements: this.generateTaskRequirements(type, difficulty)
        };
        
        this.activeTasks.push(task);
        
        // 触发任务创建事件
        this.triggerTaskEvent('taskCreated', task);
        
        return task;
    }
    
    updateActiveTasks() {
        this.activeTasks.forEach(task => {
            // 根据时间和类型更新任务进度
            if (task.type === 'exploration') {
                // 探索任务可能会自动取得一些进展
                task.progress = Math.min(100, task.progress + Math.random() * 2);
            }
            
            // 检查任务是否过期
            const elapsed = (new Date() - new Date(task.startTime)) / 1000;
            if (elapsed > task.timeLimit && !task.isCompleted) {
                this.failTask(task.id);
            }
        });
    }
    
    checkTaskCompletion() {
        this.activeTasks.forEach(task => {
            // 检查实际游戏状态是否满足任务要求
            const isCompleted = this.validateTaskCompletion(task);
            
            if (isCompleted && !task.isCompleted) {
                this.completeTask(task.id);
            }
        });
    }
    
    validateTaskCompletion(task) {
        switch (task.type) {
            case 'contribution':
                // 检查玩家是否完成了贡献
                return this.checkContributionTask(task);
            case 'social':
                // 检查玩家是否完成了社交互动
                return this.checkSocialTask(task);
            case 'learning':
                // 检查玩家是否完成了学习活动
                return this.checkLearningTask(task);
            case 'creative':
                // 检查玩家是否完成了 creative 任务
                return this.checkCreativeTask(task);
            case 'exploration':
                // 探索任务基于进度
                return task.progress >= 100;
            default:
                return false;
        }
    }
    
    checkContributionTask(task) {
        // 检查最新贡献是否满足任务要求
        const latestContribution = this.getLatestContribution();
        return latestContribution && 
               latestContribution.amount >= task.requirements.minAmount;
    }
    
    checkSocialTask(task) {
        // 检查社交互动计数
        const socialCount = this.getSocialInteractionCount();
        return socialCount >= task.requirements.interactions;
    }
    
    checkLearningTask(task) {
        // 检查学习进度
        const learningProgress = this.getLearningProgress();
        return learningProgress >= task.requirements.pagesRead;
    }
    
    checkCreativeTask(task) {
        // 检查 creative 任务完成情况
        const creativeCount = this.getCreativeTaskCount();
        return creativeCount >= task.requirements.itemsCreated;
    }
    
    completeTask(taskId) {
        const taskIndex = this.activeTasks.findIndex(task => task.id === taskId);
        if (taskIndex === -1) return null;
        
        const task = this.activeTasks[taskIndex];
        task.isCompleted = true;
        task.completedAt = new Date();
        task.progress = 100;
        
        // 移动到已完成任务列表
        this.completedTasks.push(task);
        this.activeTasks.splice(taskIndex, 1);
        
        // 发放奖励
        this.processTaskRewards(task);
        
        // 触发完成事件
        this.triggerTaskEvent('taskCompleted', task);
        
        // 显示完成通知
        this.showNotification(`任务完成: ${task.name}`, 'success');
        
        return task;
    }
    
    failTask(taskId) {
        const taskIndex = this.activeTasks.findIndex(task => task.id === taskId);
        if (taskIndex === -1) return null;
        
        const task = this.activeTasks[taskIndex];
        task.isCompleted = false;
        task.failedAt = new Date();
        
        // 移动到已完成任务列表（标记为失败）
        this.completedTasks.push(task);
        this.activeTasks.splice(taskIndex, 1);
        
        // 触发失败事件
        this.triggerTaskEvent('taskFailed', task);
        
        // 显示失败通知
        this.showNotification(`任务失败: ${task.name}`, 'error');
        
        return task;
    }
    
    processTaskRewards(task) {
        // 添加经验到进度系统
        if (window.enhancedSystem && window.enhancedSystem.progressSystem) {
            window.enhancedSystem.progressSystem.addExperience(task.reward.experience);
        }
        
        // 如果有其他奖励，也在这里处理
        if (task.reward.bonuses) {
            task.reward.bonuses.forEach(bonus => {
                this.processRewardBonus(bonus);
            });
        }
    }
    
    processRewardBonus(bonus) {
        switch (bonus.type) {
            case 'unlockSlot':
                if (window.enhancedSystem && window.enhancedSystem.taskSystem) {
                    window.enhancedSystem.taskSystem.maxConcurrentTasks++;
                }
                this.showNotification(`解锁了一个新任务槽位！`, 'bonus');
                break;
            // 其他奖励类型...
        }
    }
    
    getActiveTaskCount() {
        return this.activeTasks.length;
    }
    
    getCompletedTaskCount() {
        return this.completedTasks.length;
    }
    
    getActiveTasks() {
        return this.activeTasks;
    }
    
    getCompletedTasks() {
        return this.completedTasks;
    }
    
    // 工具方法
    generateTaskId() {
        return 'task_' + Math.random().toString(36).substr(2, 9);
    }
    
    generateTaskDescription(type, difficulty) {
        const taskType = this.taskTypes[type];
        const descriptions = {
            contribution: [
                `贡献 ${this.roundToTenth(difficulty * 0.5)} SOL 到项目金库`,
                `完成一笔 ${this.roundToTenth(difficulty * 1.0)} SOL 的贡献`,
                `贡献 ${this.roundToTenth(difficulty * 1.5)} SOL 获得稀有奖励`
            ],
            social: [
                `在社区中发起了 ${Math.round(difficulty * 3)} 次讨论`,
                `与 ${Math.round(difficulty * 5)} 位社区成员互动`,
                `组织了一次社区活动，获得 ${Math.round(difficulty * 10)} 人参与`
            ],
            learning: [
                `阅读 ${Math.round(difficulty * 5)} 页项目文档`,
                `完成一个关于项目的高级学习模块`,
                `深入研究项目技术架构并编写总结`
            ],
            creative: [
                `创建 ${Math.round(difficulty * 2)} 个项目相关内容`,
                `设计一个社区活动方案`,
                `分享一个项目使用教程`
            ],
            exploration: [
                `探索项目的新功能区域`,
                `发现项目中的隐藏特性`,
                `完成一次项目深度探索`
            ]
        };
        
        const typeDescriptions = descriptions[type];
        return typeDescriptions[Math.floor(Math.random() * typeDescriptions.length)];
    }
    
    calculateTimeLimit(type, difficulty) {
        const taskType = this.taskTypes[type];
        return taskType.baseTime * (1 + difficulty * 0.5);
    }
    
    calculateReward(taskType, difficulty) {
        const baseReward = taskType.baseReward;
        return {
            experience: Math.round(baseReward * difficulty * (2 - window.enhancedSystem.difficultySystem.getCurrentDifficulty())),
            credits: Math.round(baseReward * difficulty * 10),
            bonuses: difficulty > 1.5 ? [{
                type: 'unlockSlot',
                count: 1
            }] : []
        };
    }
    
    generateTaskRequirements(type, difficulty) {
        const requirements = {
            contribution: {
                minAmount: this.roundToTenth(difficulty * 0.5)
            },
            social: {
                interactions: Math.round(difficulty * 3)
            },
            learning: {
                pagesRead: Math.round(difficulty * 5)
            },
            creative: {
                itemsCreated: Math.round(difficulty * 2)
            },
            exploration: {
                areasDiscovered: Math.ceil(difficulty)
            }
        };
        
        return requirements[type] || {};
    }
    
    roundToTenth(num) {
        return Math.round(num * 10) / 10;
    }
    
    getLatestContribution() {
        // 实际项目中会与主游戏交互
        // 这里返回模拟数据
        return {
            amount: Math.random() * 2.0 + 0.1,
            timestamp: new Date()
        };
    }
    
    getSocialInteractionCount() {
        // 实际项目中会追踪用户社交行为
        return Math.floor(Math.random() * 10);
    }
    
    getLearningProgress() {
        // 实际项目中会追踪用户学习进度
        return Math.floor(Math.random() * 20);
    }
    
    getCreativeTaskCount() {
        // 实际项目中会追踪用户 creative 任务
        return Math.floor(Math.random() * 5);
    }
    
    triggerTaskEvent(eventType, task) {
        const taskEvent = new CustomEvent(eventType, {
            detail: task
        });
        document.dispatchEvent(taskEvent);
    }
    
    showNotification(message, type) {
        // 实际项目中会使用更复杂的通知UI
        console.log(`[${type.toUpperCase()}] ${message}`);
        
        const notificationEl = document.getElementById('gameNotification');
        if (notificationEl) {
            notificationEl.textContent = message;
            notificationEl.className = 'notification ' + type;
            notificationEl.style.display = 'block';
            
            setTimeout(() => {
                notificationEl.style.display = 'none';
            }, 5000);
        }
    }
    
    saveToStorage() {
        const dataToSave = {
            activeTasks: this.activeTasks,
            completedTasks: this.completedTasks,
            maxConcurrentTasks: this.maxConcurrentTasks
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.taskSystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.taskSystem || null;
    }
    
    cleanExpiredTasks() {
        const now = new Date();
        this.activeTasks = this.activeTasks.filter(task => {
            const elapsed = (now - new Date(task.startTime)) / 1000;
            return elapsed <= task.timeLimit;
        });
    }
}

/**
 * 技能树系统
 */
class SkillTreeSystem {
    constructor() {
        this.skills = this.initializeSkillTree();
        this.unlockedSkills = [];
        this.skillPoints = 0;
        this.experiencePoints = 0;
        
        this.init();
    }
    
    init() {
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.unlockedSkills = savedData.unlockedSkills || [];
            this.skillPoints = savedData.skillPoints || 0;
            this.experiencePoints = savedData.experiencePoints || 0;
        }
    }
    
    initializeSkillTree() {
        return {
            // 贡献技能
            contribution: {
                id: 'contribution',
                name: '贡献大师',
                description: '提高贡献效率和奖励',
                icon: '💎',
                maxLevel: 5,
                currentLevel: 0,
                cost: [1, 2, 3, 5, 8],
                effects: [
                    { type: 'contribution_bonus', value: 0.05 },
                    { type: 'reward_multiplier', value: 0.1 },
                    { type: 'fee_reduction', value: 0.02 },
                    { type: 'nft_bonus', value: 0.1 },
                    { type: 'exclusive_tiers', value: 1 }
                ],
                requires: [],
                position: { x: 150, y: 50 }
            },
            
            // 社交技能
            social: {
                id: 'social',
                name: '社交专家',
                description: '增强社交互动效果',
                icon: '👥',
                maxLevel: 5,
                currentLevel: 0,
                cost: [1, 2, 3, 5, 8],
                effects: [
                    { type: 'influence_radius', value: 1 },
                    { type: 'connection_bonus', value: 0.1 },
                    { type: 'event_participation', value: 0.15 },
                    { type: 'network_effect', value: 0.2 },
                    { type: 'community_leader', value: 1 }
                ],
                requires: [],
                position: { x: 50, y: 150 }
            },
            
            // 学习技能
            learning: {
                id: 'learning',
                name: '知识探索者',
                description: '加速学习和认知过程',
                icon: '📚',
                maxLevel: 5,
                currentLevel: 0,
                cost: [1, 2, 3, 5, 8],
                effects: [
                    { type: 'learning_speed', value: 0.1 },
                    { type: 'comprehension', value: 0.15 },
                    { type: 'research_bonus', value: 0.1 },
                    { type: 'teaching_ability', value: 0.2 },
                    { type: 'knowledge_sharing', value: 0.25 }
                ],
                requires: [],
                position: { x: 250, y: 150 }
            },
            
            // 高级技能（需要前置技能）
            master_contributor: {
                id: 'master_contributor',
                name: '贡献大师',
                description: '解锁顶级贡献奖励',
                icon: '👑',
                maxLevel: 1,
                currentLevel: 0,
                cost: [10],
                effects: [
                    { type: 'exclusive_access', value: 1 },
                    { type: 'vip_recognition', value: 1 }
                ],
                requires: ['contribution'],
                position: { x: 150, y: 250 }
            },
            
            community_leader: {
                id: 'community_leader',
                name: '社区领袖',
                description: '获得社区影响力',
                icon: '🌟',
                maxLevel: 3,
                currentLevel: 0,
                cost: [5, 8, 12],
                effects: [
                    { type: 'leadership_range', value: 2 },
                    { type: 'event_hosting', value: 1 },
                    { type: 'decision_input', value: 0.1 }
                ],
                requires: ['social'],
                position: { x: 50, y: 350 }
            },
            
            knowledge_master: {
                id: 'knowledge_master',
                name: '知识大师',
                description: '掌握深度知识',
                icon: '🧠',
                maxLevel: 3,
                currentLevel: 0,
                cost: [5, 8, 12],
                effects: [
                    { type: 'insight_generation', value: 0.2 },
                    { type: 'tutorials_created', value: 1 },
                    { type: 'mentorship', value: 0.15 }
                ],
                requires: ['learning'],
                position: { x: 250, y: 350 }
            }
        };
    }
    
    upgradeSkill(skillId) {
        const skill = this.skills[skillId];
        if (!skill) {
            this.showNotification('技能不存在', 'error');
            return false;
        }
        
        // 检查是否满足升级条件
        if (!this.canUpgradeSkill(skillId)) {
            return false;
        }
        
        const cost = skill.cost[skill.currentLevel];
        this.skillPoints -= cost;
        skill.currentLevel++;
        
        // 如果是新解锁的技能，添加到已解锁列表
        if (!this.unlockedSkills.includes(skillId) && skill.currentLevel > 0) {
            this.unlockedSkills.push(skillId);
        }
        
        // 应用技能效果
        this.applySkillEffects(skillId, skill.currentLevel);
        
        // 触发技能升级事件
        this.triggerSkillEvent('skillUpgraded', {
            skillId: skillId,
            newLevel: skill.currentLevel,
            skill: skill
        });
        
        // 显示升级通知
        this.showNotification(`技能升级: ${skill.name} 等级 ${skill.currentLevel}`, 'success');
        
        // 保存数据
        this.saveToStorage();
        
        return true;
    }
    
    canUpgradeSkill(skillId) {
        const skill = this.skills[skillId];
        if (!skill) return false;
        
        // 检查是否已达到最大等级
        if (skill.currentLevel >= skill.maxLevel) {
            this.showNotification('技能已达到最大等级', 'warning');
            return false;
        }
        
        // 检查是否有足够的技能点
        const cost = skill.cost[skill.currentLevel];
        if (this.skillPoints < cost) {
            this.showNotification(`需要 ${cost} 个技能点`, 'warning');
            return false;
        }
        
        // 检查前置技能
        for (const requiredId of skill.requires) {
            const requiredSkill = this.skills[requiredId];
            if (!requiredSkill || requiredSkill.currentLevel === 0) {
                this.showNotification(`需要先解锁技能: ${requiredSkill.name}`, 'warning');
                return false;
            }
        }
        
        return true;
    }
    
    applySkillEffects(skillId, level) {
        const skill = this.skills[skillId];
        if (!skill || level <= 0) return;
        
        // 应用当前等级的效果
        const effect = skill.effects[level - 1];
        if (!effect) return;
        
        // 根据效果类型应用不同的效果
        switch (effect.type) {
            case 'contribution_bonus':
                // 贡献加成
                this.applyContributionBonus(effect.value);
                break;
            case 'reward_multiplier':
                // 奖励倍数
                this.applyRewardMultiplier(effect.value);
                break;
            // 处理其他效果类型...
        }
    }
    
    applyContributionBonus(bonus) {
        // 实际项目中会影响贡献计算
        console.log(`应用贡献加成: ${bonus * 100}%`);
    }
    
    applyRewardMultiplier(multiplier) {
        // 实际项目中会影响奖励计算
        console.log(`应用奖励倍数: ${multiplier * 100}%`);
    }
    
    getSkillEffect(skillId) {
        const skill = this.skills[skillId];
        if (!skill || skill.currentLevel === 0) return 0;
        
        const effect = skill.effects[skill.currentLevel - 1];
        return effect ? effect.value : 0;
    }
    
    getTotalEffect(effectType) {
        let totalEffect = 0;
        
        for (const skillId in this.skills) {
            const skill = this.skills[skillId];
            if (skill.currentLevel > 0) {
                const effect = skill.effects[skill.currentLevel - 1];
                if (effect && effect.type === effectType) {
                    totalEffect += effect.value;
                }
            }
        }
        
        return totalEffect;
    }
    
    addSkillPoints(amount) {
        this.skillPoints += amount;
        this.showNotification(`获得 ${amount} 个技能点`, 'bonus');
        this.saveToStorage();
    }
    
    addExperiencePoints(amount) {
        this.experiencePoints += amount;
        
        // 每10点经验转换为1个技能点
        if (this.experiencePoints >= 10) {
            const convertedPoints = Math.floor(this.experiencePoints / 10);
            this.skillPoints += convertedPoints;
            this.experiencePoints -= convertedPoints * 10;
            
            this.showNotification(`经验转换: ${convertedPoints} 个技能点`, 'bonus');
        }
        
        this.saveToStorage();
    }
    
    getUnlockedSkillCount() {
        return this.unlockedSkills.length;
    }
    
    getSkillTreeData() {
        return {
            skills: this.skills,
            unlockedSkills: this.unlockedSkills,
            skillPoints: this.skillPoints,
            experiencePoints: this.experiencePoints
        };
    }
    
    triggerSkillEvent(eventType, data) {
        const skillEvent = new CustomEvent(eventType, {
            detail: data
        });
        document.dispatchEvent(skillEvent);
    }
    
    showNotification(message, type) {
        console.log(`[${type.toUpperCase()}] ${message}`);
        
        const notificationEl = document.getElementById('gameNotification');
        if (notificationEl) {
            notificationEl.textContent = message;
            notificationEl.className = 'notification ' + type;
            notificationEl.style.display = 'block';
            
            setTimeout(() => {
                notificationEl.style.display = 'none';
            }, 5000);
        }
    }
    
    saveToStorage() {
        const dataToSave = {
            skills: this.skills,
            unlockedSkills: this.unlockedSkills,
            skillPoints: this.skillPoints,
            experiencePoints: this.experiencePoints
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.skillTreeSystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.skillTreeSystem || null;
    }
    
    resetSkillTree() {
        // 重置技能树
        for (const skillId in this.skills) {
            this.skills[skillId].currentLevel = 0;
        }
        
        this.unlockedSkills = [];
        this.skillPoints = 0;
        this.experiencePoints = 0;
        
        this.saveToStorage();
        this.showNotification('技能树已重置', 'info');
    }
}

/**
 * 社交互动系统
 */
class SocialInteractionSystem {
    constructor() {
        this.connections = [];
        this.messages = [];
        this.groups = [];
        this.events = [];
        this.playerProfile = this.createDefaultProfile();
        
        this.init();
    }
    
    init() {
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.connections = savedData.connections || [];
            this.messages = savedData.messages || [];
            this.groups = savedData.groups || [];
            this.events = savedData.events || [];
            this.playerProfile = savedData.playerProfile || this.createDefaultProfile();
        } else {
            // 创建一些默认社区内容
            this.createDefaultCommunityContent();
        }
    }
    
    createDefaultProfile() {
        return {
            id: this.generateId(),
            name: '玩家',
            avatar: 'default',
            level: 1,
            reputation: 0,
            bio: '新加入的社区成员',
            interests: [],
            contributions: [],
            badges: [],
            joinedAt: new Date().toISOString()
        };
    }
    
    createDefaultCommunityContent() {
        // 创建默认社区小组
        this.groups = [
            {
                id: this.generateId(),
                name: '新手村',
                description: '新成员的交流社区',
                memberCount: 15,
                isPrivate: false,
                tags: ['新手', '问答', '交流']
            },
            {
                id: this.generateId(),
                name: '技术讨论',
                description: '项目技术相关讨论',
                memberCount: 8,
                isPrivate: false,
                tags: ['技术', '开发', '讨论']
            },
            {
                id: this.generateId(),
                name: '贡献者联盟',
                description: '活跃贡献者的专属社区',
                memberCount: 4,
                isPrivate: true,
                tags: ['贡献', '精英', '讨论']
            }
        ];
        
        // 创建默认社区事件
        this.events = [
            {
                id: this.generateId(),
                title: '每周社区会议',
                description: '讨论项目进展和社区活动',
                startTime: this.getNextWeekday(new Date(), 1), // 下周一
                duration: 60, // 分钟
                type: 'meeting',
                maxParticipants: 50,
                currentParticipants: 12,
                isRecurring: true
            },
            {
                id: this.generateId(),
                title: '新功能体验活动',
                description: '体验最新功能并反馈意见',
                startTime: this.getNextWeekday(new Date(), 3), // 下周三
                duration: 90,
                type: 'activity',
                maxParticipants: 30,
                currentParticipants: 7,
                isRecurring: false
            }
        ];
    }
    
    createConnection(profileId, name = null) {
        // 检查是否已经是好友
        if (this.connections.some(conn => conn.profileId === profileId)) {
            this.showNotification('已经是好友了', 'info');
            return null;
        }
        
        const connection = {
            id: this.generateId(),
            profileId: profileId,
            name: name || `用户${profileId.slice(0, 8)}`,
            avatar: 'default',
            level: Math.floor(Math.random() * 20) + 1,
            reputation: Math.floor(Math.random() * 100),
            status: 'online', // online, away, offline
            connectedAt: new Date().toISOString(),
            interactionCount: 0,
            lastInteraction: null
        };
        
        this.connections.push(connection);
        
        // 触发社交连接事件
        this.triggerSocialEvent('connectionCreated', connection);
        
        // 显示连接通知
        this.showNotification(`新社交连接: ${connection.name}`, 'success');
        
        // 保存数据
        this.saveToStorage();
        
        return connection;
    }
    
    joinGroup(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (!group) {
            this.showNotification('社区小组不存在', 'error');
            return false;
        }
        
        if (group.isPrivate) {
            this.showNotification('这是一个私密小组，需要邀请才能加入', 'warning');
            return false;
        }
        
        // 检查是否已经是成员
        if (group.members && group.members.includes(this.playerProfile.id)) {
            this.showNotification('已经是该小组成员', 'info');
            return false;
        }
        
        // 加入小组
        if (!group.members) group.members = [];
        group.members.push(this.playerProfile.id);
        group.memberCount++;
        
        // 触发加入小组事件
        this.triggerSocialEvent('groupJoined', {
            groupId: groupId,
            group: group,
            playerId: this.playerProfile.id
        });
        
        // 显示加入通知
        this.showNotification(`已加入小组: ${group.name}`, 'success');
        
        // 保存数据
        this.saveToStorage();
        
        return true;
    }
    
    registerEvent(eventId) {
        const event = this.events.find(e => e.id === eventId);
        if (!event) {
            this.showNotification('社区活动不存在', 'error');
            return false;
        }
        
        if (event.currentParticipants >= event.maxParticipants) {
            this.showNotification('活动报名已满', 'warning');
            return false;
        }
        
        // 检查是否已经报名
        if (event.participants && event.participants.includes(this.playerProfile.id)) {
            this.showNotification('已经报名该活动', 'info');
            return false;
        }
        
        // 报名参加活动
        if (!event.participants) event.participants = [];
        event.participants.push(this.playerProfile.id);
        event.currentParticipants++;
        
        // 触发报名事件
        this.triggerSocialEvent('eventRegistered', {
            eventId: eventId,
            event: event,
            playerId: this.playerProfile.id
        });
        
        // 显示报名通知
        this.showNotification(`已报名活动: ${event.title}`, 'success');
        
        // 保存数据
        this.saveToStorage();
        
        return true;
    }
    
    sendMessage(connectionId, content) {
        const connection = this.connections.find(conn => conn.id === connectionId);
        if (!connection) {
            this.showNotification('连接不存在', 'error');
            return false;
        }
        
        const message = {
            id: this.generateId(),
            senderId: this.playerProfile.id,
            receiverId: connectionId,
            content: content,
            timestamp: new Date().toISOString(),
            isRead: false
        };
        
        this.messages.push(message);
        
        // 更新连接互动计数
        connection.interactionCount++;
        connection.lastInteraction = new Date().toISOString();
        
        // 触发消息事件
        this.triggerSocialEvent('messageSent', {
            message: message,
            connection: connection
        });
        
        // 保存数据
        this.saveToStorage();
        
        return message;
    }
    
    getConnections() {
        return this.connections;
    }
    
    getGroups() {
        return this.groups;
    }
    
    getEvents() {
        return this.events;
    }
    
    getMessages(connectionId = null) {
        if (connectionId) {
            return this.messages.filter(msg => 
                (msg.senderId === this.playerProfile.id && msg.receiverId === connectionId) ||
                (msg.senderId === connectionId && msg.receiverId === this.playerProfile.id)
            );
        }
        return this.messages;
    }
    
    getConnectionCount() {
        return this.connections.length;
    }
    
    getJoinedGroupCount() {
        return this.groups.filter(group => 
            group.members && group.members.includes(this.playerProfile.id)
        ).length;
    }
    
    getUpcomingEvents() {
        const now = new Date();
        return this.events.filter(event => 
            new Date(event.startTime) > now
        );
    }
    
    getUnreadMessageCount() {
        return this.messages.filter(msg => 
            msg.receiverId === this.playerProfile.id && !msg.isRead
        ).length;
    }
    
    markMessageAsRead(messageId) {
        const message = this.messages.find(msg => msg.id === messageId);
        if (message) {
            message.isRead = true;
            this.saveToStorage();
        }
    }
    
    updatePlayerProfile(updates) {
        this.playerProfile = { ...this.playerProfile, ...updates };
        this.saveToStorage();
    }
    
    // 工具方法
    generateId() {
        return 'soc_' + Math.random().toString(36).substr(2, 9);
    }
    
    getNextWeekday(date, weekday) {
        const result = new Date(date);
        const dayOfWeek = date.getDay();
        const daysUntilWeekday = (weekday + 7 - dayOfWeek) % 7 || 7;
        result.setDate(date.getDate() + daysUntilWeekday);
        
        // 设置时间为晚上 7:00
        result.setHours(19, 0, 0, 0);
        
        return result.toISOString();
    }
    
    triggerSocialEvent(eventType, data) {
        const socialEvent = new CustomEvent(eventType, {
            detail: data
        });
        document.dispatchEvent(socialEvent);
    }
    
    showNotification(message, type) {
        console.log(`[${type.toUpperCase()}] ${message}`);
        
        const notificationEl = document.getElementById('gameNotification');
        if (notificationEl) {
            notificationEl.textContent = message;
            notificationEl.className = 'notification ' + type;
            notificationEl.style.display = 'block';
            
            setTimeout(() => {
                notificationEl.style.display = 'none';
            }, 5000);
        }
    }
    
    saveToStorage() {
        const dataToSave = {
            connections: this.connections,
            messages: this.messages,
            groups: this.groups,
            events: this.events,
            playerProfile: this.playerProfile
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.socialSystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.socialSystem || null;
    }
}

/**
 * 随机事件系统
 */
class RandomEventSystem {
    constructor() {
        this.availableEvents = this.initializeEvents();
        this.activeEvents = [];
        this.eventHistory = [];
        this.lastEventCheck = new Date();
        this.eventChance = 0.15; // 每次检查有15%的几率触发事件
        this.maxConcurrentEvents = 3;
    }
    
    init() {
        // 这个方法被构造函数中调用
        // 在其他地方也保持一致性
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.activeEvents = savedData.activeEvents || [];
            this.eventHistory = savedData.eventHistory || [];
            this.lastEventCheck = new Date(savedData.lastEventCheck || new Date());
            this.eventChance = savedData.eventChance || 0.15;
            this.maxConcurrentEvents = savedData.maxConcurrentEvents || 3;
        }
        
        // 加载时检查未完成的事件状态
        this.checkExpiredEvents();
    }
    
    initializeEvents() {
        return {
            bonus_reward: {
                id: 'bonus_reward',
                name: '额外奖励',
                description: '由于您的优秀表现，获得额外奖励！',
                icon: '🎁',
                rarity: 'common',
                duration: 0,
                immediateEffect: true,
                effect: { type: 'addCredits', value: 50 },
                condition: this.checkGoodPerformance.bind(this)
            },
            
            double_xp: {
                id: 'double_xp',
                name: '双倍经验',
                description: '接下来30分钟内经验获取翻倍！',
                icon: '⚡',
                rarity: 'uncommon',
                duration: 30 * 60 * 1000, // 30分钟
                immediateEffect: false,
                effect: { type: 'xpMultiplier', value: 2.0 },
                condition: () => true
            },
            
            community_challenge: {
                id: 'community_challenge',
                name: '社区挑战',
                description: '参与社区挑战，完成任务以获取丰厚奖励',
                icon: '🏆',
                rarity: 'rare',
                duration: 60 * 60 * 1000, // 1小时
                immediateEffect: false,
                effect: { 
                    type: 'createTask', 
                    taskType: 'community_challenge',
                    reward: { experience: 100, credits: 200 }
                },
                condition: this.checkSocialEngagement.bind(this)
            },
            
            mentorship_offer: {
                id: 'mentorship_offer',
                name: '导师邀请',
                description: '一位资深成员邀请您参加一对一指导',
                icon: '👨‍🏫',
                rarity: 'rare',
                duration: 24 * 60 * 60 * 1000, // 24小时
                immediateEffect: false,
                effect: { 
                    type: 'createSocialEvent', 
                    title: '导师指导会议',
                    description: '与资深成员一对一交流',
                    skillBonus: 2
                },
                condition: this.checkProgress.bind(this)
            },
            
            nft_special_edition: {
                id: 'nft_special_edition',
                name: '特别版NFT',
                description: '限时特别版NFT投放，贡献即可获得！',
                icon: '🖼️',
                rarity: 'epic',
                duration: 2 * 60 * 60 * 1000, // 2小时
                immediateEffect: false,
                effect: { 
                    type: 'nftBonus', 
                    multiplier: 1.5,
                    exclusivity: 'limited_time'
                },
                condition: () => Math.random() < 0.1 // 10%的基础几率
            },
            
            market_event: {
                id: 'market_event',
                name: '市场波动',
                description: '市场波动影响，暂时降低贡献费用！',
                icon: '📈',
                rarity: 'uncommon',
                duration: 45 * 60 * 1000, // 45分钟
                immediateEffect: false,
                effect: { type: 'feeDiscount', value: 0.3 },
                condition: () => Math.random() < 0.2
            }
        };
    }
    
    checkRandomEvents() {
        // 检查是否应该触发新事件
        const now = new Date();
        const timeSinceLastCheck = now - this.lastEventCheck;
        
        // 每分钟检查一次
        if (timeSinceLastCheck < 60 * 1000) return;
        
        this.lastEventCheck = now;
        
        // 清理过期事件
        this.checkExpiredEvents();
        
        // 检查是否应该触发新事件
        if (this.activeEvents.length >= this.maxConcurrentEvents) return;
        
        if (Math.random() < this.eventChance) {
            this.triggerRandomEvent();
        }
        
        // 保存数据
        this.saveToStorage();
    }
    
    triggerRandomEvent() {
        const eligibleEvents = this.getEligibleEvents();
        if (eligibleEvents.length === 0) return;
        
        // 随机选择一个事件
        const randomEvent = eligibleEvents[Math.floor(Math.random() * eligibleEvents.length)];
        
        // 创建事件实例
        const eventInstance = {
            id: this.generateEventId(),
            eventTemplate: randomEvent,
            startTime: new Date().toISOString(),
            endTime: randomEvent.duration > 0 
                ? new Date(Date.now() + randomEvent.duration).toISOString()
                : null,
            isActive: true,
            hasBeenSeen: false,
            hasBeenAccepted: null, // null未处理， true已接受， false已拒绝
            result: null
        };
        
        this.activeEvents.push(eventInstance);
        
        // 如果是立即效果的事件，直接应用
        if (randomEvent.immediateEffect) {
            this.applyEventEffect(eventInstance);
        }
        
        // 触发事件通知
        this.triggerEventNotification(eventInstance);
        
        // 添加到历史
        this.eventHistory.push({
            eventId: eventInstance.id,
            eventType: randomEvent.id,
            timestamp: new Date().toISOString(),
            outcome: 'triggered'
        });
    }
    
    getEligibleEvents() {
        const eligibleEvents = [];
        
        for (const eventId in this.availableEvents) {
            const event = this.availableEvents[eventId];
            
            // 检查条件
            if (event.condition && !event.condition()) continue;
            
            // 根据稀有度调整触发几率
            let chance = 1.0;
            switch (event.rarity) {
                case 'common': chance = 0.5; break;
                case 'uncommon': chance = 0.3; break;
                case 'rare': chance = 0.15; break;
                case 'epic': chance = 0.05; break;
            }
            
            if (Math.random() < chance) {
                eligibleEvents.push(event);
            }
        }
        
        return eligibleEvents;
    }
    
    acceptEvent(eventId) {
        const eventInstance = this.activeEvents.find(e => e.id === eventId);
        if (!eventInstance || eventInstance.hasBeenAccepted !== null) {
            return false;
        }
        
        eventInstance.hasBeenAccepted = true;
        
        // 应用事件效果
        this.applyEventEffect(eventInstance);
        
        // 更新历史
        this.eventHistory.push({
            eventId: eventInstance.id,
            eventType: eventInstance.eventTemplate.id,
            timestamp: new Date().toISOString(),
            outcome: 'accepted'
        });
        
        // 显示接受通知
        this.showEventNotification(`事件已接受: ${eventInstance.eventTemplate.name}`, 'success');
        
        // 触发接受事件
        this.triggerCustomEvent('eventAccepted', eventInstance);
        
        return true;
    }
    
    declineEvent(eventId) {
        const eventInstance = this.activeEvents.find(e => e.id === eventId);
        if (!eventInstance || eventInstance.hasBeenAccepted !== null) {
            return false;
        }
        
        eventInstance.hasBeenAccepted = false;
        eventInstance.isActive = false;
        
        // 更新历史
        this.eventHistory.push({
            eventId: eventInstance.id,
            eventType: eventInstance.eventTemplate.id,
            timestamp: new Date().toISOString(),
            outcome: 'declined'
        });
        
        // 显示拒绝通知
        this.showEventNotification(`事件已拒绝: ${eventInstance.eventTemplate.name}`, 'info');
        
        // 移除事件
        const index = this.activeEvents.indexOf(eventInstance);
        if (index > -1) {
            this.activeEvents.splice(index, 1);
        }
        
        // 触发拒绝事件
        this.triggerCustomEvent('eventDeclined', eventInstance);
        
        return true;
    }
    
    applyEventEffect(eventInstance) {
        const effect = eventInstance.eventTemplate.effect;
        
        switch (effect.type) {
            case 'addCredits':
                this.addCredits(effect.value);
                break;
            case 'xpMultiplier':
                this.applyXpMultiplier(effect.value, eventInstance);
                break;
            case 'createTask':
                this.createEventTask(effect, eventInstance);
                break;
            case 'createSocialEvent':
                this.createSocialEvent(effect, eventInstance);
                break;
            case 'nftBonus':
                this.applyNftBonus(effect, eventInstance);
                break;
            case 'feeDiscount':
                this.applyFeeDiscount(effect, eventInstance);
                break;
        }
        
        eventInstance.result = 'applied';
    }
    
    addCredits(amount) {
        // 添加信用点
        if (window.enhancedSystem && window.enhancedSystem.progressSystem) {
            window.enhancedSystem.progressSystem.addExperience(amount);
        }
        
        this.showEventNotification(`获得 ${amount} 点经验！`, 'bonus');
    }
    
    applyXpMultiplier(multiplier, eventInstance) {
        // 应用经验倍数
        this.showEventNotification(`经验获取倍数 x${multiplier}！`, 'bonus');
        
        // 实际项目中会影响经验计算系统
        // 这里只是示例
    }
    
    createEventTask(effect, eventInstance) {
        // 创建特殊任务
        if (window.enhancedSystem && window.enhancedSystem.taskSystem) {
            const task = window.enhancedSystem.taskSystem.createTask(effect.taskType, 1.5);
            if (task) {
                task.reward = effect.reward;
                task.eventId = eventInstance.id;
                
                this.showEventNotification(`新任务已创建: ${task.name}`, 'task');
            }
        }
    }
    
    createSocialEvent(effect, eventInstance) {
        // 创建社交事件
        if (window.enhancedSystem && window.enhancedSystem.socialSystem) {
            const socialEvent = {
                id: this.generateEventId(),
                title: effect.title,
                description: effect.description,
                startTime: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1小时后
                duration: 30, // 30分钟
                maxParticipants: 2,
                currentParticipants: 1,
                isPrivate: true,
                relatedEventId: eventInstance.id,
                skillBonus: effect.skillBonus
            };
            
            window.enhancedSystem.socialSystem.events.push(socialEvent);
            
            this.showEventNotification(`新社交活动: ${socialEvent.title}`, 'social');
        }
    }
    
    applyNftBonus(effect, eventInstance) {
        // 应用NFT奖励
        this.showEventNotification(`特别版NFT投放！奖励 x${effect.multiplier}`, 'nft');
        
        // 实际项目中会影响NFT系统
    }
    
    applyFeeDiscount(effect, eventInstance) {
        // 应用费用折扣
        this.showEventNotification(`贡献费用减少 ${(effect.value * 100)}%！`, 'discount');
        
        // 实际项目中会影响贡献系统
    }
    
    checkExpiredEvents() {
        const now = new Date();
        const expiredEvents = [];
        
        this.activeEvents.forEach(event => {
            if (event.endTime && new Date(event.endTime) <= now) {
                expiredEvents.push(event);
                event.isActive = false;
                
                // 记录过期
                this.eventHistory.push({
                    eventId: event.id,
                    eventType: event.eventTemplate.id,
                    timestamp: new Date().toISOString(),
                    outcome: 'expired'
                });
            }
        });
        
        // 移除过期事件
        expiredEvents.forEach(event => {
            const index = this.activeEvents.indexOf(event);
            if (index > -1) {
                this.activeEvents.splice(index, 1);
            }
            
            // 如果事件被接受但没有完成，触发过期事件
            if (event.hasBeenAccepted === true) {
                this.triggerCustomEvent('eventExpired', event);
            }
        });
    }
    
    getActiveEvents() {
        return this.activeEvents;
    }
    
    getPendingEventsCount() {
        return this.activeEvents.filter(event => 
            event.isActive && event.hasBeenAccepted === null
        ).length;
    }
    
    getEventHistory() {
        return this.eventHistory;
    }
    
    // 条件检查方法
    checkGoodPerformance() {
        // 检查玩家是否表现良好
        if (!window.enhancedSystem || !window.enhancedSystem.progressSystem) {
            return Math.random() < 0.3;
        }
        
        const level = window.enhancedSystem.progressSystem.getPlayerLevel();
        return level > 3 && Math.random() < 0.4;
    }
    
    checkSocialEngagement() {
        // 检查玩家社交参与度
        if (!window.enhancedSystem || !window.enhancedSystem.socialSystem) {
            return Math.random() < 0.2;
        }
        
        const connections = window.enhancedSystem.socialSystem.getConnectionCount();
        return connections > 2 && Math.random() < 0.5;
    }
    
    checkProgress() {
        // 检查玩家进度
        if (!window.enhancedSystem || !window.enhancedSystem.progressSystem) {
            return Math.random() < 0.2;
        }
        
        const level = window.enhancedSystem.progressSystem.getPlayerLevel();
        return level > 5 && Math.random() < 0.3;
    }
    
    // 工具方法
    generateEventId() {
        return 'evt_' + Math.random().toString(36).substr(2, 9);
    }
    
    triggerEventNotification(eventInstance) {
        const event = eventInstance.eventTemplate;
        this.showEventNotification(
            `随机事件: ${event.name} - ${event.description}`,
            'event'
        );
        
        // 触发UI更新事件
        this.triggerCustomEvent('newRandomEvent', eventInstance);
    }
    
    showEventNotification(message, type) {
        console.log(`[EVENT-${type.toUpperCase()}] ${message}`);
        
        // 实际项目中会有更复杂的UI
        const notificationEl = document.getElementById('eventNotification');
        if (notificationEl) {
            notificationEl.textContent = message;
            notificationEl.className = 'event-notification ' + type;
            notificationEl.style.display = 'block';
            
            setTimeout(() => {
                notificationEl.style.display = 'none';
            }, 8000);
        }
    }
    
    triggerCustomEvent(eventType, data) {
        const event = new CustomEvent(eventType, {
            detail: data
        });
        document.dispatchEvent(event);
    }
    
    saveToStorage() {
        const dataToSave = {
            activeEvents: this.activeEvents,
            eventHistory: this.eventHistory,
            lastEventCheck: this.lastEventCheck,
            eventChance: this.eventChance,
            maxConcurrentEvents: this.maxConcurrentEvents
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.eventSystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.eventSystem || null;
    }
}

/**
 * 视觉和音效反馈系统
 */
class VisualAudioFeedbackSystem {
    constructor() {
        this.settings = {
            soundEnabled: true,
            musicEnabled: true,
            animationsEnabled: true,
            hapticFeedback: true,
            visualEffects: true
        };
        
        this.soundEffects = this.initializeSoundEffects();
        this.animations = this.initializeAnimations();
        this.particles = this.initializeParticles();
        
        this.init();
    }
    
    init() {
        const savedData = this.loadFromStorage();
        if (savedData) {
            this.settings = { ...this.settings, ...savedData.settings };
        }
        
        // 设置全局事件监听
        this.setupGlobalEventListeners();
    }
    
    initializeSoundEffects() {
        return {
            success: {
                name: 'success',
                volume: 0.7,
                duration: 500,
                frequency: 800,
                type: 'sine'
            },
            error: {
                name: 'error',
                volume: 0.5,
                duration: 300,
                frequency: 300,
                type: 'sawtooth'
            },
            level_up: {
                name: 'level_up',
                volume: 0.8,
                duration: 1000,
                frequency: 1200,
                type: 'triangle'
            },
            achievement: {
                name: 'achievement',
                volume: 0.9,
                duration: 1500,
                frequency: 1500,
                type: 'square'
            },
            click: {
                name: 'click',
                volume: 0.3,
                duration: 100,
                frequency: 600,
                type: 'sine'
            },
            reward: {
                name: 'reward',
                volume: 0.6,
                duration: 800,
                frequency: 1000,
                type: 'sine'
            },
            notification: {
                name: 'notification',
                volume: 0.4,
                duration: 400,
                frequency: 700,
                type: 'triangle'
            }
        };
    }
    
    initializeAnimations() {
        return {
            shake: {
                name: 'shake',
                duration: 500,
                intensity: 5
            },
            bounce: {
                name: 'bounce',
                duration: 800,
                height: 10
            },
            pulse: {
                name: 'pulse',
                duration: 1000,
                scale: 1.2
            },
            fade_in: {
                name: 'fade_in',
                duration: 300,
                fromOpacity: 0,
                toOpacity: 1
            },
            slide_up: {
                name: 'slide_up',
                duration: 400,
                distance: 20
            },
            glow: {
                name: 'glow',
                duration: 2000,
                intensity: 3
            }
        };
    }
    
    initializeParticles() {
        return {
            sparkles: {
                name: 'sparkles',
                particleCount: 15,
                color: '#FFD700',
                size: 3,
                speed: 2,
                lifetime: 1500
            },
            confetti: {
                name: 'confetti',
                particleCount: 30,
                colors: ['#FF5252', '#FFEB3B', '#4CAF50', '#2196F3', '#9C27B0'],
                size: 5,
                speed: 3,
                lifetime: 2000
            },
            stars: {
                name: 'stars',
                particleCount: 10,
                color: '#FFFFFF',
                size: 2,
                speed: 1,
                lifetime: 1200
            },
            bubbles: {
                name: 'bubbles',
                particleCount: 8,
                color: '#00BCD4',
                size: 4,
                speed: 1.5,
                lifetime: 1800
            }
        };
    }
    
    setupGlobalEventListeners() {
        // 监听各种游戏事件并提供反馈
        
        // 等级提升事件
        document.addEventListener('playerLevelUp', (event) => {
            this.playSound('level_up');
            this.playAnimation('bounce', event.detail.target);
            this.createParticles('confetti', event.detail.target);
            this.showLevelUpEffect(event.detail);
        });
        
        // 成就解锁事件
        document.addEventListener('achievementUnlocked', (event) => {
            this.playSound('achievement');
            this.playAnimation('pulse', event.detail.target);
            this.createParticles('sparkles', event.detail.target);
            this.showAchievementNotification(event.detail);
        });
        
        // 任务完成事件
        document.addEventListener('taskCompleted', (event) => {
            this.playSound('success');
            this.playAnimation('fade_in', event.detail.target);
            this.createParticles('stars', event.detail.target);
            this.showTaskCompletionFeedback(event.detail);
        });
        
        // 随机事件触发
        document.addEventListener('newRandomEvent', (event) => {
            this.playSound('notification');
            this.playAnimation('glow', event.detail.target);
            this.showRandomEventNotification(event.detail);
        });
        
        // 技能解锁事件
        document.addEventListener('skillUpgraded', (event) => {
            this.playSound('reward');
            this.playAnimation('bounce', event.detail.target);
            this.createParticles('bubbles', event.detail.target);
            this.showSkillUpgradeFeedback(event.detail);
        });
        
        // 社交连接事件
        document.addEventListener('connectionCreated', (event) => {
            this.playSound('click');
            this.playAnimation('fade_in', event.detail.target);
            this.showSocialConnectionFeedback(event.detail);
        });
    }
    
    playSound(soundName, element = null) {
        if (!this.settings.soundEnabled) return;
        
        const sound = this.soundEffects[soundName];
        if (!sound) return;
        
        // 使用Web Audio API创建声音
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.type = sound.type;
            oscillator.frequency.value = sound.frequency;
            gainNode.gain.value = sound.volume;
            
            oscillator.start();
            
            // 淡出效果
            gainNode.gain.exponentialRampToValueAtTime(
                0.00001, audioContext.currentTime + sound.duration / 1000
            );
            
            oscillator.stop(audioContext.currentTime + sound.duration / 1000);
        } catch (e) {
            console.error('音效播放失败:', e);
        }
    }
    
    playAnimation(animationName, element) {
        if (!this.settings.animationsEnabled || !element) return;
        
        const animation = this.animations[animationName];
        if (!animation) return;
        
        // 移除之前的动画类
        element.className = element.className.replace(/animate-\w+/g, '');
        
        // 添加动画类
        element.classList.add(`animate-${animationName}`);
        
        // 设置CSS动画变量
        element.style.setProperty('--animation-duration', `${animation.duration}ms`);
        
        switch (animationName) {
            case 'shake':
                element.style.setProperty('--shake-intensity', `${animation.intensity}px`);
                break;
            case 'bounce':
                element.style.setProperty('--bounce-height', `${animation.height}px`);
                break;
            case 'pulse':
                element.style.setProperty('--pulse-scale', animation.scale);
                break;
            case 'fade_in':
                element.style.setProperty('--fade-from-opacity', animation.fromOpacity);
                element.style.setProperty('--fade-to-opacity', animation.toOpacity);
                break;
            case 'slide_up':
                element.style.setProperty('--slide-distance', `${animation.distance}px`);
                break;
            case 'glow':
                element.style.setProperty('--glow-intensity', `${animation.intensity}px`);
                break;
        }
        
        // 动画结束后移除类
        setTimeout(() => {
            element.classList.remove(`animate-${animationName}`);
        }, animation.duration);
    }
    
    createParticles(particleType, element) {
        if (!this.settings.visualEffects || !element) return;
        
        const particles = this.particles[particleType];
        if (!particles) return;
        
        // 创建粒子容器
        const container = document.createElement('div');
        container.className = 'particles-container';
        container.style.position = 'absolute';
        container.style.top = '0';
        container.style.left = '0';
        container.style.width = '100%';
        container.style.height = '100%';
        container.style.pointerEvents = 'none';
        container.style.overflow = 'hidden';
        container.style.zIndex = '9999';
        
        element.style.position = 'relative';
        element.appendChild(container);
        
        // 创建粒子
        for (let i = 0; i < particles.particleCount; i++) {
            this.createParticle(container, particles);
        }
        
        // 生命周期结束后移除容器
        setTimeout(() => {
            if (element.contains(container)) {
                element.removeChild(container);
            }
        }, particles.lifetime);
    }
    
    createParticle(container, config) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // 设置粒子样式
        particle.style.position = 'absolute';
        particle.style.width = `${config.size}px`;
        particle.style.height = `${config.size}px`;
        particle.style.borderRadius = '50%';
        
        // 设置颜色
        if (config.colors) {
            particle.style.backgroundColor = config.colors[Math.floor(Math.random() * config.colors.length)];
        } else {
            particle.style.backgroundColor = config.color;
        }
        
        // 随机位置
        const startX = Math.random() * 100;
        const startY = Math.random() * 100;
        particle.style.left = `${startX}%`;
        particle.style.top = `${startY}%`;
        
        // 设置动画
        const duration = config.lifetime + Math.random() * 500;
        const moveX = (Math.random() - 0.5) * 100;
        const moveY = (Math.random() - 0.5) * 100;
        
        particle.style.animation = `particleFloat ${duration}ms ease-out forwards`;
        particle.style.setProperty('--move-x', `${moveX}px`);
        particle.style.setProperty('--move-y', `${moveY}px`);
        particle.style.setProperty('--fade-duration', `${duration}ms`);
        
        container.appendChild(particle);
    }
    
    showLevelUpEffect(levelData) {
        // 创建等级提升特效
        const levelUpElement = document.createElement('div');
        levelUpElement.className = 'level-up-effect';
        levelUpElement.innerHTML = `
            <div class="level-up-content">
                <div class="level-up-title">等级提升!</div>
                <div class="new-level">LV ${levelData.level}</div>
                <div class="level-up-bonus">
                    经验加成 +${Math.round(levelData.bonusRewards.experienceMultiplier * 100)}%
                </div>
            </div>
        `;
        
        document.body.appendChild(levelUpElement);
        
        setTimeout(() => {
            if (document.body.contains(levelUpElement)) {
                document.body.removeChild(levelUpElement);
            }
        }, 3000);
    }
    
    showAchievementNotification(achievement) {
        // 创建成就通知
        const achievementEl = document.createElement('div');
        achievementEl.className = 'achievement-popup';
        achievementEl.innerHTML = `
            <div class="achievement-icon">🏆</div>
            <div class="achievement-content">
                <div class="achievement-name">${achievement.name}</div>
                <div class="achievement-rarity ${achievement.rarity}">${achievement.rarity.toUpperCase()}</div>
            </div>
        `;
        
        document.body.appendChild(achievementEl);
        
        setTimeout(() => {
            if (document.body.contains(achievementEl)) {
                document.body.removeChild(achievementEl);
            }
        }, 4000);
    }
    
    showRandomEventNotification(event) {
        // 创建随机事件通知
        const eventNotification = document.createElement('div');
        eventNotification.className = 'random-event-popup';
        eventNotification.innerHTML = `
            <div class="event-icon">${event.eventTemplate.icon}</div>
            <div class="event-content">
                <div class="event-title">${event.eventTemplate.name}</div>
                <div class="event-description">${event.eventTemplate.description}</div>
                <div class="event-actions">
                    <button class="event-accept" data-event-id="${event.id}">接受</button>
                    <button class="event-decline" data-event-id="${event.id}">拒绝</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(eventNotification);
        
        // 添加按钮事件监听
        const acceptBtn = eventNotification.querySelector('.event-accept');
        const declineBtn = eventNotification.querySelector('.event-decline');
        
        acceptBtn.addEventListener('click', () => {
            if (window.enhancedSystem && window.enhancedSystem.eventSystem) {
                window.enhancedSystem.eventSystem.acceptEvent(event.id);
            }
            if (document.body.contains(eventNotification)) {
                document.body.removeChild(eventNotification);
            }
        });
        
        declineBtn.addEventListener('click', () => {
            if (window.enhancedSystem && window.enhancedSystem.eventSystem) {
                window.enhancedSystem.eventSystem.declineEvent(event.id);
            }
            if (document.body.contains(eventNotification)) {
                document.body.removeChild(eventNotification);
            }
        });
        
        // 自动关闭
        setTimeout(() => {
            if (document.body.contains(eventNotification)) {
                document.body.removeChild(eventNotification);
            }
        }, 15000);
    }
    
    showTaskCompletionFeedback(task) {
        // 创建任务完成反馈
        const taskFeedback = document.createElement('div');
        taskFeedback.className = 'task-feedback';
        taskFeedback.innerHTML = `
            <div class="task-icon">${task.icon}</div>
            <div class="task-content">
                <div class="task-title">任务完成: ${task.name}</div>
                <div class="task-reward">+${task.reward.experience} XP</div>
            </div>
        `;
        
        document.body.appendChild(taskFeedback);
        
        setTimeout(() => {
            if (document.body.contains(taskFeedback)) {
                document.body.removeChild(taskFeedback);
            }
        }, 3000);
    }
    
    showSkillUpgradeFeedback(skillData) {
        // 创建技能升级反馈
        const skillFeedback = document.createElement('div');
        skillFeedback.className = 'skill-feedback';
        skillFeedback.innerHTML = `
            <div class="skill-icon">${skillData.skill.icon}</div>
            <div class="skill-content">
                <div class="skill-title">技能升级: ${skillData.skill.name}</div>
                <div class="skill-level">等级 ${skillData.newLevel}</div>
            </div>
        `;
        
        document.body.appendChild(skillFeedback);
        
        setTimeout(() => {
            if (document.body.contains(skillFeedback)) {
                document.body.removeChild(skillFeedback);
            }
        }, 3000);
    }
    
    showSocialConnectionFeedback(connection) {
        // 创建社交连接反馈
        const connectionFeedback = document.createElement('div');
        connectionFeedback.className = 'connection-feedback';
        connectionFeedback.innerHTML = `
            <div class="connection-content">
                <div class="connection-title">新连接: ${connection.name}</div>
                <div class="connection-level">等级 ${connection.level}</div>
            </div>
        `;
        
        document.body.appendChild(connectionFeedback);
        
        setTimeout(() => {
            if (document.body.contains(connectionFeedback)) {
                document.body.removeChild(connectionFeedback);
            }
        }, 3000);
    }
    
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.saveToStorage();
    }
    
    getSettings() {
        return { ...this.settings };
    }
    
    saveToStorage() {
        const dataToSave = {
            settings: this.settings
        };
        
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        enhancedSystem.feedbackSystem = dataToSave;
        localStorage.setItem('enhancedSystem', JSON.stringify(enhancedSystem));
    }
    
    loadFromStorage() {
        const enhancedSystem = JSON.parse(localStorage.getItem('enhancedSystem') || '{}');
        return enhancedSystem.feedbackSystem || null;
    }
}

/**
 * 存档系统
 */
class SaveGameSystem {
    constructor() {
        this.saveSlots = [];
        this.maxSaveSlots = 5;
        this.autoSaveInterval = 5 * 60 * 1000; // 5分钟
        this.lastAutoSave = new Date();
        this.autoSaveEnabled = true;
        
        this.init();
    }
    
    init() {
        // 加载存档信息
        this.loadSaveSlots();
        
        // 设置自动保存定时器
        if (this.autoSaveEnabled) {
            setInterval(() => {
                if (this.needsAutoSave()) {
                    this.autoSave();
                }
            }, this.autoSaveInterval);
        }
    }
    
    loadSaveSlots() {
        const savedData = localStorage.getItem('saveSlots');
        if (savedData) {
            this.saveSlots = JSON.parse(savedData);
        }
    }
    
    save(slotId = 1, description = '') {
        // 检查存档槽位是否有效
        if (slotId < 1 || slotId > this.maxSaveSlots) {
            throw new Error(`存档槽位必须在1到${this.maxSaveSlots}之间`);
        }
        
        // 收集所有游戏数据
        const gameData = this.collectAllGameData();
        
        // 创建存档记录
        const saveData = {
            slotId: slotId,
            description: description || `存档槽位 ${slotId}`,
            timestamp: new Date().toISOString(),
            playTime: this.calculateTotalPlayTime(),
            gameVersion: '1.0.0', // 实际项目中应使用版本管理系统
            data: gameData,
            screenshot: this.captureScreenshot() // 可选功能
        };
        
        // 查找或创建存档槽位
        let slotIndex = this.saveSlots.findIndex(slot => slot.slotId === slotId);
        if (slotIndex === -1) {
            slotIndex = this.saveSlots.length;
            this.saveSlots.push(saveData);
        } else {
            this.saveSlots[slotIndex] = saveData;
        }
        
        // 保存到本地存储
        this.saveSaveSlots();
        
        // 更新自动保存时间
        this.lastAutoSave = new Date();
        
        // 触发保存完成事件
        this.triggerSaveEvent('gameSaved', { slotId, description });
        
        return saveData;
    }
    
    load(slotId) {
        // 查找存档槽位
        const saveSlot = this.saveSlots.find(slot => slot.slotId === slotId);
        if (!saveSlot) {
            throw new Error(`存档槽位 ${slotId} 不存在`);
        }
        
        // 恢复游戏数据
        this.restoreGameData(saveSlot.data);
        
        // 更新最后保存时间
        this.lastAutoSave = new Date();
        
        // 触发加载完成事件
        this.triggerSaveEvent('gameLoaded', { slotId, timestamp: saveSlot.timestamp });
        
        return saveSlot;
    }
    
    delete(slotId) {
        // 查找并删除存档槽位
        const slotIndex = this.saveSlots.findIndex(slot => slot.slotId === slotId);
        if (slotIndex === -1) {
            throw new Error(`存档槽位 ${slotId} 不存在`);
        }
        
        const deletedSlot = this.saveSlots[slotIndex];
        this.saveSlots.splice(slotIndex, 1);
        
        // 更新本地存储
        this.saveSaveSlots();
        
        // 触发删除完成事件
        this.triggerSaveEvent('gameDeleted', { slotId, deletedSlot });
        
        return deletedSlot;
    }
    
    autoSave() {
        if (!this.autoSaveEnabled) return false;
        
        // 使用槽位0作为自动存档槽位
        this.save(0, `自动存档 - ${new Date().toLocaleString()}`);
        
        // 更新最后自动保存时间
        this.lastAutoSave = new Date();
        
        return true;
    }
    
    needsAutoSave() {
        // 检查是否需要自动保存
        const now = new Date();
        const timeSinceLastSave = now - this.lastAutoSave;
        
        // 如果距离上次保存时间超过自动保存间隔
        return timeSinceLastSave >= this.autoSaveInterval;
    }
    
    collectAllGameData() {
        // 收集所有子系统的数据
        const gameData = {
            enhancedSystem: {
                playerProgress: window.enhancedSystem ? window.enhancedSystem.progressSystem.exportData() : null,
                timestamp: new Date().toISOString(),
                systemVersion: '1.0.0'
            }
        };
        
        // 收集其他系统的数据
        if (window.enhancedSystem) {
            if (window.enhancedSystem.difficultySystem) {
                gameData.difficultySystem = {
                    currentDifficulty: window.enhancedSystem.difficultySystem.getCurrentDifficulty(),
                    performanceMetrics: window.enhancedSystem.difficultySystem.performanceMetrics
                };
            }
            
            if (window.enhancedSystem.taskSystem) {
                gameData.taskSystem = {
                    activeTasks: window.enhancedSystem.taskSystem.getActiveTasks(),
                    completedTasks: window.enhancedSystem.taskSystem.getCompletedTasks()
                };
            }
            
            if (window.enhancedSystem.skillTreeSystem) {
                gameData.skillTreeSystem = window.enhancedSystem.skillTreeSystem.getSkillTreeData();
            }
            
            if (window.enhancedSystem.socialSystem) {
                gameData.socialSystem = {
                    connections: window.enhancedSystem.socialSystem.getConnections(),
                    groups: window.enhancedSystem.socialSystem.getGroups(),
                    playerProfile: window.enhancedSystem.socialSystem.playerProfile
                };
            }
            
            if (window.enhancedSystem.eventSystem) {
                gameData.eventSystem = {
                    activeEvents: window.enhancedSystem.eventSystem.getActiveEvents(),
                    eventHistory: window.enhancedSystem.eventSystem.getEventHistory()
                };
            }
        }
        
        return gameData;
    }
    
    restoreGameData(gameData) {
        // 恢复玩家进度数据
        if (gameData.enhancedSystem && gameData.enhancedSystem.playerProgress) {
            if (window.enhancedSystem && window.enhancedSystem.progressSystem) {
                window.enhancedSystem.progressSystem.importData(gameData.enhancedSystem.playerProgress);
            }
        }
        
        // 恢复其他子系统数据
        if (gameData.difficultySystem && window.enhancedSystem && window.enhancedSystem.difficultySystem) {
            window.enhancedSystem.difficultySystem.currentDifficulty = gameData.difficultySystem.currentDifficulty;
            window.enhancedSystem.difficultySystem.performanceMetrics = gameData.difficultySystem.performanceMetrics;
        }
        
        if (gameData.taskSystem && window.enhancedSystem && window.enhancedSystem.taskSystem) {
            window.enhancedSystem.taskSystem.activeTasks = gameData.taskSystem.activeTasks || [];
            window.enhancedSystem.taskSystem.completedTasks = gameData.taskSystem.completedTasks || [];
        }
        
        if (gameData.skillTreeSystem && window.enhancedSystem && window.enhancedSystem.skillTreeSystem) {
            window.enhancedSystem.skillTreeSystem.skills = gameData.skillTreeSystem.skills;
            window.enhancedSystem.skillTreeSystem.unlockedSkills = gameData.skillTreeSystem.unlockedSkills;
            window.enhancedSystem.skillTreeSystem.skillPoints = gameData.skillTreeSystem.skillPoints;
        }
        
        if (gameData.socialSystem && window.enhancedSystem && window.enhancedSystem.socialSystem) {
            window.enhancedSystem.socialSystem.connections = gameData.socialSystem.connections || [];
            window.enhancedSystem.socialSystem.groups = gameData.socialSystem.groups || [];
            window.enhancedSystem.socialSystem.playerProfile = gameData.socialSystem.playerProfile || {};
        }
        
        if (gameData.eventSystem && window.enhancedSystem && window.enhancedSystem.eventSystem) {
            window.enhancedSystem.eventSystem.activeEvents = gameData.eventSystem.activeEvents || [];
            window.enhancedSystem.eventSystem.eventHistory = gameData.eventSystem.eventHistory || [];
        }
        
        // 刷新UI
        if (window.enhancedSystem && window.enhancedSystem.update) {
            window.enhancedSystem.update();
        }
    }
    
    calculateTotalPlayTime() {
        // 计算总游戏时间（示例实现）
        const startTime = localStorage.getItem('gameStartTime');
        if (!startTime) return 0;
        
        const totalPlayTime = localStorage.getItem('totalPlayTime') || 0;
        const currentTime = new Date().getTime();
        const lastSessionTime = localStorage.getItem('lastSessionTime') || currentTime;
        
        // 如果是新会话，添加会话时间
        if (currentTime - lastSessionTime < 60 * 60 * 1000) { // 1小时内的会话
            return parseInt(totalPlayTime) + (currentTime - lastSessionTime);
        }
        
        return parseInt(totalPlayTime);
    }
    
    captureScreenshot() {
        // 捕获游戏截图（可选高级功能）
        // 实际实现需要使用canvas API或其他截图技术
        return null;
    }
    
    getSaveSlots() {
        return this.saveSlots;
    }
    
    getSaveSlot(slotId) {
        return this.saveSlots.find(slot => slot.slotId === slotId);
    }
    
    exportSave(slotId) {
        // 导出存档为可下载文件
        const saveSlot = this.getSaveSlot(slotId);
        if (!saveSlot) return null;
        
        // 创建JSON字符串
        const jsonData = JSON.stringify(saveSlot, null, 2);
        
        // 创建下载链接
        const blob = new Blob([jsonData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const downloadLink = document.createElement('a');
        downloadLink.href = url;
        downloadLink.download = `cercachain_save_${slotId}_${new Date().toISOString().slice(0, 10)}.json`;
        
        // 触发下载
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        
        URL.revokeObjectURL(url);
        
        return downloadLink.download;
    }
    
    importSave(file) {
        // 从文件导入存档
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (event) => {
                try {
                    const importedData = JSON.parse(event.target.result);
                    
                    // 验证导入的数据
                    if (!this.validateSaveData(importedData)) {
                        reject(new Error('存档数据格式无效'));
                        return;
                    }
                    
                    // 找到可用的存档槽位
                    const availableSlotId = this.findAvailableSlotId();
                    if (!availableSlotId) {
                        reject(new Error('没有可用的存档槽位'));
                        return;
                    }
                    
                    // 添加存档
                    importedData.slotId = availableSlotId;
                    importedData.importedAt = new Date().toISOString();
                    importedData.description = `导入的存档 - ${new Date().toLocaleString()}`;
                    
                    this.saveSlots.push(importedData);
                    this.saveSaveSlots();
                    
                    resolve(availableSlotId);
                } catch (error) {
                    reject(new Error('存档文件解析失败'));
                }
            };
            
            reader.onerror = () => {
                reject(new Error('存档文件读取失败'));
            };
            
            reader.readAsText(file);
        });
    }
    
    validateSaveData(saveData) {
        // 验证存档数据格式
        return (
            saveData &&
            typeof saveData.slotId === 'number' &&
            saveData.timestamp &&
            saveData.data &&
            saveData.data.enhancedSystem
        );
    }
    
    findAvailableSlotId() {
        // 查找可用的存档槽位
        for (let i = 1; i <= this.maxSaveSlots; i++) {
            if (!this.saveSlots.some(slot => slot.slotId === i)) {
                return i;
            }
        }
        return null;
    }
    
    saveSaveSlots() {
        localStorage.setItem('saveSlots', JSON.stringify(this.saveSlots));
    }
    
    triggerSaveEvent(eventType, data) {
        const saveEvent = new CustomEvent(eventType, {
            detail: data
        });
        document.dispatchEvent(saveEvent);
    }
    
    clearAllSaves() {
        // 清除所有存档（危险操作）
        if (confirm('确定要清除所有存档吗？此操作不可撤销！')) {
            this.saveSlots = [];
            this.saveSaveSlots();
            
            // 清除相关游戏数据
            if (window.enhancedSystem && window.enhancedSystem.progressSystem) {
                window.enhancedSystem.progressSystem.playerLevel = 1;
                window.enhancedSystem.progressSystem.playerExperience = 0;
                window.enhancedSystem.progressSystem.achievements = [];
                window.enhancedSystem.progressSystem.saveToStorage();
            }
            
            this.triggerSaveEvent('allSavesCleared', {});
            
            // 刷新页面
            setTimeout(() => {
                window.location.reload();
            }, 1000);
            
            return true;
        }
        
        return false;
    }
}

// 初始化增强系统
window.enhancedSystem = new EnhancedSystem();

// 设置定时更新
setInterval(() => {
    if (window.enhancedSystem) {
        window.enhancedSystem.update();
    }
}, 60000); // 每分钟更新一次