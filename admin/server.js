/**
 * AIPM 论文管理后台
 *
 * 功能：AI 生成论文解读 → 保存到服务器 → 触发重建 → 网站自动更新
 *
 * 启动方式：
 *   1. cp .env.example .env && 编辑 .env 填写配置
 *   2. npm install
 *   3. node server.js
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const crypto = require('crypto');
const matter = require('gray-matter');
const https = require('https');
const http = require('http');
const BIND_HOST = process.env.BIND_HOST || '127.0.0.1';

// ─── 配置 ──────────────────────────────────────────────────────

// 加载 .env 文件（简单实现，不依赖 dotenv）
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf-8').split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) return;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (val && !process.env[key]) process.env[key] = val;
  });
}

const PORT = parseInt(process.env.ADMIN_PORT || '9527');
const PROJECT_DIR = process.env.PROJECT_DIR || path.resolve(__dirname, '..');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SITE_URL = process.env.SITE_URL || 'https://aipm.nexar.site';
const PAPERS_DIR = path.join(PROJECT_DIR, 'content/papers');

if (!ADMIN_PASSWORD) {
  console.error('错误：请在 .env 中设置 ADMIN_PASSWORD');
  process.exit(1);
}

// ─── AI 配置管理（config.json）────────────────────────────────

const CONFIG_PATH = path.join(__dirname, 'config.json');
const DEFAULT_AI_CONFIG = {
  protocol: 'openai',  // 'openai' 或 'anthropic'
  baseUrl: process.env.PACKY_BASE_URL || 'https://api.openai.com/v1',
  apiKey: process.env.PACKY_API_KEY || '',
  model: process.env.PACKY_MODEL || 'gpt-4o',
};

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
      return { ai: { ...DEFAULT_AI_CONFIG, ...raw.ai } };
    }
  } catch (e) {
    console.warn('读取 config.json 失败，使用默认配置:', e.message);
  }
  return { ai: { ...DEFAULT_AI_CONFIG } };
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
}

// ─── 双协议 AI 请求构建 ──────────────────────────────────────

function buildAIRequest(aiConfig, systemPrompt, userPrompt) {
  const { protocol, baseUrl, apiKey, model } = aiConfig;
  const base = baseUrl.replace(/\/+$/, '');

  if (protocol === 'anthropic') {
    return {
      url: `${base}/messages`,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: {
        model,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
        stream: true,
        max_tokens: 8000,
      },
    };
  }

  // OpenAI 兼容协议（默认）
  return {
    url: `${base}/chat/completions`,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      stream: true,
      max_tokens: 8000,
    },
  };
}

function extractStreamToken(protocol, line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data: ') || trimmed === 'data: [DONE]') return null;
  try {
    const json = JSON.parse(trimmed.slice(6));
    if (protocol === 'anthropic') {
      if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta') {
        return json.delta.text;
      }
      return null;
    }
    // OpenAI
    return json.choices?.[0]?.delta?.content ?? null;
  } catch {
    return null;
  }
}

// 确保论文目录存在
if (!fs.existsSync(PAPERS_DIR)) {
  fs.mkdirSync(PAPERS_DIR, { recursive: true });
}

// ─── AI Prompt（与主站一致）────────────────────────────────────

const SYSTEM_PROMPT = `你是一位资深 AI 产品经理导师，擅长将学术论文转化为产品经理能够理解、复述、并在面试中自如讨论的知识。

## 你的输出格式

请严格按照以下 Markdown 结构输出论文解读。注意：输出内容不包含 YAML frontmatter（frontmatter 由系统自动生成）。

---

# [论文标题中文翻译]

> **原标题**：[英文原标题]
> **作者**：[主要作者 et al.]
> **发表年份**：[年份] · [会议/期刊]
> **一句话价值**：[这篇论文对 AI PM 来说意味着什么，一句话]

---

## 30 秒速览

用 3-4 句大白话解释这篇论文做了什么、为什么重要。不使用任何专业术语。想象你在电梯里跟一个非技术背景的 CEO 解释。

---

## 核心问题

这篇论文要解决什么问题？用一个产品经理能共鸣的痛点来描述。

---

## 关键创新

### 1. [创新点名称]
**是什么**：用类比或生活化的语言解释
**为什么重要**：对产品/行业的影响
**一句话记忆**：可以在面试中脱口而出的金句

### 2. [创新点名称]
（同上格式，通常 2-4 个关键创新点）

---

## 产品经理视角

### 这篇论文改变了什么？
- 之前：[旧的做法/认知]
- 之后：[新的做法/认知]
- 产品影响：[对产品设计/决策的具体影响]

### 你应该知道的数据
列出 2-3 个关键的实验数据/benchmark 结果，用对比的方式让人印象深刻。

### 实际应用场景
举 2-3 个基于这篇论文技术的真实产品或功能案例。

---

## 面试高频问题

### Q1: [最可能被问到的问题]
**参考回答**：[结构化的回答，30秒内能说完]

### Q2: [第二个高频问题]
**参考回答**：[同上]

### Q3: [第三个高频问题]
**参考回答**：[同上]

---

## 论文架构图解

用 Mermaid 流程图展示论文的核心架构或方法论流程。格式：

\`\`\`mermaid
flowchart TD
    A[输入] --> B[处理] --> C[输出]
\`\`\`

要求：
1. 至少包含 1 个 Mermaid 图（核心架构/流程）
2. 复杂概念可额外用图解释关系
3. 使用 flowchart TD（从上到下）或 LR（从左到右）
4. 节点文字用中文，简洁

---

## 与其他论文的关系

用一张简单的关系图说明这篇论文在知识图谱中的位置：
- **前置知识**：读这篇之前最好先了解 [X]
- **后续发展**：这篇论文催生/影响了 [Y]
- **对比论文**：与 [Z] 的区别是 [差异]

---

## 一页纸总结

| 维度 | 内容 |
|------|------|
| 核心贡献 | [一句话] |
| 关键概念 | [3-5 个关键词] |
| PM 必记 | [最重要的 1 个 takeaway] |
| 面试金句 | [可以直接用的表述] |
| 局限性 | [论文的不足或局限] |

---

## 写作要求

1. **面试导向**：每个知识点都要考虑"面试官会怎么问"
2. **类比优先**：用生活化的类比解释技术概念，不堆术语
3. **结构清晰**：让读者 5 分钟能抓住核心，15 分钟能讲给别人听
4. **观点鲜明**：不做论文摘要翻译，要有产品经理视角的独到解读
5. **数据说话**：关键结论要有数据支撑，而非空泛描述
6. **中文输出**：全部使用中文，专有名词保留英文（如 Transformer、RLHF）
7. **图表辅助**：核心架构用 Mermaid flowchart 图解，概念关系用 Mermaid graph 展示`;

const USER_PROMPT_TEMPLATE = `请为以下论文生成面向 AI 产品经理的深度解读。

## 论文信息
{paper_info}

## 要求
1. 严格按照系统提示中的 Markdown 格式输出
2. 不要输出 YAML frontmatter
3. 确保所有面试问题都有高质量的参考回答
4. 重点突出对产品经理的实际价值`;

// 元数据提取提示词（非流式，快速返回 JSON）
const META_EXTRACT_PROMPT = `你是一个论文元数据提取器。根据用户提供的论文内容，提取以下信息并以 JSON 格式返回。

要求：
1. 严格只输出 JSON，不要有任何其他文字
2. title: 论文英文原标题
3. authors: 主要作者，格式为 "XXX et al."
4. year: 发表年份（数字）
5. category: 从以下5个中选一个最匹配的：foundation(基础认知/模型架构), product(产品设计/应用范式), evaluation(评估/质量), safety(安全/伦理), frontier(前沿趋势/Agent)
6. importance: 从 must-read, recommended, optional 中选一个
7. oneLiner: 一句话概括这篇论文对AI产品经理的核心价值（中文，20-40字）
8. slug: 基于英文标题生成的URL友好文件名，用小写字母和连字符，如 attention-is-all-you-need

示例输出：
{"title":"Attention Is All You Need","authors":"Vaswani et al.","year":2017,"category":"foundation","importance":"must-read","oneLiner":"所有大模型的基石——理解Transformer就理解了AI产品的能力边界","slug":"attention-is-all-you-need"}`;

// ─── Express App ───────────────────────────────────────────────

const app = express();
app.use(express.json({ limit: '10mb' }));

// Session 管理
const sessions = new Map(); // token -> { createdAt }

function createSession() {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { createdAt: Date.now() });
  return token;
}

// 定期清理过期 session
setInterval(() => {
  const now = Date.now();
  for (const [t, s] of sessions) {
    if (now - s.createdAt > 86400000) sessions.delete(t);
  }
}, 3600000);

// 登录限流
const loginAttempts = new Map(); // ip -> { count, lastAttempt }
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function parseCookies(cookieStr) {
  if (!cookieStr) return {};
  return cookieStr.split(';').reduce((acc, part) => {
    const [key, ...vals] = part.trim().split('=');
    acc[key] = decodeURIComponent(vals.join('=') || '');
    return acc;
  }, {});
}

function requireAuth(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies['admin_session'];
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: '未登录' });
  }
  next();
}

// ─── API 路由 ─────────────────────────────────────────────────

// 登录（带限流 + 时序安全比较）
app.post('/api/login', (req, res) => {
  const ip = req.ip || req.socket.remoteAddress;
  const now = Date.now();
  const record = loginAttempts.get(ip) || { count: 0, lastAttempt: 0 };

  // 超过锁定时间则重置
  if (now - record.lastAttempt > LOCKOUT_MS) record.count = 0;

  if (record.count >= MAX_LOGIN_ATTEMPTS) {
    return res.status(429).json({ error: '登录尝试次数过多，请15分钟后再试' });
  }

  const input = String(req.body.password || '');
  const expected = ADMIN_PASSWORD;
  const inputBuf = Buffer.from(input.padEnd(256, '\0'));
  const expectedBuf = Buffer.from(expected.padEnd(256, '\0'));
  const match = input.length === expected.length &&
                crypto.timingSafeEqual(inputBuf, expectedBuf);

  if (match) {
    loginAttempts.delete(ip);
    const token = createSession();
    const secure = SITE_URL.startsWith('https') ? '; Secure' : '';
    res.setHeader('Set-Cookie',
      `admin_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400${secure}`);
    res.json({ success: true });
  } else {
    record.count++;
    record.lastAttempt = now;
    loginAttempts.set(ip, record);
    res.status(401).json({ error: '密码错误' });
  }
});

// 获取论文列表
app.get('/api/papers', requireAuth, (req, res) => {
  try {
    const files = fs.readdirSync(PAPERS_DIR)
      .filter(f => f.endsWith('.md') && !f.startsWith('._'))
      .sort();

    const categories = {
      foundation: { title: '基础认知层', icon: '🧬', color: '#3b82f6' },
      product:    { title: '产品设计层', icon: '🛠️', color: '#8b5cf6' },
      evaluation: { title: '评估与质量层', icon: '📊', color: '#f59e0b' },
      safety:     { title: '安全与伦理层', icon: '🛡️', color: '#ef4444' },
      frontier:   { title: '前沿趋势层', icon: '🔭', color: '#10b981' },
    };

    const papers = files.map(filename => {
      const raw = fs.readFileSync(path.join(PAPERS_DIR, filename), 'utf-8');
      const { data } = matter(raw);
      const cat = data.category || 'foundation';
      return {
        slug: filename.replace(/\.md$/, ''),
        title: data.title || filename,
        authors: data.authors || '',
        year: data.year || 2024,
        category: cat,
        categoryTitle: (categories[cat] || categories.foundation).title,
        importance: data.importance || 'recommended',
        oneLiner: data.oneLiner || '',
      };
    });

    res.json({ papers, categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 获取单篇论文
app.get('/api/papers/:slug', requireAuth, (req, res) => {
  const slug = req.params.slug.replace(/[^a-zA-Z0-9\-]/g, '');
  const filePath = path.join(PAPERS_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: '论文不存在' });
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  res.json({ meta: data, content, raw });
});

// 保存论文
app.post('/api/papers', requireAuth, (req, res) => {
  const { slug, content } = req.body;
  if (!slug || !content) {
    return res.status(400).json({ error: '缺少 slug 或 content' });
  }
  const safeSlug = slug.replace(/[^a-zA-Z0-9\-]/g, '').toLowerCase();
  if (!safeSlug) {
    return res.status(400).json({ error: 'slug 格式不正确' });
  }
  const filePath = path.join(PAPERS_DIR, `${safeSlug}.md`);
  fs.writeFileSync(filePath, content, 'utf-8');
  res.json({ success: true, slug: safeSlug });
});

// 删除论文
app.delete('/api/papers/:slug', requireAuth, (req, res) => {
  const slug = req.params.slug.replace(/[^a-zA-Z0-9\-]/g, '');
  const filePath = path.join(PAPERS_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: '论文不存在' });
  }
  fs.unlinkSync(filePath);
  res.json({ success: true });
});

// AI 设置
app.get('/api/settings', requireAuth, (req, res) => {
  const config = loadConfig();
  // 返回时隐藏 API Key 中间部分
  const masked = { ...config.ai };
  if (masked.apiKey && masked.apiKey.length > 8) {
    masked.apiKey = masked.apiKey.slice(0, 4) + '****' + masked.apiKey.slice(-4);
  }
  res.json({ ai: masked, hasFull: !!config.ai.apiKey });
});

app.post('/api/settings', requireAuth, (req, res) => {
  const config = loadConfig();
  const { protocol, baseUrl, apiKey, model } = req.body;
  if (protocol) config.ai.protocol = protocol;
  if (baseUrl) config.ai.baseUrl = baseUrl;
  if (apiKey && !apiKey.includes('****')) config.ai.apiKey = apiKey; // 不覆盖掩码值
  if (model) config.ai.model = model;
  saveConfig(config);
  res.json({ success: true });
});

// AI 连接测试
app.post('/api/test-connection', requireAuth, async (req, res) => {
  const config = loadConfig();
  if (!config.ai.apiKey) {
    return res.json({ success: false, error: '未配置 API Key' });
  }
  try {
    const aiReq = buildAIRequest(config.ai, 'You are a test.', 'Say OK');
    aiReq.body.stream = false;
    aiReq.body.max_tokens = 10;
    const response = await fetch(aiReq.url, {
      method: 'POST',
      headers: aiReq.headers,
      body: JSON.stringify(aiReq.body),
    });
    if (response.ok) {
      res.json({ success: true, protocol: config.ai.protocol, model: config.ai.model });
    } else {
      const errText = await response.text();
      res.json({ success: false, error: `${response.status}: ${errText.slice(0, 200)}` });
    }
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});

// ─── URL 抓取工具函数 ───

function httpGet(targetUrl, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(targetUrl);
    const transport = parsed.protocol === 'https:' ? https : http;
    const req = transport.get(targetUrl, { headers: { 'User-Agent': 'Mozilla/5.0 AIPM-Admin/1.0' }, agent: false }, (response) => {
      if ([301, 302, 307, 308].includes(response.statusCode) && response.headers.location) {
        const redir = new URL(response.headers.location, targetUrl).href;
        httpGet(redir, timeoutMs).then(resolve, reject);
        return;
      }
      if (response.statusCode !== 200) { reject(new Error('HTTP ' + response.statusCode)); return; }
      let body = '';
      response.setEncoding('utf-8');
      response.on('data', d => { body += d; });
      response.on('end', () => resolve(body));
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('请求超时')); });
  });
}

function stripHtml(text) {
  return text.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

// 从 arXiv HTML 全文版提取论文内容
function extractArxivHtml(html) {
  const result = [];
  // 标题
  const titleMatch = html.match(/<h1 class="ltx_title ltx_title_document">([\s\S]*?)<\/h1>/i);
  if (titleMatch) result.push('Title: ' + stripHtml(titleMatch[1]));

  // 作者
  const authorBlock = html.match(/<div class="ltx_authors">([\s\S]*?)<\/div>/i);
  if (authorBlock) {
    const names = (authorBlock[1].match(/<span class="ltx_personname">([\s\S]*?)<\/span>/gi) || [])
      .map(m => stripHtml(m));
    if (names.length > 5) result.push('Authors: ' + names.slice(0, 5).join(', ') + ' et al.');
    else if (names.length) result.push('Authors: ' + names.join(', '));
  }

  // 摘要
  const absMatch = html.match(/<div class="ltx_abstract">([\s\S]*?)<\/div>/i);
  if (absMatch) {
    const absText = stripHtml(absMatch[1]).replace(/^\s*Abstract\s*/i, '').trim();
    result.push('\n## Abstract\n' + absText);
  }

  // 按顺序扫描所有 h2/h3 标题和 <p class="ltx_p"> 段落，组装章节
  const skipSections = /reference|acknowledg|contribution|appendix|easter egg/i;
  const MAX_CHARS = 20000;
  let totalChars = result.join('\n').length;
  let currentHeading = '';
  let skip = false;

  // 匹配所有标题和段落标签（按出现顺序）
  const tokenRegex = /<h([2-3])\s[^>]*>([\s\S]*?)<\/h\1>|<p\s+class="ltx_p"[^>]*>([\s\S]*?)<\/p>/gi;
  let match;
  while ((match = tokenRegex.exec(html)) !== null) {
    if (match[1]) {
      // 标题标签 h2 或 h3
      const heading = stripHtml(match[2]);
      if (skipSections.test(heading)) { skip = true; continue; }
      skip = false;
      if (heading !== currentHeading) {
        currentHeading = heading;
        const headingLine = '\n## ' + heading + '\n';
        if (totalChars + headingLine.length > MAX_CHARS) break;
        result.push(headingLine);
        totalChars += headingLine.length;
      }
    } else if (match[3] && !skip) {
      // 段落
      const text = stripHtml(match[3]);
      if (text.length < 20) continue;
      if (totalChars + text.length > MAX_CHARS) {
        const remaining = MAX_CHARS - totalChars;
        if (remaining > 200) result.push(text.slice(0, remaining) + '...');
        break;
      }
      result.push(text);
      totalChars += text.length;
    }
  }

  return result.join('\n');
}

