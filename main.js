
const state = {
    view: 'console',
    history: JSON.parse(localStorage.getItem('diet_history') || '[]'),
    pendingRecord: JSON.parse(localStorage.getItem('pending_record') || 'null'),
    redList: [],
    greenList: []
};

// DOM Elements
const viewConsole = document.getElementById('view-console');
const viewInsights = document.getElementById('view-insights');
const navConsole = document.getElementById('nav-console');
const navInsights = document.getElementById('nav-insights');

const foodInput = document.getElementById('food-input');
const btnSaveFood = document.getElementById('btn-save-food');
const inputPanel = document.querySelector('.input-panel');
const pendingPanel = document.getElementById('pending-feedback-panel');
const lastFoodName = document.getElementById('last-food-name');
const alertBanner = document.getElementById('alert-banner');
const quickTagsContainer = document.getElementById('quick-tags-container');

const redListContainer = document.getElementById('red-list-container');
const greenListContainer = document.getElementById('green-list-container');
const historyTimeline = document.getElementById('history-timeline');

function init() {
    setupNavigation();
    setupInputActions();
    setupFeedbackActions();
    
    analyzeHistory(); // Generate red/green lists
    updateUIState();
    renderQuickTags();
    renderInsights();
}

function setupNavigation() {
    navConsole.onclick = () => switchView('console');
    navInsights.onclick = () => switchView('insights');
}

function switchView(viewName) {
    state.view = viewName;
    
    navConsole.classList.toggle('active', viewName === 'console');
    navInsights.classList.toggle('active', viewName === 'insights');
    
    viewConsole.classList.toggle('active', viewName === 'console');
    viewConsole.classList.toggle('hidden', viewName !== 'console');
    
    viewInsights.classList.toggle('active', viewName === 'insights');
    viewInsights.classList.toggle('hidden', viewName !== 'insights');
    
    if (viewName === 'insights') {
        renderInsights();
    }
}

function setupInputActions() {
    btnSaveFood.onclick = () => {
        const food = foodInput.value.trim();
        if (!food) return;
        saveFoodRecord(food);
    };

    // Live pre-warning
    foodInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        checkWarning(val);
    });
}

function setupFeedbackActions() {
    const btns = document.querySelectorAll('.opt-btn');
    btns.forEach(btn => {
        btn.onclick = (e) => {
            const status = e.target.dataset.status;
            saveFeedback(status);
        };
    });
}

function saveFoodRecord(foodName) {
    const record = {
        id: Date.now(),
        food: foodName,
        time: new Date().toLocaleString('zh-CN'),
        status: null // pending
    };
    state.pendingRecord = record;
    localStorage.setItem('pending_record', JSON.stringify(record));
    
    foodInput.value = '';
    alertBanner.classList.add('hidden');
    showToast('记录成功，系统已开始静默倒计时，餐后请记得打卡感受！');
    updateUIState();
}

function saveFeedback(statusValue) {
    if (!state.pendingRecord) return;
    
    state.pendingRecord.status = statusValue;
    state.history.push(state.pendingRecord);
    
    localStorage.setItem('diet_history', JSON.stringify(state.history));
    localStorage.removeItem('pending_record');
    state.pendingRecord = null;
    
    showToast('打卡成功！精力账本已更新。');
    
    analyzeHistory();
    updateUIState();
    renderQuickTags();
}

function updateUIState() {
    if (state.pendingRecord) {
        inputPanel.classList.add('hidden');
        pendingPanel.classList.remove('hidden');
        lastFoodName.textContent = state.pendingRecord.food;
    } else {
        inputPanel.classList.remove('hidden');
        pendingPanel.classList.add('hidden');
    }
}

