App({
  onLaunch() {
    wx.cloud.init({ env: "cloud1-d1gfywo3rafd50991", traceUser: true });
    // 初始化数据
    if (!wx.getStorageSync('diet_history')) {
      wx.setStorageSync('diet_history', []);
    }
  }
})