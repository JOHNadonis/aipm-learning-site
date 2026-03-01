#!/usr/bin/env node
// 将 content/ 目录下的 Markdown 课程文件转换为 miniprogram/data/lessons.json
// 用法: node scripts/convert-content.js

const fs = require('fs');
const path = require('path');

const MODULE_CONFIG = {
  M1: { title: '规范体系', color: 'blue' },
  M2: { title: '电气系统', color: 'orange' },
  M3: { title: '制冷系统', color: 'cyan' },
  M4: { title: '弱电深化', color: 'purple' },
  M5: { title: '机房规划', color: 'green' },
  M6: { title: '查漏补缺', color: 'yellow' },
  M7: { title: '面试冲刺', color: 'red' },
};

const contentDir = path.join(__dirname, '..', '..', 'content');
const outputDir = path.join(__dirname, '..', 'data');

function extractTitle(content, filename) {
  const h1Match = content.match(/^#\s+(.+)$/m);
  if (h1Match) return h1Match[1].trim();
  return filename.replace(/^M\d+-\d+-/, '').replace(/\.md$/, '').replace(/-/g, ' ');
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { data: {}, content: raw };
  const frontmatter = {};
  match[1].split('\n').forEach(line => {
    const [key, ...rest] = line.split(':');
    if (key && rest.length) frontmatter[key.trim()] = rest.join(':').trim();
  });
  return { data: frontmatter, content: match[2] };
}

// 确保输出目录存在
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const files = fs.readdirSync(contentDir)
  .filter(f => f.endsWith('.md') && !f.startsWith('._'))
  .sort();

const lessons = files.map((filename, index) => {
  const slug = filename.replace(/\.md$/, '');
  const moduleKey = slug.match(/^(M\d+)/)?.[1] || 'M1';
  const moduleConf = MODULE_CONFIG[moduleKey] || MODULE_CONFIG.M1;
  const raw = fs.readFileSync(path.join(contentDir, filename), 'utf-8');
  const { data, content } = parseFrontmatter(raw);
  const title = data.title || extractTitle(content, filename);

  return {
    slug,
    title,
    module: moduleKey,
    moduleTitle: moduleConf.title,
    moduleColor: moduleConf.color,
    order: index,
    filename,
    content,
  };
});

// 生成索引文件（不含 content，体积小）
const index = lessons.map(({ content, ...meta }) => meta);
fs.writeFileSync(
  path.join(outputDir, 'lessons-index.json'),
  JSON.stringify(index)
);

// 每节课单独一个文件（含 content，按需加载）
const lessonsDir = path.join(outputDir, 'lessons');
if (!fs.existsSync(lessonsDir)) {
  fs.mkdirSync(lessonsDir, { recursive: true });
}
for (const lesson of lessons) {
  fs.writeFileSync(
    path.join(lessonsDir, `${lesson.slug}.json`),
    JSON.stringify(lesson)
  );
}

const indexSize = fs.statSync(path.join(outputDir, 'lessons-index.json')).size;
console.log(`Converted ${lessons.length} lessons`);
console.log(`Index: ${(indexSize / 1024).toFixed(1)} KB`);
console.log(`Lesson files: ${lessonsDir}`);