function analyzeHistory() {
    const stats = {};
    state.history.forEach(record => {
        if (!record.food || !record.status) return;
        if (!stats[record.food]) {
            stats[record.food] = { energetic: 0, normal: 0, sleepy: 0, sick: 0, total: 0 };
        }
        stats[record.food][record.status]++;
        stats[record.food].total++;
    });

    state.redList = [];
    state.greenList = [];

    for (const food in stats) {
        const s = stats[food];
        // Rules for classification
        const badRatio = (s.sleepy + s.sick) / s.total;
        const goodRatio = s.energetic / s.total;

        if (badRatio >= 0.5 && s.total >= 1) {
            state.redList.push(food);
        } else if (goodRatio >= 0.5 && s.total >= 1) {
            state.greenList.push(food);
        }
    }
}

function checkWarning(foodText) {
    if (!foodText) {
        alertBanner.classList.add('hidden');
        return;
    }
    
    // Check if foodText contains any red list item
    const warningItems = state.redList.filter(redItem => foodText.includes(redItem));
    
    if (warningItems.length > 0) {
        alertBanner.innerHTML = `⚠️ <strong>警告</strong>：历史记录显示【${warningItems.join('、')}】曾多次导致您犯困或肠胃不适，强烈建议避开！`;
        alertBanner.classList.remove('hidden');
        alertBanner.classList.add('danger');
    } else {
        alertBanner.classList.add('hidden');
    }
}

function renderQuickTags() {
    // Show top 5 foods by frequency
    const freq = {};
    state.history.forEach(r => {
        if (r.food) freq[r.food] = (freq[r.food] || 0) + 1;
    });
    const sorted = Object.entries(freq).sort((a,b) => b[1] - a[1]).slice(0, 5);
    
    if (sorted.length === 0) {
        quickTagsContainer.innerHTML = '<span class="empty-text">记录饮食后出现快速选择</span>';
        return;
    }
    
    quickTagsContainer.innerHTML = '';
    sorted.forEach(([food]) => {
        const btn = document.createElement('button');
        btn.className = 'quick-tag';
        btn.textContent = food;
        btn.onclick = () => {
            foodInput.value = food;
            checkWarning(food);
        };
        quickTagsContainer.appendChild(btn);
    });
}

function renderInsights() {
    // Render Red List
    redListContainer.innerHTML = state.redList.length ? 
        state.redList.map(f => `<span class="food-chip danger">${f}</span>`).join('') :
        '<span class="empty-text">暂无数据，你的饮食很健康！</span>';
        
    // Render Green List
    greenListContainer.innerHTML = state.greenList.length ? 
        state.greenList.map(f => `<span class="food-chip success">${f}</span>`).join('') :
        '<span class="empty-text">多记录才能发现专属超级燃料哦</span>';
        
    // Render Timeline
    if (state.history.length === 0) {
        historyTimeline.innerHTML = '<p class="empty-text">暂无饮食记录</p>';
        return;
    }
    
    historyTimeline.innerHTML = [...state.history].reverse().map(record => {
        let statusEmoji = '😐';
        let statusClass = '';
        let statusText = '平稳';
        if (record.status === 'energetic') { statusEmoji = '🚀'; statusClass = 'status-energetic'; statusText = '极度专注'; }
        if (record.status === 'sleepy') { statusEmoji = '🥱'; statusClass = 'status-sleepy'; statusText = '犯困 / 脑雾'; }
        if (record.status === 'sick') { statusEmoji = '🤢'; statusClass = 'status-sleepy'; statusText = '肠胃不适'; }
        if (record.status === 'normal') { statusText = '状态平稳'; }
        
        return `
            <div class="timeline-item">
                <div class="tl-time">${record.time}</div>
                <div class="tl-food">${record.food}</div>
                <div class="tl-status ${statusClass}">状态：${statusEmoji} ${statusText}</div>
            </div>
        `;
    }).join('');
}

function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Camera Mock Feature
document.getElementById('camera-btn').onclick = () => {
    showToast('📸 开启相机... (即将接入 AI 图片识别模块)');
};

// Start
init();
