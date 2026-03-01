const { getAllNotes, deleteNote, searchNotes } = require('../../utils/notes');
const { deleteReviewByTarget } = require('../../utils/review');

Page({
  data: {
    notes: [],
    searchQuery: '',
    editingId: null,
  },

  onShow() {
    this.loadNotes();
  },

  loadNotes() {
    const { searchQuery } = this.data;
    const notes = searchQuery ? searchNotes(searchQuery) : getAllNotes();
    const formatted = notes.map(n => ({
      ...n,
      preview: n.content.length > 80 ? n.content.slice(0, 80) + '...' : n.content,
      date: new Date(n.createdAt).toLocaleDateString('zh-CN'),
      sourceLabel: { 'ai-message': 'AI回复', 'ai-conversation': 'AI对话', 'text-selection': '划线', 'manual': '手动' }[n.sourceType] || '笔记',
    }));
    this.setData({ notes: formatted });
  },

  onSearchInput(e) {
    this.setData({ searchQuery: e.detail.value });
    this.loadNotes();
  },

  clearSearch() {
    this.setData({ searchQuery: '' });
    this.loadNotes();
  },

  deleteNoteAction(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复',
      success: (res) => {
        if (res.confirm) {
          deleteNote(id);
          deleteReviewByTarget(id);
          this.loadNotes();
          wx.showToast({ title: '已删除', icon: 'success' });
        }
      },
    });
  },

  copyNote(e) {
    const content = e.currentTarget.dataset.content;
    wx.setClipboardData({
      data: content,
      success: () => wx.showToast({ title: '已复制', icon: 'success' }),
    });
  },

  goToLesson(e) {
    const slug = e.currentTarget.dataset.slug;
    if (slug) {
      wx.navigateTo({ url: `/pages/lesson/lesson?slug=${slug}` });
    }
  },
});