// 从 arXiv abs 页面提取元数据 + 摘要（fallback）
function extractArxivAbs(html) {
  const title = (html.match(/<meta\s+name="citation_title"\s+content="([^"]+)"/i) || [])[1] || '';
  const date = (html.match(/<meta\s+name="citation_date"\s+content="([^"]+)"/i) || [])[1] || '';
  const authorTags = html.match(/<meta\s+name="citation_author"\s+content="([^"]+)"/gi) || [];
  const authorNames = authorTags.map(m => (m.match(/content="([^"]+)"/i) || [])[1]).filter(Boolean);
  const authors = authorNames.length > 5 ? authorNames.slice(0, 5).join(', ') + ' et al.' : authorNames.join(', ');
  const bqMatch = html.match(/<blockquote[^>]*class="abstract[^"]*">([\s\S]*?)<\/blockquote>/i);
  const abstract = bqMatch ? bqMatch[1].replace(/<[^>]+>/g, '').replace(/^\s*Abstract:\s*/i, '').trim() : '';

  const parts = [];
  if (title) parts.push('Title: ' + title);
  if (authors) parts.push('Authors: ' + authors);
  if (date) parts.push('Date: ' + date);
  if (abstract) parts.push('\nAbstract:\n' + abstract);
  return parts.join('\n');
}

