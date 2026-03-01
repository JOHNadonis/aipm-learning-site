const { MODULE_CONFIG, MODULE_ICONS } = require('../../utils/content-config');
const { getAllLessons, getLessonsByModule } = require('../../utils/content');
const { getDueCount } = require('../../utils/review');

Page({
  data: {
    modules: [],
    totalLessons: 0,
    moduleCount: 0,
    dueCount: 0,
  },

  onLoad() {
    const allLessons = getAllLessons();
    const byModule = getLessonsByModule();
    const modules = Object.entries(MODULE_CONFIG).map(([key, conf]) => {
      const lessons = (byModule[key] || []).map(l => ({
        ...l,
        shortTitle: l.title.replace(/^#\s*/, '').replace(/^模块\d+\s*·?\s*Day\s*\d+[：:]\s*/, ''),
      }));
      return {
        key,
        ...conf,
        icon: MODULE_ICONS[key],
        lessons: lessons.slice(0, 3),
        totalLessons: lessons.length,
        moreCount: Math.max(0, lessons.length - 3),
        firstSlug: lessons[0] ? lessons[0].slug : '',
      };
    });

    this.setData({
      modules,
      totalLessons: allLessons.length,
      moduleCount: Object.keys(MODULE_CONFIG).length,
      dueCount: getDueCount(),
    });
  },

  onShow() {
    this.setData({ dueCount: getDueCount() });
  },

  goToLesson(e) {
    const slug = e.currentTarget.dataset.slug;
    wx.navigateTo({ url: `/pages/lesson/lesson?slug=${slug}` });
  },

  goToReview() {
    wx.switchTab({ url: '/pages/review/review' });
  },

  goToSettings() {
    wx.navigateTo({ url: '/pages/settings/settings' });
  },
});
