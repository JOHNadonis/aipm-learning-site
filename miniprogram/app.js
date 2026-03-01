App({
  globalData: {
    apiKey: '',
    model: 'claude-sonnet-4-5',
    apiBaseUrl: 'https://api-slb.packyapi.com/v1'
  },
  onLaunch() {
    // 从本地存储加载设置
    const apiKey = wx.getStorageSync('packy_api_key') || '';
    const model = wx.getStorageSync('packy_model') || 'claude-sonnet-4-5';
    this.globalData.apiKey = apiKey;
    this.globalData.model = model;
  }
});
