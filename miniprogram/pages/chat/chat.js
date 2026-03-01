const { TUTORS, DEFAULT_TUTOR_ID } = require('../../utils/tutors');
const { getStoredApiKey, buildSystemPrompt, chatRequest } = require('../../utils/ai');
const { getAllLessons, getLessonBySlug } = require('../../utils/content');
const { saveNote } = require('../../utils/notes');
const { createNoteReview } = require('../../utils/review');

Page({
  data: {
    tutors: TUTORS,
    selectedTutorId: DEFAULT_TUTOR_ID,
    selectedTutor: TUTORS[0],
    messages: [],
    inputText: '',
    isLoading: false,
    hasApiKey: false,
    lessonSlug: '',
    lessonTitle: '通用对话',
    moduleTitle: '',
    scrollToView: '',
  },

  onLoad(options) {
    const hasApiKey = !!getStoredApiKey();
    const slug = options.slug || '';
    const title = decodeURIComponent(options.title || '通用对话');
    const module = decodeURIComponent(options.module || '');

    this.setData({
      hasApiKey,
      lessonSlug: slug,
      lessonTitle: title,
      moduleTitle: module,
    });
  },

  onShow() {
    this.setData({ hasApiKey: !!getStoredApiKey() });
  },

  selectTutor(e) {
    const id = e.currentTarget.dataset.id;
    const tutor = TUTORS.find(t => t.id === id) || TUTORS[0];
    this.setData({
      selectedTutorId: id,
      selectedTutor: tutor,
      messages: [],
    });
  },

  onInputChange(e) {
    this.setData({ inputText: e.detail.value });
  },

  startChat() {
    this.sendMessage('你好，请开始');
  },

  sendMessage(text) {
    const content = text || this.data.inputText.trim();
    if (!content || this.data.isLoading) return;
    if (!this.data.hasApiKey) {
      wx.showToast({ title: '请先配置 API Key', icon: 'none' });
      return;
    }

    const userMsg = { id: 'u' + Date.now(), role: 'user', content };
    const assistantMsg = { id: 'a' + Date.now(), role: 'assistant', content: '', isLoading: true };
    const messages = [...this.data.messages, userMsg, assistantMsg];

    this.setData({
      messages,
      inputText: '',
      isLoading: true,
      scrollToView: 'msg-' + assistantMsg.id,
    });

    // 构建 API 消息（异步获取课程内容后再发请求）
    const { selectedTutorId, lessonTitle, moduleTitle, lessonSlug } = this.data;
    const that = this;

    const doRequest = (lessonContent) => {
      const systemPrompt = buildSystemPrompt(selectedTutorId, lessonTitle, moduleTitle, lessonContent);
      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...that.data.messages.filter(m => !m.isLoading).map(m => ({
          role: m.role,
          content: m.content,
        })),
        { role: 'user', content },
      ];

      chatRequest(apiMessages, {
        onToken(token) {
          const msgs = that.data.messages;
          const lastIdx = msgs.length - 1;
          const key = `messages[${lastIdx}].content`;
          that.setData({ [key]: msgs[lastIdx].content + token });
        },
        onDone() {
          const msgs = that.data.messages;
          const lastIdx = msgs.length - 1;
          that.setData({
            [`messages[${lastIdx}].isLoading`]: false,
            isLoading: false,
            scrollToView: 'msg-' + msgs[lastIdx].id,
          });
        },
        onError(error) {
          const msgs = that.data.messages;
          const lastIdx = msgs.length - 1;
          that.setData({
            [`messages[${lastIdx}].content`]: '❌ ' + error,
            [`messages[${lastIdx}].isLoading`]: false,
            isLoading: false,
          });
        },
      });
    };

    if (lessonSlug) {
      getLessonBySlug(lessonSlug, (lesson) => {
        doRequest(lesson && lesson.content ? lesson.content : '');
      });
    } else {
      doRequest('');
    }
  },

  onSend() {
    this.sendMessage();
  },

  clearChat() {
    this.setData({ messages: [] });
  },

  saveAsNote(e) {
    const idx = e.currentTarget.dataset.idx;
    const msg = this.data.messages[idx];
    if (!msg || msg.role !== 'assistant') return;
    const note = saveNote({
      content: msg.content,
      lessonSlug: this.data.lessonSlug,
      lessonTitle: this.data.lessonTitle,
      moduleKey: '',
      sourceType: 'ai-message',
      tags: [],
    });
    createNoteReview(note.id, msg.content.slice(0, 50), '');
    wx.showToast({ title: '已保存为笔记', icon: 'success' });
  },

  goToSettings() {
    wx.navigateTo({ url: '/pages/settings/settings' });
  },
});