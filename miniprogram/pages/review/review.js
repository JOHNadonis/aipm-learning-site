const { getAllReviewItems, getDueReviewItems, markReviewed, EBBINGHAUS_INTERVALS } = require('../../utils/review');
const { MODULE_CONFIG, MODULE_ICONS } = require('../../utils/content-config');

Page({
  data: {
    dueItems: [],
    upcomingItems: [],
    completedItems: [],
    dueCount: 0,
    tab: 'due', // due | upcoming | completed
  },

  onShow() {
    this.loadItems();
  },

  loadItems() {
    const all = getAllReviewItems();
    const due = getDueReviewItems();
    const dueIds = new Set(due.map(i => i.id));
    const upcoming = all.filter(i => !i.completed && !dueIds.has(i.id));
    const completed = all.filter(i => i.completed);

    const format = (items) => items.map(item => ({
      ...item,
      icon: item.type === 'lesson' ? '📖' : '📝',
      typeLabel: item.type === 'lesson' ? '课程' : '笔记',
      moduleIcon: MODULE_ICONS[item.moduleKey] || '📋',
      moduleTitle: (MODULE_CONFIG[item.moduleKey] || {}).title || '',
      intervalLabel: EBBINGHAUS_INTERVALS[item.currentIntervalIndex]
        ? `第${item.currentIntervalIndex + 1}轮 (${EBBINGHAUS_INTERVALS[item.currentIntervalIndex]}天)`
        : '已完成',
      shortTitle: item.title.length > 30 ? item.title.slice(0, 30) + '...' : item.title,
    }));

    this.setData({
      dueItems: format(due),
      upcomingItems: format(upcoming),
      completedItems: format(completed),
      dueCount: due.length,
    });
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },

  markDone(e) {
    const id = e.currentTarget.dataset.id;
    markReviewed(id);
    wx.showToast({ title: '已完成复习', icon: 'success' });
    this.loadItems();
  },

  goToLesson(e) {
    const targetId = e.currentTarget.dataset.target;
    const type = e.currentTarget.dataset.type;
    if (type === 'lesson') {
      wx.navigateTo({ url: `/pages/lesson/lesson?slug=${targetId}` });
    }
  },
});
