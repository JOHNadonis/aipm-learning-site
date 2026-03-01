// 艾宾浩斯复习系统 - 使用微信本地存储
const { formatDate, addDays, todayStr } = require('./date-utils');

const EBBINGHAUS_INTERVALS = [1, 2, 4, 7, 15, 30];
const REVIEW_KEY = 'dc_review_items';
const STUDIED_KEY = 'dc_studied_lessons';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getAllReviewItems() {
  try {
    return wx.getStorageSync(REVIEW_KEY) || [];
  } catch (e) {
    return [];
  }
}

function saveAllReviewItems(items) {
  wx.setStorageSync(REVIEW_KEY, items);
}

function getStudiedLessons() {
  try {
    return wx.getStorageSync(STUDIED_KEY) || {};
  } catch (e) {
    return {};
  }
}

function recordLessonStudy(lessonSlug, lessonTitle, moduleKey) {
  const studied = getStudiedLessons();
  if (studied[lessonSlug]) return;
  studied[lessonSlug] = Date.now();
  wx.setStorageSync(STUDIED_KEY, studied);

  const item = {
    id: generateId(),
    type: 'lesson',
    targetId: lessonSlug,
    title: lessonTitle,
    moduleKey: moduleKey,
    firstStudied: Date.now(),
    lastReviewed: Date.now(),
    currentIntervalIndex: 0,
    nextReviewDate: formatDate(addDays(new Date(), EBBINGHAUS_INTERVALS[0])),
    completed: false,
  };
  const items = getAllReviewItems();
  items.push(item);
  saveAllReviewItems(items);
}

function createNoteReview(noteId, noteTitle, moduleKey) {
  const item = {
    id: generateId(),
    type: 'note',
    targetId: noteId,
    title: noteTitle.length > 50 ? noteTitle.slice(0, 50) + '...' : noteTitle,
    moduleKey: moduleKey,
    firstStudied: Date.now(),
    lastReviewed: Date.now(),
    currentIntervalIndex: 0,
    nextReviewDate: formatDate(addDays(new Date(), EBBINGHAUS_INTERVALS[0])),
    completed: false,
  };
  const items = getAllReviewItems();
  items.push(item);
  saveAllReviewItems(items);
  return item;
}

function markReviewed(reviewItemId) {
  const items = getAllReviewItems();
  const index = items.findIndex(i => i.id === reviewItemId);
  if (index === -1) return null;
  const item = items[index];
  const nextIndex = item.currentIntervalIndex + 1;
  if (nextIndex >= EBBINGHAUS_INTERVALS.length) {
    item.completed = true;
    item.lastReviewed = Date.now();
  } else {
    item.currentIntervalIndex = nextIndex;
    item.lastReviewed = Date.now();
    item.nextReviewDate = formatDate(addDays(new Date(), EBBINGHAUS_INTERVALS[nextIndex]));
  }
  items[index] = item;
  saveAllReviewItems(items);
  return item;
}

function getDueReviewItems() {
  const today = todayStr();
  return getAllReviewItems().filter(item => !item.completed && item.nextReviewDate <= today);
}

function getDueCount() {
  return getDueReviewItems().length;
}

function deleteReviewByTarget(targetId) {
  const items = getAllReviewItems().filter(i => i.targetId !== targetId);
  saveAllReviewItems(items);
}

module.exports = {
  EBBINGHAUS_INTERVALS,
  getAllReviewItems, recordLessonStudy, createNoteReview,
  markReviewed, getDueReviewItems, getDueCount, deleteReviewByTarget,
};