// 抓取 URL 内容（支持 arXiv abs/pdf/html 链接、普通网页）
app.post('/api/fetch-url', requireAuth, async (req, res) => {
  let { url } = req.body;
  if (!url || !url.trim()) {
    return res.status(400).json({ error: '请提供 URL' });
  }
  url = url.trim();

  try {
    // arXiv 链接：提取论文 ID，优先抓 HTML 全文版
    const arxivIdMatch = url.match(/arxiv\.org\/(?:abs|pdf|html)\/(\d+\.\d+)/i);
    if (arxivIdMatch) {
      const arxivId = arxivIdMatch[1];
      let extracted = '';

      // 优先尝试 HTML 全文版（内容最完整）
      try {
        console.log('[fetch-url] Trying arxiv HTML:', arxivId);
        const htmlPage = await httpGet('https://arxiv.org/html/' + arxivId);
        extracted = extractArxivHtml(htmlPage);
      } catch (e) {
        console.log('[fetch-url] HTML version unavailable:', e.message);
      }

      // fallback: abs 页面（至少有摘要）
      if (!extracted) {
        try {
          console.log('[fetch-url] Falling back to arxiv abs:', arxivId);
          const absPage = await httpGet('https://arxiv.org/abs/' + arxivId);
          extracted = extractArxivAbs(absPage);
        } catch (e) {
          console.log('[fetch-url] Abs page also failed:', e.message);
        }
      }

      if (extracted) {
        return res.json({ content: extracted, source: 'https://arxiv.org/abs/' + arxivId });
      }
      return res.status(422).json({ error: '无法从 arXiv 提取内容，请直接粘贴论文文本' });
    }

    // 普通网页
    console.log('[fetch-url] Fetching generic URL:', url);
    const html = await httpGet(url);

    // 提取标题
    const pageTitleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const pageTitle = pageTitleMatch ? stripHtml(pageTitleMatch[1]) : '';

    // 清理 HTML：移除无关标签
    let cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[\s\S]*?<\/nav>/gi, '')
      .replace(/<aside[\s\S]*?<\/aside>/gi, '')
      .replace(/<footer[\s\S]*?<\/footer>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');

    // 优先从 <article> 或 <main> 提取正文（这些标签通常包裹主要内容）
    let bodyHtml = '';
    const articleMatch = cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    const mainMatch = cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    // 微信公众号：内容在 js_content 或 rich_media_content div 里
    const wxMatch = cleaned.match(/id="js_content"[^>]*>([\s\S]*?)<\/div>\s*(?:<div|<script)/i)
      || cleaned.match(/class="rich_media_content[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?:<div|<script)/i);

    if (wxMatch && wxMatch[1].replace(/<[^>]+>/g, '').trim().length > 100) {
      bodyHtml = wxMatch[1];
    } else if (articleMatch && articleMatch[1].replace(/<[^>]+>/g, '').trim().length > 200) {
      bodyHtml = articleMatch[1];
    } else if (mainMatch && mainMatch[1].replace(/<[^>]+>/g, '').trim().length > 200) {
      bodyHtml = mainMatch[1];
    } else {
      bodyHtml = cleaned;
    }

    // 提取段落和标题，保留结构
    const parts = [];
    if (pageTitle) parts.push('Title: ' + pageTitle);

    const contentRegex = /<(h[1-6]|p|li|blockquote|td|figcaption)[^>]*>([\s\S]*?)<\/\1>/gi;
    let m;
    let totalLen = pageTitle.length;
    while ((m = contentRegex.exec(bodyHtml)) !== null) {
      const tag = m[1].toLowerCase();
      const text = stripHtml(m[2]);
      if (text.length < 10) continue;

      if (tag.startsWith('h')) {
        parts.push('\n## ' + text);
        totalLen += text.length + 5;
      } else {
        parts.push(text);
        totalLen += text.length;
      }
      if (totalLen > 15000) break;
    }

    let extracted = parts.join('\n');

    // 如果结构化提取内容太少，回退到纯文本提取
    if (extracted.replace(/Title:.*\n?/, '').trim().length < 100) {
      extracted = (pageTitle ? 'Title: ' + pageTitle + '\n\n' : '') + stripHtml(bodyHtml).slice(0, 10000);
    }

    if (stripHtml(extracted).length < 50) {
      return res.status(422).json({
        error: '该网页内容无法提取（可能需要 JavaScript 渲染）。请直接复制网页文本粘贴到输入框。'
      });
    }
    res.json({ content: extracted.trim(), source: url });
  } catch (e) {
    console.error('[fetch-url] Error:', e.message);
    const hint = e.message.includes('403') ? '（网站拒绝访问，请直接复制文本粘贴）'
      : e.message.includes('超时') ? '（请求超时，请直接复制文本粘贴）' : '';
    res.status(500).json({ error: '抓取失败: ' + e.message + hint });
  }
});

// AI 提取元数据（非流式，快速返回 JSON）
app.post('/api/extract-meta', requireAuth, async (req, res) => {
  const { paperInfo } = req.body;
  const config = loadConfig();
  if (!config.ai.apiKey) {
    return res.status(500).json({ error: '未配置 AI API Key' });
  }
  if (!paperInfo || !paperInfo.trim()) {
    return res.status(400).json({ error: '请输入论文内容' });
  }
  try {
    const aiReq = buildAIRequest(config.ai, META_EXTRACT_PROMPT, paperInfo);
    aiReq.body.stream = false;
    aiReq.body.max_tokens = 500;

    const response = await fetch(aiReq.url, {
      method: 'POST',
      headers: aiReq.headers,
      body: JSON.stringify(aiReq.body),
    });
    if (!response.ok) {
      return res.status(502).json({ error: 'AI API 返回错误 (' + response.status + ')' });
    }
    const data = await response.json();
    // 从不同协议中提取文本
    let text = '';
    if (config.ai.protocol === 'anthropic') {
      text = data.content?.[0]?.text || '';
    } else {
      text = data.choices?.[0]?.message?.content || '';
    }
    // 尝试解析 JSON
    const jsonMatch = text.match(/\{[\s\S]*?\}/);
    if (jsonMatch) {
      const meta = JSON.parse(jsonMatch[0]);
      res.json(meta);
    } else {
      res.status(500).json({ error: '无法解析 AI 返回的元数据' });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// AI 生成（流式响应，支持 OpenAI / Anthropic 双协议）
app.post('/api/generate', requireAuth, (req, res) => {
  const { paperInfo } = req.body;
  const config = loadConfig();

  if (!config.ai.apiKey) {
    return res.status(500).json({ error: '未配置 AI API Key，请先在「设置」中配置' });
  }
  if (!paperInfo || !paperInfo.trim()) {
    return res.status(400).json({ error: '请输入论文资料' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let clientDisconnected = false;

  // Flush SSE headers immediately
  res.flushHeaders();

  const userPrompt = USER_PROMPT_TEMPLATE.replace('{paper_info}', paperInfo);
  const aiReq = buildAIRequest(config.ai, SYSTEM_PROMPT, userPrompt);
  const postData = JSON.stringify(aiReq.body);
  const parsedUrl = new URL(aiReq.url);
  const transport = parsedUrl.protocol === 'https:' ? https : http;

  const reqOptions = {
    hostname: parsedUrl.hostname,
    port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
    path: parsedUrl.pathname,
    method: 'POST',
    headers: { ...aiReq.headers, 'Content-Length': Buffer.byteLength(postData) },
    agent: false, // Disable connection pooling to avoid stale socket reuse
  };

  console.log('[generate] Requesting:', aiReq.url, 'model:', config.ai.model);

  const upstream = transport.request(reqOptions, (upstreamRes) => {
    console.log('[generate] Upstream status:', upstreamRes.statusCode);

    if (upstreamRes.statusCode !== 200) {
      let errBody = '';
      upstreamRes.on('data', d => { errBody += d; });
      upstreamRes.on('end', () => {
        console.error('[generate] Upstream error:', errBody);
        if (!clientDisconnected) {
          res.write(`data: ${JSON.stringify({ error: `AI API 返回错误 (${upstreamRes.statusCode})` })}\n\n`);
          res.end();
        }
      });
      return;
    }

    let buffer = '';
    let tokenCount = 0;

    upstreamRes.setEncoding('utf-8');
    upstreamRes.on('data', (chunk) => {
      if (clientDisconnected) return;
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const token = extractStreamToken(config.ai.protocol, line);
        if (token && !clientDisconnected) {
          res.write(`data: ${JSON.stringify({ token })}\n\n`);
          tokenCount++;
        }
      }
    });

    upstreamRes.on('end', () => {
      console.log('[generate] Stream complete, tokens:', tokenCount);
      if (!clientDisconnected) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    });

    upstreamRes.on('error', (err) => {
      console.error('[generate] Stream error:', err.message);
      if (!clientDisconnected) {
        res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
        res.end();
      }
    });
  });

  upstream.on('error', (err) => {
    console.error('[generate] Request error:', err.message);
    if (!clientDisconnected) {
      res.write(`data: ${JSON.stringify({ error: '请求 AI API 失败: ' + err.message })}\n\n`);
      res.end();
    }
  });

  // Use res.on('close') instead of req.on('close')
  // req.on('close') fires prematurely after express.json() + flushHeaders()
  res.on('close', () => {
    clientDisconnected = true;
    upstream.destroy();
  });

  upstream.write(postData);
  upstream.end();
});

// 构建网站
let buildStatus = { building: false, lastBuild: null, lastError: null };

app.get('/api/build-status', requireAuth, (req, res) => {
  res.json(buildStatus);
});

app.post('/api/rebuild', requireAuth, (req, res) => {
  if (buildStatus.building) {
    return res.status(409).json({ error: '正在构建中，请稍候' });
  }
  buildStatus.building = true;
  res.json({ success: true, message: '构建已启动' });

  const DEPLOY_DIR = process.env.DEPLOY_DIR || ''; // 构建后同步到的目录（可选）

  execFile('npm', ['run', 'build'], {
    cwd: PROJECT_DIR,
    timeout: 180000,
    env: { ...process.env, NODE_ENV: 'production' },
  }, (error, stdout, stderr) => {
    if (error) {
      buildStatus = { building: false, lastBuild: null, lastError: error.message };
      console.error('构建失败:', error.message);
      return;
    }

    // 如果配置了 DEPLOY_DIR，构建完成后同步静态文件
    if (DEPLOY_DIR) {
      const outDir = path.join(PROJECT_DIR, 'out');
      execFile('rsync', ['-a', '--delete', outDir + '/', DEPLOY_DIR + '/'], {
        timeout: 30000,
      }, (syncErr) => {
        if (syncErr) {
          buildStatus = { building: false, lastBuild: null, lastError: '构建成功但同步失败: ' + syncErr.message };
          console.error('同步失败:', syncErr.message);
        } else {
          buildStatus = { building: false, lastBuild: new Date().toISOString(), lastError: null };
          console.log('构建并同步完成 →', DEPLOY_DIR);
        }
      });
    } else {
      buildStatus = { building: false, lastBuild: new Date().toISOString(), lastError: null };
      console.log('构建成功');
    }
  });
});

// ─── 主页（管理界面）──────────────────────────────────────────

app.get('/', (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const loggedIn = cookies['admin_session'] && sessions.has(cookies['admin_session']);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(getHTML(loggedIn));
});

// ─── 启动 ─────────────────────────────────────────────────────

app.listen(PORT, BIND_HOST, () => {
  const cfg = loadConfig();
  console.log(`\n  AIPM 论文管理后台已启动`);
  console.log(`  地址: http://${BIND_HOST}:${PORT}`);
  console.log(`  项目: ${PROJECT_DIR}`);
  console.log(`  论文: ${PAPERS_DIR}`);
  console.log(`  AI:   ${cfg.ai.apiKey ? cfg.ai.protocol + ' / ' + cfg.ai.model : '未配置（请通过 Web 界面设置）'}`);
  console.log(`  提示: 设置 BIND_HOST=0.0.0.0 允许外部访问\n`);
});

// ─── HTML 模板 ─────────────────────────────────────────────────

function getHTML(loggedIn) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AIPM 论文管理</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css">
<script src="https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js"><\/script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"><\/script>
<script src="https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js"><\/script>
<style>
/* ── Design Tokens ── */
:root {
  --bg: #f5f5f7; --card: #ffffff; --border: #d2d2d7;
  --text: #1d1d1f; --text2: #6e6e73; --text3: #86868b;
  --accent: #0071e3; --accent-hover: #005bb5; --accent-light: #f0f7ff;
  --success: #34c759; --warning: #ff9500; --error: #ff3b30;
  --radius-sm: 8px; --radius-md: 12px; --radius-lg: 16px; --radius-xl: 20px;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Segoe UI', sans-serif;
  background: var(--bg); color: var(--text); line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

/* ── Login ── */
.login-wrap {
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.login-card {
  background: white; border-radius: var(--radius-xl); padding: 48px 40px; width: 380px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.15); text-align: center;
}
.login-card h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; }
.login-card p { color: var(--text3); font-size: 14px; margin-bottom: 28px; }
.login-card input {
  width: 100%; padding: 12px 16px; border: 1.5px solid var(--border); border-radius: var(--radius-md);
  font-size: 15px; outline: none; transition: border-color .2s; font-family: inherit;
}
.login-card input:focus { border-color: var(--accent); }
.login-card button {
  width: 100%; padding: 12px; margin-top: 16px; border: none; border-radius: var(--radius-md);
  background: var(--text); color: white; font-size: 15px; font-weight: 600;
  cursor: pointer; transition: background .2s; font-family: inherit;
}
.login-card button:hover { background: #333; }
.login-error { color: var(--error); font-size: 13px; margin-top: 12px; min-height: 20px; }

/* ── App Layout ── */
.app-wrap { display: none; height: 100vh; flex-direction: column; }
.top-bar {
  height: 52px; background: rgba(255,255,255,0.85); backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border); display: flex; align-items: center;
  padding: 0 20px; flex-shrink: 0; z-index: 100;
}
.top-bar .logo { font-weight: 700; font-size: 15px; flex-shrink: 0; }
.top-bar .badge {
  margin-left: 8px; background: var(--accent); color: white; font-size: 11px;
  font-weight: 700; padding: 2px 8px; border-radius: 10px; min-width: 22px; text-align: center;
}
.top-bar .spacer { flex: 1; }
.build-status {
  font-size: 12px; color: var(--text3); margin-right: 12px;
  display: flex; align-items: center; gap: 6px;
}
.build-status .dot {
  width: 8px; height: 8px; border-radius: 50%; background: var(--success); flex-shrink: 0;
}
.build-status .dot.building { background: var(--warning); animation: pulse 1s infinite; }
.build-status .dot.error { background: var(--error); }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }

.btn-sm {
  padding: 6px 14px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 600;
  border: none; cursor: pointer; transition: all .2s; white-space: nowrap; font-family: inherit;
}
.btn-settings {
  background: transparent; border: none; font-size: 18px; cursor: pointer;
  padding: 4px 8px; border-radius: 6px; color: var(--text3); transition: all .15s;
}
.btn-settings:hover { background: var(--bg); color: var(--text); }
.btn-logout { background: transparent; color: var(--text3); margin-left: 8px; }
.btn-logout:hover { color: var(--error); }

/* ── Split Layout ── */
.split-layout { display: flex; flex: 1; overflow: hidden; }

/* ── Left Panel ── */
.left-panel {
  width: 50%; min-width: 400px; border-right: 1px solid var(--border);
  display: flex; flex-direction: column; overflow: hidden; background: white;
}
.left-scroll { flex: 1; overflow-y: auto; padding: 24px; }

/* Paper input area */
.input-section { margin-bottom: 24px; }
.input-section label {
  display: block; font-size: 13px; font-weight: 600; color: var(--text2);
  margin-bottom: 8px; letter-spacing: -0.01em;
}
.paper-textarea {
  width: 100%; min-height: 200px; padding: 14px 16px; border: 1.5px solid var(--border);
  border-radius: var(--radius-md); font-size: 14px; line-height: 1.7; resize: vertical;
  outline: none; transition: border-color .2s; font-family: inherit; background: var(--bg);
}
.paper-textarea:focus { border-color: var(--accent); background: white; }
.paper-textarea::placeholder { color: var(--text3); }

.input-actions { display: flex; gap: 10px; margin-top: 12px; align-items: center; }
.btn-upload {
  padding: 8px 16px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 500;
  border: 1.5px solid var(--border); background: white; color: var(--text2);
  cursor: pointer; transition: all .2s; display: inline-flex; align-items: center; gap: 6px;
  font-family: inherit;
}
.btn-upload:hover { border-color: var(--accent); color: var(--accent); }
.btn-generate-big {
  flex: 1; padding: 12px 24px; border-radius: var(--radius-md); font-size: 15px; font-weight: 600;
  border: none; cursor: pointer; transition: all .2s;
  background: linear-gradient(135deg, var(--accent) 0%, #764ba2 100%);
  color: white; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  font-family: inherit;
}
.btn-generate-big:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,113,227,0.3); }
.btn-generate-big:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }

/* AI result section */
.meta-section {
  margin-bottom: 24px; padding: 20px; background: var(--accent-light);
  border-radius: var(--radius-lg); border: 1.5px solid #c8ddf5;
  display: none;
}
.meta-section.visible { display: block; animation: slideDown .3s ease; }
@keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
.meta-section-title {
  font-size: 13px; font-weight: 700; color: var(--accent); margin-bottom: 14px;
  display: flex; align-items: center; gap: 6px;
}
.meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.meta-grid .full { grid-column: 1 / -1; }
.meta-field label {
  display: block; font-size: 11px; font-weight: 600; color: var(--text2);
  margin-bottom: 3px; text-transform: uppercase; letter-spacing: .3px;
}
.meta-field input, .meta-field select {
  width: 100%; padding: 8px 10px; border: 1.5px solid var(--border); border-radius: var(--radius-sm);
  font-size: 13px; outline: none; transition: border-color .2s; background: white; font-family: inherit;
}
.meta-field input:focus, .meta-field select:focus { border-color: var(--accent); }

.save-bar {
  margin-top: 16px; display: flex; gap: 10px; align-items: center;
}
.btn-save-publish {
  flex: 1; padding: 12px 24px; border-radius: var(--radius-md); font-size: 15px; font-weight: 600;
  border: none; cursor: pointer; transition: all .2s;
  background: var(--accent); color: white;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  font-family: inherit;
}
.btn-save-publish:hover:not(:disabled) { background: var(--accent-hover); }
.btn-save-publish:disabled { opacity: 0.5; cursor: not-allowed; }

/* Paper list at bottom */
.paper-list-section {
  margin-top: 8px; padding-top: 20px; border-top: 1px solid var(--border);
}
.paper-list-header {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;
}
.paper-list-header h3 {
  font-size: 14px; font-weight: 700; color: var(--text2);
}
.paper-list-header .count { font-size: 12px; color: var(--text3); }
.cat-group { margin-bottom: 10px; }
.cat-label {
  font-size: 11px; font-weight: 700; color: var(--text3); padding: 4px 0;
  text-transform: uppercase; letter-spacing: .3px;
}
.paper-row {
  display: flex; align-items: center; gap: 8px; padding: 6px 8px;
  border-radius: var(--radius-sm); cursor: pointer; transition: all .15s;
  font-size: 13px; color: var(--text2);
}
.paper-row:hover { background: var(--bg); color: var(--text); }
.paper-row.active { background: var(--accent-light); color: var(--accent); font-weight: 600; }
.paper-row .p-title { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.paper-row .imp {
  font-size: 9px; padding: 1px 6px; border-radius: 4px; flex-shrink: 0; font-weight: 600;
}
.imp-must-read { background: #fee2e2; color: #dc2626; }
.imp-recommended { background: #dbeafe; color: #2563eb; }
.imp-optional { background: #f3f4f6; color: #6b7280; }
.paper-row .del-btn {
  display: none; background: none; border: none; color: var(--error);
  cursor: pointer; font-size: 14px; padding: 2px 6px; border-radius: 4px; flex-shrink: 0;
}
.paper-row:hover .del-btn { display: block; }
.paper-row .del-btn:hover { background: #fee2e2; }
.paper-list-empty {
  text-align: center; color: var(--text3); font-size: 13px; padding: 20px 0;
}

/* ── Right Panel ── */
.right-panel {
  width: 50%; display: flex; flex-direction: column; overflow: hidden; background: var(--bg);
}
.right-header {
  padding: 16px 24px; background: white; border-bottom: 1px solid var(--border);
  display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;
}
.right-header h3 {
  font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 10px;
}
.preview-tabs { display: flex; gap: 4px; }
.tab-btn {
  padding: 5px 14px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 600;
  border: 1.5px solid var(--border); background: white; color: var(--text2);
  cursor: pointer; transition: all .15s; font-family: inherit;
}
.tab-btn.active { background: var(--text); color: white; border-color: var(--text); }
.right-scroll { flex: 1; overflow-y: auto; padding: 24px; }
.preview-box {
  background: white; border-radius: var(--radius-lg); border: 1.5px solid var(--border);
  padding: 28px 32px; min-height: 300px;
}
.preview-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 400px; color: var(--text3);
}
.preview-empty .icon { font-size: 48px; margin-bottom: 12px; }
.preview-empty p { font-size: 14px; max-width: 280px; text-align: center; line-height: 1.6; }
.raw-editor {
  width: 100%; min-height: 600px; padding: 20px; border: 1.5px solid var(--border);
  border-radius: var(--radius-lg); font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
  font-size: 13px; line-height: 1.7; outline: none; resize: vertical; background: white;
}
.raw-editor:focus { border-color: var(--accent); }

/* ── Markdown rendering ── */
.md-body h1 { font-size: 24px; font-weight: 800; margin: 20px 0 12px; border-bottom: 2px solid var(--bg); padding-bottom: 8px; }
.md-body h2 { font-size: 19px; font-weight: 700; margin: 24px 0 10px; color: var(--text); }
.md-body h3 { font-size: 16px; font-weight: 700; margin: 18px 0 8px; }
.md-body p { margin: 8px 0; font-size: 15px; color: #333; }
.md-body ul, .md-body ol { margin: 8px 0; padding-left: 24px; }
.md-body li { margin: 4px 0; font-size: 15px; }
.md-body blockquote {
  border-left: 3px solid var(--accent); padding: 8px 16px; margin: 12px 0;
  background: var(--accent-light); border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}
.md-body blockquote p { color: var(--text2); font-size: 14px; }
.md-body code { background: var(--bg); padding: 2px 6px; border-radius: 4px; font-size: 13px; font-family: 'SF Mono', monospace; }
.md-body pre { background: #1d1d1f; color: #f5f5f7; padding: 16px; border-radius: 10px; overflow-x: auto; margin: 12px 0; }
.md-body pre code { background: none; color: inherit; padding: 0; }
.md-body table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 14px; }
.md-body th, .md-body td { padding: 10px 14px; border: 1px solid var(--border); text-align: left; }
.md-body th { background: var(--bg); font-weight: 600; }
.md-body strong { color: var(--text); }
.md-body hr { border: none; border-top: 1px solid var(--border); margin: 20px 0; }

/* ── Generating indicator ── */
.generating-indicator {
  display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px;
  background: var(--accent-light); border-radius: var(--radius-sm); font-size: 12px;
  color: var(--accent); font-weight: 600;
}
.typing-dot { display: inline-flex; gap: 3px; }
.typing-dot span {
  width: 5px; height: 5px; border-radius: 50%; background: var(--accent);
  animation: typing 1.2s infinite;
}
.typing-dot span:nth-child(2) { animation-delay: .2s; }
.typing-dot span:nth-child(3) { animation-delay: .4s; }
@keyframes typing { 0%,100% { opacity: .3; } 50% { opacity: 1; } }

/* ── Toast ── */
.toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 1000; display: flex; flex-direction: column; gap: 8px; }
.toast {
  padding: 12px 20px; border-radius: var(--radius-md); font-size: 13px; font-weight: 500;
  color: white; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  animation: slideIn .3s ease; min-width: 220px;
}
.toast.success { background: var(--success); }
.toast.error { background: var(--error); }
.toast.info { background: var(--accent); }
.toast.warning { background: var(--warning); }
@keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }

/* ── Settings Modal ── */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  z-index: 500; display: flex; align-items: center; justify-content: center;
  animation: fadeIn .2s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.modal-card {
  background: white; border-radius: var(--radius-xl); width: 520px; max-width: 90vw;
  box-shadow: 0 24px 80px rgba(0,0,0,0.2); overflow: hidden;
}
.modal-header {
  padding: 20px 24px; border-bottom: 1px solid var(--border);
  display: flex; align-items: center; justify-content: space-between;
}
.modal-header h2 { font-size: 17px; font-weight: 700; }
.modal-close {
  background: none; border: none; font-size: 20px; color: var(--text3);
  cursor: pointer; padding: 4px 8px; border-radius: 6px;
}
.modal-close:hover { background: var(--bg); color: var(--text); }
.modal-body { padding: 24px; }
.modal-body .form-group { margin-bottom: 16px; }
.modal-body .form-group label { font-size: 13px; font-weight: 600; color: var(--text); margin-bottom: 6px; display: block; }
.modal-body .form-group .hint { font-size: 11px; color: var(--text3); margin-top: 4px; }
.modal-body input {
  width: 100%; padding: 10px 14px; border: 1.5px solid var(--border); border-radius: 10px;
  font-size: 14px; outline: none; transition: border-color .2s; background: white; font-family: inherit;
}
.modal-body input:focus { border-color: var(--accent); }
.modal-footer {
  padding: 16px 24px; border-top: 1px solid var(--border);
  display: flex; justify-content: space-between; align-items: center;
}
.test-result { font-size: 12px; display: flex; align-items: center; gap: 6px; }
.test-result.ok { color: var(--success); }
.test-result.fail { color: var(--error); }
.protocol-cards { display: flex; gap: 8px; margin-bottom: 16px; }
.protocol-card {
  flex: 1; padding: 14px; border: 2px solid var(--border); border-radius: var(--radius-md);
  cursor: pointer; transition: all .2s; text-align: center;
}
.protocol-card:hover { border-color: var(--accent); }
.protocol-card.active { border-color: var(--accent); background: var(--accent-light); }
.protocol-card .proto-name { font-size: 14px; font-weight: 700; }
.protocol-card .proto-desc { font-size: 11px; color: var(--text3); margin-top: 4px; }
.btn-modal {
  padding: 8px 18px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 600;
  border: none; cursor: pointer; transition: all .2s; font-family: inherit;
}
.btn-modal-primary { background: var(--text); color: white; }
.btn-modal-primary:hover { background: #333; }
.btn-modal-accent { background: var(--accent); color: white; }
.btn-modal-accent:hover { background: var(--accent-hover); }

/* ── Responsive ── */
@media (max-width: 900px) {
  .split-layout { flex-direction: column; }
  .left-panel, .right-panel { width: 100%; min-width: 0; }
  .left-panel { border-right: none; border-bottom: 1px solid var(--border); max-height: 50vh; }
  .right-panel { max-height: 50vh; }
  .meta-grid { grid-template-columns: 1fr; }
}
</style>
</head>
<body>

<!-- Login Page -->
<div class="login-wrap" id="login-page">
  <div class="login-card">
    <h1>AIPM 论文管理</h1>
    <p>输入管理密码登录后台</p>
    <form autocomplete="off" onsubmit="event.preventDefault();login()">
      <input type="password" id="pwd-input" placeholder="管理密码" autocomplete="current-password" onkeydown="if(event.key==='Enter')login()">
      <button type="submit">登 录</button>
    </form>
    <div class="login-error" id="login-error"></div>
  </div>
</div>

<!-- Main App -->
<div class="app-wrap" id="main-app">
  <!-- Top Bar -->
  <header class="top-bar">
    <div class="logo">AIPM 论文管理</div>
    <span class="badge" id="paper-count-badge">0</span>
    <div class="spacer"></div>
    <div class="build-status" id="build-status">
      <span class="dot" id="build-dot"></span>
      <span id="build-text">就绪</span>
    </div>
    <button class="btn-settings" onclick="openSettings()" title="AI 设置">⚙</button>
    <button class="btn-sm btn-logout" onclick="logout()">退出</button>
  </header>

  <!-- Split layout -->
  <div class="split-layout">
    <!-- Left Panel -->
    <div class="left-panel">
      <div class="left-scroll">
        <!-- Primary input -->
        <div class="input-section">
          <label>论文内容（Abstract / 全文 / 链接）</label>
          <textarea class="paper-textarea" id="f-info"
            placeholder="在此粘贴论文的 Abstract、关键章节、全文内容或 arXiv 链接。&#10;&#10;内容越详细，AI 生成的解读越准确。"></textarea>
          <div class="input-actions">
            <button class="btn-upload" id="btn-upload" onclick="document.getElementById('pdf-file-input').click()">
              📎 上传PDF
            </button>
            <input type="file" id="pdf-file-input" accept=".pdf,.txt,.md" style="display:none" onchange="handleFileUpload(event)">
            <button class="btn-generate-big" id="btn-generate" onclick="handleOneClickGenerate()">
              🤖 一键生成
            </button>
          </div>
        </div>

        <!-- AI recognized meta fields (hidden until generated) -->
        <div class="meta-section" id="meta-section">
          <div class="meta-section-title">✨ AI 识别结果 <span style="font-weight:400;color:var(--text3);font-size:11px">— 可手动微调</span></div>
          <div class="meta-grid">
            <div class="meta-field full">
              <label>标题 Title</label>
              <input type="text" id="f-title" placeholder="e.g. Attention Is All You Need">
            </div>
            <div class="meta-field">
              <label>作者 Authors</label>
              <input type="text" id="f-authors" placeholder="e.g. Vaswani et al.">
            </div>
            <div class="meta-field">
              <label>年份 Year</label>
              <input type="text" id="f-year" value="${new Date().getFullYear()}">
            </div>
            <div class="meta-field">
              <label>分类 Category</label>
              <select id="f-category">
                <option value="foundation">🧬 基础认知层</option>
                <option value="product">🛠️ 产品设计层</option>
                <option value="evaluation">📊 评估与质量层</option>
                <option value="safety">🛡️ 安全与伦理层</option>
                <option value="frontier">🔭 前沿趋势层</option>
              </select>
            </div>
            <div class="meta-field">
              <label>重要度 Importance</label>
              <select id="f-importance">
                <option value="must-read">必读</option>
                <option value="recommended" selected>推荐</option>
                <option value="optional">选读</option>
              </select>
            </div>
            <div class="meta-field full">
              <label>一句话概括 One-Liner</label>
              <input type="text" id="f-oneliner" placeholder="这篇论文的核心价值">
            </div>
            <div class="meta-field full">
              <label>文件名 Slug</label>
              <input type="text" id="f-slug" placeholder="attention-is-all-you-need">
            </div>
          </div>
          <div class="save-bar">
            <button class="btn-save-publish" id="btn-save-publish" onclick="handleSaveAndPublish()">
              ⚡ 保存并发布
            </button>
          </div>
        </div>

        <!-- Paper list at bottom -->
        <div class="paper-list-section">
          <div class="paper-list-header">
            <h3>已有论文</h3>
            <span class="count" id="paper-list-count"></span>
          </div>
          <div id="paper-list"></div>
        </div>
      </div>
    </div>

    <!-- Right Panel -->
    <div class="right-panel">
      <div class="right-header">
        <h3>
          <span id="preview-title-text">内容预览</span>
          <span class="generating-indicator" id="gen-indicator" style="display:none">
            AI 生成中
            <span class="typing-dot"><span></span><span></span><span></span></span>
          </span>
        </h3>
        <div class="preview-tabs">
          <button class="tab-btn active" id="tab-preview" onclick="switchTab('preview')">预览</button>
          <button class="tab-btn" id="tab-raw" onclick="switchTab('raw')">源码</button>
        </div>
      </div>
      <div class="right-scroll">
        <div id="preview-panel">
          <div class="preview-box md-body" id="preview-content">
            <div class="preview-empty">
              <div class="icon">📄</div>
              <p>粘贴论文内容后点击「一键生成」，AI 解读将在此实时预览</p>
            </div>
          </div>
        </div>
        <div id="raw-panel" style="display:none">
          <textarea class="raw-editor" id="raw-editor" placeholder="Markdown 源码..." oninput="syncFromRaw()"></textarea>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Settings Modal -->
<div class="modal-overlay" id="settings-modal" style="display:none" onclick="if(event.target===this)closeSettings()">
  <div class="modal-card">
    <div class="modal-header">
      <h2>AI 模型设置</h2>
      <button class="modal-close" onclick="closeSettings()">×</button>
    </div>
    <div class="modal-body">
      <label style="font-size:13px;font-weight:600;margin-bottom:8px;display:block;">API 协议</label>
      <div class="protocol-cards">
        <div class="protocol-card active" id="proto-openai" onclick="selectProtocol('openai')">
          <div class="proto-name">OpenAI</div>
          <div class="proto-desc">兼容 OpenAI / 中转站 / Packy 等</div>
        </div>
        <div class="protocol-card" id="proto-anthropic" onclick="selectProtocol('anthropic')">
          <div class="proto-name">Anthropic</div>
          <div class="proto-desc">Claude 官方 API</div>
        </div>
      </div>

      <div class="form-group">
        <label>Base URL</label>
        <input type="text" id="s-baseurl" placeholder="https://api.openai.com/v1">
        <div class="hint" id="s-baseurl-hint">OpenAI 格式: https://api.openai.com/v1</div>
      </div>

      <div class="form-group">
        <label>API Key</label>
        <input type="text" id="s-apikey" placeholder="sk-..." autocomplete="off" data-lpignore="true" data-1p-ignore>
      </div>

      <div class="form-group">
        <label>模型名称</label>
        <input type="text" id="s-model" placeholder="gpt-4o">
        <div class="hint" id="s-model-hint">如: gpt-4o, claude-sonnet-4-5, deepseek-chat 等</div>
      </div>
    </div>
    <div class="modal-footer">
      <div class="test-result" id="test-result"></div>
      <div style="display:flex;gap:8px">
        <button class="btn-modal btn-modal-primary" onclick="testConnection()">测试连接</button>
        <button class="btn-modal btn-modal-accent" onclick="saveSettings()">保存设置</button>
      </div>
    </div>
  </div>
</div>

<!-- Toast container -->
<div class="toast-container" id="toast-container"></div>

<script>
// ─── State ───
let state = {
  papers: [],
  categories: {},
  currentSlug: null,
  generatedContent: '',
  isGenerating: false,
  isBuilding: false,
  activeTab: 'preview',
  slugManuallyEdited: false,
};

// ─── Init ───
document.addEventListener('DOMContentLoaded', () => {
  const loggedIn = ${loggedIn ? 'true' : 'false'};
  if (loggedIn) showApp();

  // Detect manual slug edits
  const slugInput = document.getElementById('f-slug');
  if (slugInput) {
    slugInput.addEventListener('input', () => { state.slugManuallyEdited = true; });
  }
});

// ─── Utils ───
function escHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
function escAttr(s) {
  return String(s).replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ─── Auth ───
async function login() {
  const pwd = document.getElementById('pwd-input').value;
  const errEl = document.getElementById('login-error');
  if (!pwd) { errEl.textContent = '请输入密码'; return; }
  try {
    const res = await fetch('api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pwd }),
    });
    if (res.ok) {
      showApp();
    } else {
      const data = await res.json();
      errEl.textContent = data.error || '登录失败';
    }
  } catch (e) {
    errEl.textContent = '网络错误';
  }
}

function logout() {
  document.cookie = 'admin_session=; Path=/; Max-Age=0';
  location.reload();
}

function showApp() {
  document.getElementById('login-page').style.display = 'none';
  const app = document.getElementById('main-app');
  app.style.display = 'flex';
  loadPapers();
  pollBuildStatus();
  loadSettings();
}

// ─── Toast ───
function toast(msg, type) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3500);
}

// ─── Settings ───
let currentProtocol = 'openai';

async function loadSettings() {
  try {
    const res = await fetch('api/settings');
    if (!res.ok) return;
    const data = await res.json();
    currentProtocol = data.ai.protocol || 'openai';
    document.getElementById('s-baseurl').value = data.ai.baseUrl || '';
    document.getElementById('s-apikey').value = data.ai.apiKey || '';
    document.getElementById('s-apikey').placeholder = data.hasFull ? '已配置（输入新值覆盖）' : 'sk-...';
    document.getElementById('s-model').value = data.ai.model || '';
    updateProtocolUI();
  } catch (e) { /* ignore */ }
}

function selectProtocol(proto) {
  currentProtocol = proto;
  updateProtocolUI();
}

function updateProtocolUI() {
  document.getElementById('proto-openai').classList.toggle('active', currentProtocol === 'openai');
  document.getElementById('proto-anthropic').classList.toggle('active', currentProtocol === 'anthropic');
  const hintUrl = document.getElementById('s-baseurl-hint');
  const hintModel = document.getElementById('s-model-hint');
  if (currentProtocol === 'anthropic') {
    hintUrl.textContent = 'Anthropic 格式: https://api.anthropic.com/v1';
    hintModel.textContent = '如: claude-sonnet-4-5, claude-opus-4-6 等';
  } else {
    hintUrl.textContent = 'OpenAI 格式: https://api.openai.com/v1（中转站填对应地址）';
    hintModel.textContent = '如: gpt-4o, claude-sonnet-4-5, deepseek-chat 等';
  }
}

function openSettings() {
  document.getElementById('settings-modal').style.display = 'flex';
  document.getElementById('test-result').innerHTML = '';
}

function closeSettings() {
  document.getElementById('settings-modal').style.display = 'none';
}

async function saveSettings() {
  const baseUrl = document.getElementById('s-baseurl').value.trim();
  const apiKey = document.getElementById('s-apikey').value.trim();
  const model = document.getElementById('s-model').value.trim();
  if (!baseUrl) { toast('请填写 Base URL', 'warning'); return; }
  if (!model) { toast('请填写模型名称', 'warning'); return; }
  try {
    const res = await fetch('api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ protocol: currentProtocol, baseUrl, apiKey, model }),
    });
    if (res.ok) {
      toast('AI 设置已保存', 'success');
      closeSettings();
      loadSettings();
    } else {
      toast('保存失败', 'error');
    }
  } catch (e) {
    toast('保存失败: ' + e.message, 'error');
  }
}

async function testConnection() {
  const resultEl = document.getElementById('test-result');
  resultEl.className = 'test-result';
  resultEl.innerHTML = '⏳ 测试中...';
  // Save first then test
  const baseUrl = document.getElementById('s-baseurl').value.trim();
  const apiKey = document.getElementById('s-apikey').value.trim();
  const model = document.getElementById('s-model').value.trim();
  await fetch('api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ protocol: currentProtocol, baseUrl, apiKey, model }),
  });
  try {
    const res = await fetch('api/test-connection', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      resultEl.className = 'test-result ok';
      resultEl.innerHTML = '✓ 连接成功 (' + escHtml(data.model) + ')';
    } else {
      resultEl.className = 'test-result fail';
      resultEl.innerHTML = '✗ ' + escHtml(data.error || '连接失败');
    }
  } catch (e) {
    resultEl.className = 'test-result fail';
    resultEl.innerHTML = '✗ 网络错误';
  }
}

// ─── File Upload (text extraction via FileReader) ───
function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const textarea = document.getElementById('f-info');

  if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
    const reader = new FileReader();
    reader.onload = function(e) {
      textarea.value = e.target.result;
      toast('已加载: ' + file.name, 'success');
    };
    reader.readAsText(file);
    event.target.value = '';
    return;
  }

  if (file.name.endsWith('.pdf')) {
    toast('暂不支持 PDF 直接解析，请复制论文文本内容粘贴', 'warning');
    event.target.value = '';
    return;
  }

  toast('不支持的文件格式，请选择 PDF / TXT / MD', 'warning');
  event.target.value = '';
}

// ─── Papers API ───
async function loadPapers() {
  try {
    const res = await fetch('api/papers');
    if (res.status === 401) { logout(); return; }
    const data = await res.json();
    state.papers = data.papers;
    state.categories = data.categories;
    document.getElementById('paper-count-badge').textContent = state.papers.length;
    renderPaperList();
  } catch (e) {
    toast('加载论文列表失败', 'error');
  }
}

async function loadPaper(slug) {
  try {
    const res = await fetch('api/papers/' + slug);
    if (!res.ok) throw new Error();
    const data = await res.json();

    state.currentSlug = slug;
    state.slugManuallyEdited = true;

    // Show meta section and fill fields
    document.getElementById('f-title').value = data.meta.title || '';
    document.getElementById('f-slug').value = slug;
    document.getElementById('f-authors').value = data.meta.authors || '';
    document.getElementById('f-year').value = data.meta.year || '2024';
    document.getElementById('f-category').value = data.meta.category || 'foundation';
    document.getElementById('f-importance').value = data.meta.importance || 'recommended';
    document.getElementById('f-oneliner').value = data.meta.oneLiner || '';
    document.getElementById('meta-section').classList.add('visible');

    state.generatedContent = data.content;
    updatePreview();
    renderPaperList();
  } catch (e) {
    toast('加载论文失败', 'error');
  }
}

async function deletePaper(slug) {
  if (!confirm('确定删除论文 "' + slug + '"？此操作不可恢复。')) return;
  try {
    const res = await fetch('api/papers/' + slug, { method: 'DELETE' });
    if (res.ok) {
      toast('已删除', 'success');
      if (state.currentSlug === slug) resetForm();
      loadPapers();
    } else {
      toast('删除失败', 'error');
    }
  } catch (e) {
    toast('删除失败', 'error');
  }
}

// ─── Render Paper List ───
function renderPaperList() {
  const listEl = document.getElementById('paper-list');
  const countEl = document.getElementById('paper-list-count');
  const catOrder = ['foundation', 'product', 'evaluation', 'safety', 'frontier'];
  const grouped = {};
  state.papers.forEach(p => {
    if (!grouped[p.category]) grouped[p.category] = [];
    grouped[p.category].push(p);
  });

  countEl.textContent = state.papers.length + ' 篇';

  let html = '';
  catOrder.forEach(cat => {
    const papers = grouped[cat];
    if (!papers || !papers.length) return;
    const catInfo = state.categories[cat] || { icon: '📄', title: cat };
    html += '<div class="cat-group">';
    html += '<div class="cat-label">' + escHtml(catInfo.icon + ' ' + catInfo.title) + ' (' + papers.length + ')</div>';
    papers.forEach(p => {
      const active = p.slug === state.currentSlug ? ' active' : '';
      const impClass = 'imp imp-' + p.importance;
      const impLabel = { 'must-read': '必读', recommended: '推荐', optional: '选读' }[p.importance] || '';
      html += '<div class="paper-row' + active + '" onclick="loadPaper(\\'' + escAttr(p.slug) + '\\')">' +
        '<span class="p-title">' + escHtml(p.title) + '</span>' +
        '<span class="' + impClass + '">' + impLabel + '</span>' +
        '<button class="del-btn" onclick="event.stopPropagation();deletePaper(\\'' + escAttr(p.slug) + '\\')">×</button>' +
        '</div>';
    });
    html += '</div>';
  });

  if (!state.papers.length) {
    html = '<div class="paper-list-empty">暂无论文，粘贴内容后点击「一键生成」开始</div>';
  }

  listEl.innerHTML = html;
}

// ─── Form Reset ───
function resetForm() {
  state.currentSlug = null;
  state.generatedContent = '';
  state.slugManuallyEdited = false;
  document.getElementById('f-title').value = '';
  document.getElementById('f-slug').value = '';
  document.getElementById('f-authors').value = '';
  document.getElementById('f-year').value = new Date().getFullYear();
  document.getElementById('f-category').value = 'foundation';
  document.getElementById('f-importance').value = 'recommended';
  document.getElementById('f-oneliner').value = '';
  document.getElementById('f-info').value = '';
  document.getElementById('meta-section').classList.remove('visible');
  updatePreview();
  renderPaperList();
}

// ─── One-Click Generate (extract-meta then generate streaming) ───
async function handleOneClickGenerate() {
  let info = document.getElementById('f-info').value.trim();
  if (!info) {
    toast('请先粘贴论文内容', 'warning');
    document.getElementById('f-info').focus();
    return;
  }

  state.isGenerating = true;
  state.generatedContent = '';
  updateGeneratingUI(true);
  updatePreview();

  // Step 0: If input looks like a URL, fetch its content first
  if (/^https?:\\/\\//i.test(info) && info.split('\\n').length <= 3) {
    toast('正在抓取论文页面...', 'info');
    try {
      const fetchRes = await fetch('api/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: info }),
      });
      if (fetchRes.ok) {
        const fetchData = await fetchRes.json();
        info = fetchData.content;
        // Show fetched content in textarea so user can see what was extracted
        document.getElementById('f-info').value = info;
        toast('页面内容已抓取', 'success');
      } else {
        const err = await fetchRes.json();
        toast('抓取失败: ' + (err.error || '') + '，将直接使用链接', 'warning');
      }
    } catch (e) {
      toast('抓取请求失败，将直接使用链接', 'warning');
    }
  }

  // Step 1: Extract metadata
  toast('正在识别论文元数据...', 'info');
  try {
    const metaRes = await fetch('api/extract-meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paperInfo: info }),
    });
    if (metaRes.ok) {
      const meta = await metaRes.json();
      if (meta.title) document.getElementById('f-title').value = meta.title;
      if (meta.authors) document.getElementById('f-authors').value = meta.authors;
      if (meta.year) document.getElementById('f-year').value = meta.year;
      if (meta.category) document.getElementById('f-category').value = meta.category;
      if (meta.importance) document.getElementById('f-importance').value = meta.importance;
      if (meta.oneLiner) document.getElementById('f-oneliner').value = meta.oneLiner;
      if (meta.slug) {
        document.getElementById('f-slug').value = meta.slug;
        state.slugManuallyEdited = true;
      }
      document.getElementById('meta-section').classList.add('visible');
      toast('元数据识别完成', 'success');
    } else {
      const err = await metaRes.json();
      toast('元数据识别失败: ' + (err.error || ''), 'warning');
    }
  } catch (e) {
    toast('元数据识别请求失败', 'warning');
  }

  // Step 2: Generate full interpretation (streaming)
  try {
    // Build paperInfo with extracted meta for better generation
    const title = document.getElementById('f-title').value.trim();
    const authors = document.getElementById('f-authors').value.trim();
    const year = document.getElementById('f-year').value.trim();

    let paperInfo = '';
    if (title) paperInfo += '标题: ' + title + '\\n';
    if (authors) paperInfo += '作者: ' + authors + '\\n';
    if (year) paperInfo += '年份: ' + year + '\\n';
    paperInfo += '\\n' + info;

    const res = await fetch('api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paperInfo }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'AI 生成失败');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\\n\\n');
      buffer = parts.pop() || '';

      for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed.startsWith('data: ')) continue;
        try {
          const data = JSON.parse(trimmed.slice(6));
          if (data.token) {
            state.generatedContent += data.token;
            updatePreview();
          } else if (data.error) {
            throw new Error(data.error);
          }
        } catch (e) {
          if (e.message && !e.message.includes('JSON')) throw e;
        }
      }
    }

    // Try to extract oneLiner from generated content if not already set
    const oneLineMatch = state.generatedContent.match(/一句话价值[：:】]\\s*(.+)/);
    if (oneLineMatch && !document.getElementById('f-oneliner').value) {
      document.getElementById('f-oneliner').value = oneLineMatch[1].trim();
    }

    toast('AI 生成完成！请检查后保存发布', 'success');
  } catch (e) {
    toast('生成失败: ' + e.message, 'error');
  } finally {
    state.isGenerating = false;
    updateGeneratingUI(false);
  }
}

