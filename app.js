App({
  onLaunch() {
    // 初始化数据
    if (!wx.getStorageSync('diet_history')) {
      wx.setStorageSync('diet_history', []);
    }
  }
})