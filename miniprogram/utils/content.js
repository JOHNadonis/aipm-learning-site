// 课程内容加载器
// 索引(6KB)打包在小程序内，课程详情按需从本地存储读取
// 首次使用需通过 convert-content.js 生成数据，然后部署到静态服务器
// 或直接将 data/lessons/*.json 放到你的 CDN/服务器上

const { MODULE_CONFIG } = require('./content-config');

// ===== 配置 =====
// 课程内容 JSON 文件的远程 base URL（部署后修改此地址）
// 例如: https://your-cdn.com/dc-lessons
const CONTENT_BASE_URL = '';

let _indexCache = null;

function loadIndex() {
  if (_indexCache) return _indexCache;
  try {
    _indexCache = require('../data/lessons-index.json');
  } catch (e) {
    _indexCache = [];
  }
  return _indexCache;
}

function getAllLessons() {
  return loadIndex();
}

// 异步获取课程详情（优先本地缓存，其次远程下载）
function getLessonBySlug(slug, callback) {
  const meta = loadIndex().find(l => l.slug === slug);
  if (!meta) { callback(null); return; }

  // 1. 尝试从本地存储读取
  const cacheKey = 'lesson_' + slug;
  try {
    const cached = wx.getStorageSync(cacheKey);
    if (cached && cached.content) {
      callback(cached);
      return;
    }
  } catch (e) {}

  // 2. 尝试从包内 require（开发阶段可用，发布时删除 data/lessons/）
  try {
    const local = require('../data/lessons/' + slug + '.json');
    if (local && local.content) {
      callback(local);
      return;
    }
  } catch (e) {}

  // 3. 从远程下载
  if (!CONTENT_BASE_URL) {
    callback(meta); // 无远程地址，返回无 content 的 meta
    return;
  }

  wx.request({
    url: `${CONTENT_BASE_URL}/${slug}.json`,
    success(res) {
      if (res.statusCode === 200 && res.data) {
        // 缓存到本地
        try { wx.setStorageSync(cacheKey, res.data); } catch (e) {}
        callback(res.data);
      } else {
        callback(meta);
      }
    },
    fail() { callback(meta); },
  });
}

// 同步版本（仅用于不需要 content 的场景）
function getLessonMetaBySlug(slug) {
  return loadIndex().find(l => l.slug === slug) || null;
}

function getLessonsByModule() {
  const lessons = loadIndex();
  const grouped = {};
  for (const lesson of lessons) {
    if (!grouped[lesson.module]) grouped[lesson.module] = [];
    grouped[lesson.module].push(lesson);
  }
  return grouped;
}

function getAdjacentLessons(slug) {
  const all = loadIndex();
  const idx = all.findIndex(l => l.slug === slug);
  return {
    prev: idx > 0 ? all[idx - 1] : null,
    next: idx < all.length - 1 ? all[idx + 1] : null,
  };
}

module.exports = {
  getAllLessons, getLessonBySlug, getLessonMetaBySlug,
  getLessonsByModule, getAdjacentLessons,
};