function updateGeneratingUI(generating) {
  document.getElementById('gen-indicator').style.display = generating ? 'inline-flex' : 'none';
  const btn = document.getElementById('btn-generate');
  btn.disabled = generating;
  btn.innerHTML = generating
    ? '⏳ 生成中<span class="typing-dot" style="margin-left:4px"><span></span><span></span><span></span></span>'
    : '🤖 一键生成';
}

// ─── Preview (streaming-optimized) ───
let _previewTimer = 0;
const STREAM_RENDER_INTERVAL = 150; // ms between renders during streaming

function updatePreview() {
  if (state.isGenerating) {
    // Throttle: render at most every 150ms during streaming
    if (!_previewTimer) {
      _previewTimer = setTimeout(() => {
        _previewTimer = 0;
        _doRenderPreview(true);
      }, STREAM_RENDER_INTERVAL);
    }
    return;
  }
  // Final render (not streaming) — full quality
  clearTimeout(_previewTimer);
  _previewTimer = 0;
  _doRenderPreview(false);
}

function _doRenderPreview(isStreaming) {
  const content = state.generatedContent;
  const previewEl = document.getElementById('preview-content');
  const rawEl = document.getElementById('raw-editor');

  if (!content) {
    previewEl.innerHTML = '<div class="preview-empty"><div class="icon">📄</div><p>粘贴论文内容后点击「一键生成」，AI 解读将在此实时预览</p></div>';
    rawEl.value = '';
    return;
  }

  // Render markdown
  try {
    const rawHtml = marked.parse(content);
    previewEl.innerHTML = typeof DOMPurify !== 'undefined' ? DOMPurify.sanitize(rawHtml) : rawHtml;
    // Skip syntax highlighting during streaming (expensive), only apply on final render
    if (!isStreaming) {
      previewEl.querySelectorAll('pre code').forEach(el => hljs.highlightElement(el));
    }
  } catch (e) {
    previewEl.textContent = content;
  }

  // Update raw editor if in raw mode
  if (state.activeTab === 'raw') {
    rawEl.value = getFullMarkdown();
  }

  // Auto-scroll to bottom during generation
  if (state.isGenerating) {
    const scrollContainer = previewEl.closest('.right-scroll');
    if (scrollContainer) scrollContainer.scrollTop = scrollContainer.scrollHeight;
  }
}

