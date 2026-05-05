Page({
  data: {
    currentTab: 'console',
    foodInput: '',
    history: [],
    pendingRecord: null,
    quickTags: [],
    redList: [],
    greenList: [],
    showAlert: false,
    warningFood: ''
  },

  onShow() {
    this.refreshData();
  },

  refreshData() {
    const history = wx.getStorageSync('diet_history') || [];
    const pending = wx.getStorageSync('pending_record') || null;
    this.setData({ history, pendingRecord: pending });
    this.analyzeHistory(history);
    this.renderQuickTags(history);
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab });
  },

  onFoodInput(e) {
    const val = e.detail.value;
    this.setData({ foodInput: val });
    this.checkWarning(val);
  },

  onTagTap(e) {
    const val = e.currentTarget.dataset.val;
    this.setData({ foodInput: val });
    this.checkWarning(val);
  },

  checkWarning(val) {
    if (!val) { this.setData({ showAlert: false }); return; }
    const match = this.data.redList.find(r => val.includes(r));
    if (match) {
      this.setData({ showAlert: true, warningFood: match });
    } else {
      this.setData({ showAlert: false });
    }
  },

  saveFoodRecord() {
    if (!this.data.foodInput) return;
    const record = {
      id: Date.now(),
      food: this.data.foodInput,
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      status: null
    };
    wx.setStorageSync('pending_record', record);
    this.setData({ foodInput: '', showAlert: false });
    wx.showToast({ title: '记录成功', icon: 'success' });
    this.refreshData();
  },

  saveFeedback(e) {
    const status = e.currentTarget.dataset.status;
    const pending = this.data.pendingRecord;
    pending.status = status;
    
    // 处理显示用的 Emoji 和样式
    const statusMap = {
      energetic: { emoji: '🚀', text: '极度专注', cls: 'status-energetic' },
      normal: { emoji: '😐', text: '状态平稳', cls: '' },
      sleepy: { emoji: '🥱', text: '犯困/脑雾', cls: 'status-sleepy' },
      sick: { emoji: '🤢', text: '肠胃不适', cls: 'status-sleepy' }
    };
    const info = statusMap[status];
    pending.statusEmoji = info.emoji;
    pending.statusText = info.text;
    pending.statusClass = info.cls;

    const history = wx.getStorageSync('diet_history') || [];
    history.push(pending);
    wx.setStorageSync('diet_history', history);
    wx.removeStorageSync('pending_record');
    
    wx.showToast({ title: '反馈已记录', icon: 'success' });
    this.refreshData();
  },

  analyzeHistory(history) {
    const stats = {};
    history.forEach(r => {
      if (!stats[r.food]) stats[r.food] = { bad: 0, good: 0, total: 0 };
      if (r.status === 'sleepy' || r.status === 'sick') stats[r.food].bad++;
      if (r.status === 'energetic') stats[r.food].good++;
      stats[r.food].total++;
    });

    const redList = [], greenList = [];
    for (const f in stats) {
      if (stats[f].bad / stats[f].total >= 0.5) redList.push(f);
      else if (stats[f].good / stats[f].total >= 0.5) greenList.push(f);
    }
    this.setData({ redList, greenList });
  },

  renderQuickTags(history) {
    const freq = {};
    history.forEach(r => freq[r.food] = (freq[r.food] || 0) + 1);
    const sorted = Object.entries(freq).sort((a,b) => b[1] - a[1]).slice(0, 5).map(e => e[0]);
    this.setData({ quickTags: sorted });
  },

  onCameraTap() {
    wx.showModal({ title: 'AI 识别', content: '即将接入 Gemini 识图接口...', showCancel: false });
  }
})