const { getLessonBySlug, getAdjacentLessons } = require('../../utils/content');
const { parseMarkdown } = require('../../utils/markdown');
const { recordLessonStudy } = require('../../utils/review');
const { saveNote } = require('../../utils/notes');
const { createNoteReview } = require('../../utils/review');

Page({
  data: {
    lesson: null,
    nodes: [],
    prevLesson: null,
    nextLesson: null,
    showNoteInput: false,
    noteText: '',
    loading: true,
  },

  onLoad(options) {
    const slug = decodeURIComponent(options.slug || '');
    this.loadLesson(slug);
  },

  loadLesson(slug) {
    this.setData({ loading: true });
    const { prev, next } = getAdjacentLessons(slug);

    getLessonBySlug(slug, (lesson) => {
      if (!lesson) {
        wx.showToast({ title: '课程未找到', icon: 'none' });
        wx.navigateBack();
        return;
      }

      const nodes = lesson.content ? parseMarkdown(lesson.content) : [];
      wx.setNavigationBarTitle({ title: lesson.moduleTitle });

      this.setData({
        lesson,
        nodes,
        prevLesson: prev,
        nextLesson: next,
        loading: false,
      });

      recordLessonStudy(slug, lesson.title, lesson.module);
    });
  },

  goToLesson(e) {
    const slug = e.currentTarget.dataset.slug;
    this.loadLesson(slug);
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  },

  goToChat() {
    const { lesson } = this.data;
    if (!lesson) return;
    wx.navigateTo({
      url: `/pages/chat/chat?slug=${lesson.slug}&title=${encodeURIComponent(lesson.title)}&module=${encodeURIComponent(lesson.moduleTitle)}`,
    });
  },

  toggleNoteInput() {
    this.setData({ showNoteInput: !this.data.showNoteInput, noteText: '' });
  },

  onNoteInput(e) {
    this.setData({ noteText: e.detail.value });
  },

  saveNoteAction() {
    const { noteText, lesson } = this.data;
    if (!noteText.trim() || !lesson) return;
    const note = saveNote({
      content: noteText.trim(),
      lessonSlug: lesson.slug,
      lessonTitle: lesson.title,
      moduleKey: lesson.module,
      sourceType: 'manual',
      tags: [],
    });
    createNoteReview(note.id, noteText.slice(0, 50), lesson.module);
    wx.showToast({ title: '笔记已保存', icon: 'success' });
    this.setData({ showNoteInput: false, noteText: '' });
  },
});