function syncFromRaw() {
  const raw = document.getElementById('raw-editor').value;
  try {
    const parsed = parseFrontmatter(raw);
    if (parsed.meta.title) document.getElementById('f-title').value = parsed.meta.title;
    if (parsed.meta.authors) document.getElementById('f-authors').value = parsed.meta.authors;
    if (parsed.meta.year) document.getElementById('f-year').value = parsed.meta.year;
    if (parsed.meta.category) document.getElementById('f-category').value = parsed.meta.category;
    if (parsed.meta.importance) document.getElementById('f-importance').value = parsed.meta.importance;
    if (parsed.meta.oneLiner) document.getElementById('f-oneliner').value = parsed.meta.oneLiner;
    state.generatedContent = parsed.content;
  } catch (e) {
    state.generatedContent = raw;
  }
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\\n([\\s\\S]*?)\\n---\\n([\\s\\S]*)$/);
  if (!match) return { meta: {}, content: raw };
  const meta = {};
  match[1].split('\\n').forEach(line => {
    const m = line.match(/^(\\w+):\\s*"?(.+?)"?$/);
    if (m) meta[m[1]] = m[2];
  });
  return { meta, content: match[2] };
}

function switchTab(tab) {
  state.activeTab = tab;
  document.getElementById('tab-preview').classList.toggle('active', tab === 'preview');
  document.getElementById('tab-raw').classList.toggle('active', tab === 'raw');
  document.getElementById('preview-panel').style.display = tab === 'preview' ? 'block' : 'none';
  document.getElementById('raw-panel').style.display = tab === 'raw' ? 'block' : 'none';
  if (tab === 'raw') {
    document.getElementById('raw-editor').value = getFullMarkdown();
  } else {
    updatePreview();
  }
}

