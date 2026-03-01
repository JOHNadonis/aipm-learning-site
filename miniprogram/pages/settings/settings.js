const { getStoredApiKey, getStoredModel, setStoredApiKey, setStoredModel } = require('../../utils/ai');

const MODEL_OPTIONS = [
  { value: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
  { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
  { value: 'gpt-4o', label: 'GPT-4o' },
  { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
  { value: 'deepseek-chat', label: 'DeepSeek Chat' },
];

Page({
  data: {
    apiKey: '',
    maskedKey: '',
    modelOptions: MODEL_OPTIONS,
    modelIndex: 0,
    saved: false,
  },

  onLoad() {
    const apiKey = getStoredApiKey();
    const model = getStoredModel();
    const modelIndex = MODEL_OPTIONS.findIndex(m => m.value === model);

    this.setData({
      apiKey,
      maskedKey: apiKey ? apiKey.slice(0, 8) + '****' + apiKey.slice(-4) : '',
      modelIndex: modelIndex >= 0 ? modelIndex : 0,
    });
  },

  onApiKeyInput(e) {
    this.setData({ apiKey: e.detail.value, saved: false });
  },

  onModelChange(e) {
    this.setData({ modelIndex: e.detail.value, saved: false });
  },

  saveSettings() {
    const { apiKey, modelIndex, modelOptions } = this.data;
    if (!apiKey.trim()) {
      wx.showToast({ title: '请输入 API Key', icon: 'none' });
      return;
    }
    setStoredApiKey(apiKey.trim());
    setStoredModel(modelOptions[modelIndex].value);
    this.setData({
      saved: true,
      maskedKey: apiKey.slice(0, 8) + '****' + apiKey.slice(-4),
    });
    wx.showToast({ title: '设置已保存', icon: 'success' });
  },

  clearSettings() {
    wx.showModal({
      title: '确认清除',
      content: '将清除 API Key 和模型设置',
      success: (res) => {
        if (res.confirm) {
          setStoredApiKey('');
          setStoredModel('claude-sonnet-4-5');
          this.setData({ apiKey: '', maskedKey: '', modelIndex: 0, saved: false });
          wx.showToast({ title: '已清除', icon: 'success' });
        }
      },
    });
  },
});