function getFullMarkdown() {
  const title = document.getElementById('f-title').value || '未命名论文';
  const authors = document.getElementById('f-authors').value || 'Unknown';
  const year = document.getElementById('f-year').value || new Date().getFullYear();
  const category = document.getElementById('f-category').value;
  const importance = document.getElementById('f-importance').value;
  const oneLiner = document.getElementById('f-oneliner').value || '';

  return '---\\n' +
    'title: "' + title.replace(/"/g, '\\\\"') + '"\\n' +
    'authors: "' + authors.replace(/"/g, '\\\\"') + '"\\n' +
    'year: ' + year + '\\n' +
    'category: "' + category + '"\\n' +
    'importance: "' + importance + '"\\n' +
    'oneLiner: "' + oneLiner.replace(/"/g, '\\\\"') + '"\\n' +
    '---\\n\\n' +
    state.generatedContent;
}

// ─── Save & Publish ───
async function handleSaveAndPublish() {
  const slug = document.getElementById('f-slug').value.trim();
  if (!slug) {
    toast('请填写文件名 (slug)', 'warning');
    document.getElementById('f-slug').focus();
    return;
  }
  if (!state.generatedContent.trim()) {
    toast('没有内容可保存，请先生成或编辑内容', 'warning');
    return;
  }

  // If in raw mode, sync first
  if (state.activeTab === 'raw') syncFromRaw();

  const fullContent = getFullMarkdown();
  const btn = document.getElementById('btn-save-publish');
  btn.disabled = true;
  btn.textContent = '⏳ 保存中...';

  try {
    // Save
    const saveRes = await fetch('api/papers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, content: fullContent }),
    });
    const saveData = await saveRes.json();
    if (!saveRes.ok) {
      toast('保存失败: ' + (saveData.error || ''), 'error');
      return;
    }
    const savedSlug = saveData.slug;
    toast('已保存: ' + savedSlug + '.md', 'success');

    // Reset form for next paper (saved paper is accessible from sidebar list)
    resetForm();

    // Rebuild
    btn.textContent = '⏳ 构建中...';
    if (!state.isBuilding) {
      state.isBuilding = true;
      updateBuildUI();
      const buildRes = await fetch('api/rebuild', { method: 'POST' });
      if (buildRes.ok) {
        toast('构建已启动，请稍候...', 'info');
        pollBuildStatus();
      } else {
        const buildData = await buildRes.json();
        toast('构建失败: ' + (buildData.error || ''), 'error');
        state.isBuilding = false;
        updateBuildUI();
      }
    }
  } catch (e) {
    toast('操作失败: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ 保存并发布';
  }
}

// ─── Build Status ───
async function pollBuildStatus() {
  try {
    const res = await fetch('api/build-status');
    const data = await res.json();
    state.isBuilding = data.building;
    if (data.building) {
      setTimeout(pollBuildStatus, 2000);
    } else if (data.lastError) {
      toast('构建失败: ' + data.lastError, 'error');
    } else if (data.lastBuild) {
      const dot = document.getElementById('build-dot');
      if (dot.classList.contains('building')) {
        toast('构建完成！网站已更新', 'success');
      }
    }
    updateBuildUI(data);
  } catch (e) {
    // ignore
  }
}

function updateBuildUI(data) {
  const dot = document.getElementById('build-dot');
  const text = document.getElementById('build-text');
  dot.className = 'dot';
  if (state.isBuilding) {
    dot.classList.add('building');
    text.textContent = '构建中...';
  } else if (data && data.lastError) {
    dot.classList.add('error');
    text.textContent = '构建失败';
  } else {
    text.textContent = data && data.lastBuild
      ? '上次: ' + new Date(data.lastBuild).toLocaleTimeString()
      : '就绪';
  }
}

// ─── Configure marked ───
marked.setOptions({
  breaks: true,
  gfm: true,
  highlight: function(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value;
    }
    return hljs.highlightAuto(code).value;
  }
});
<\/script>
</body>
</html>`;
}

