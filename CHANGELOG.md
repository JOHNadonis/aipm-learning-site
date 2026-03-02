# AIPM Learning Site 开发日志

---

## 2026-03-02 — 选中文字自动提问 + Mermaid 图表支持

### 功能一：选中文字自动提问

**需求背景**：用户选中网页文字后，需要手动点发送才能让 AI 助手回答。希望实现选中即问、自动回答。

**实现方案**：在原有"引用到助手"（手动追加问题）基础上，新增"解释一下"按钮（自动发送并回答）。

#### 改动文件

| 文件 | 改动内容 |
|------|----------|
| `src/components/content/SelectionQuote.tsx` | 新增 `onAsk` prop 和"解释一下"按钮（灯泡图标），位于"引用到助手"和"保存笔记"之间 |
| `src/components/layout/AppShell.tsx` | 新增 `autoAsk` state + `handleAsk` handler，分别传递给 SelectionQuote 和 RightAIPanel |
| `src/components/ai/RightAIPanel.tsx` | 新增 `autoAsk` prop，`useEffect` 中检测 `quotedText + autoAsk` 时自动调用 `sendMessage()` |

#### 用户流程

```
选中文字 → 点"引用到助手" → 面板打开，聚焦输入框 → 用户手动输入追加问题 → 发送
选中文字 → 点"解释一下"  → 面板打开，自动发送引用内容 → AI 直接回答
```

#### 关键代码逻辑

```
// AppShell.tsx
handleQuote: autoAsk=false → 面板打开 → 用户手动操作
handleAsk:   autoAsk=true  → 面板打开 → useEffect 自动触发 sendMessage()

// RightAIPanel.tsx useEffect
if (quotedText && autoAsk && hasApiKey && !isLoading) → sendMessage()
else if (quotedText) → inputRef.focus()
```

---

### 功能二：论文解读增加 Mermaid 图表

**需求背景**：AI 生成的论文解读纯文字，缺乏可视化。希望增加 Mermaid 流程图让内容更直观。

**实现方案**：前端 MarkdownRenderer 增加 Mermaid 渲染支持 + 后端 SYSTEM_PROMPT 引导 AI 输出 Mermaid 图表。

#### 改动文件

| 文件 | 改动内容 |
|------|----------|
| `src/components/content/MarkdownRenderer.tsx` | 导入 `MermaidBlock` 组件，`code` 组件中检测 `language-mermaid` 渲染为图表（复用 ChatMarkdown 相同逻辑） |
| `admin/server.js` — `SYSTEM_PROMPT` | 新增"论文架构图解"章节 + 写作要求第 7 条"图表辅助" |

#### SYSTEM_PROMPT 新增内容

1. **新章节**（位于"与其他论文的关系"之前）：

```markdown
## 论文架构图解

用 Mermaid 流程图展示论文的核心架构或方法论流程。
要求：至少 1 个 Mermaid 图，使用 flowchart TD/LR，节点文字用中文。
```

2. **写作要求新增**：

```
7. **图表辅助**：核心架构用 Mermaid flowchart 图解，概念关系用 Mermaid graph 展示
```

#### 注意事项

- `MermaidBlock` 组件已存在于 `src/components/ai/MermaidBlock.tsx`，使用动态 `import("mermaid")` 按需加载
- 已有论文不包含 Mermaid 代码块，需在 Admin 后台重新生成才会有图表
- Mermaid 渲染失败时会 fallback 为代码块显示（MermaidBlock 内置了错误处理）

---

### Bug 修复：弹窗按钮被浏览器扩展拦截

**问题现象**：选中文字后弹窗出现，但点击任何按钮（引用到助手/解释一下/保存笔记）都没反应。

**根因**：用户安装的 Chrome 扩展（如 Chat-Memo 注入式侧边栏）在页面上覆盖了透明层，z-index 高于弹窗的 `z-50`（50），导致点击事件被扩展拦截而非传递到按钮。

**修复**：将弹窗 z-index 从 Tailwind `z-50` 改为内联样式 `zIndex: 2147483647`（CSS 最大值）。

```tsx
// SelectionQuote.tsx — 弹窗容器
style={{
  left: popup.x,
  top: popup.y,
  transform: "translate(-50%, -100%)",
  zIndex: 2147483647,  // 最大值，防止被浏览器扩展覆盖
}}
```

---

### Git 提交记录

| Commit | 说明 |
|--------|------|
| `ca20cb2` | feat: 选中文字自动提问 + 论文解读 Mermaid 图表支持 |
| `76595ad` | fix: 选中文字弹窗 z-index 提高到最大值，防止浏览器扩展覆盖层拦截点击事件 |

---

### 部署信息

- **服务器**：43.134.57.90（腾讯云轻量）
- **部署时间**：2026-03-02
- **部署步骤**：SCP 上传源文件 → `pm2 restart aipm-admin` → `npm run build` → `rsync` 到 nginx 静态目录

---

### 后续可优化项

1. **选中提问 UX 优化**
   - 自动提问时增加 loading 状态提示（如弹窗按钮变为 spinner 后再关闭）
   - 面板打开时自动滚动到引用区域，确保用户看到反馈

2. **Mermaid 图表**
   - 已有论文需要在 Admin 后台重新生成才会包含 Mermaid 图表
   - 可考虑批量重新生成所有论文解读
   - 图表样式可进一步优化（主题色、字体大小、移动端适配）

3. **浏览器兼容性**
   - 保存笔记的 toast 提示（1.5s）可能不够醒目，可考虑增加动画时长或改为更显眼的通知样式
   - 移动端触摸选中体验可进一步测试

4. **代码质量**
   - `RightAIPanel.tsx` 的 `useEffect` 依赖数组手动排除了部分依赖（eslint-disable），后续重构时可考虑用 `useCallback` 包装 `sendMessage` 并加入依赖

---

### 项目架构速查

```
src/
├── app/
│   ├── papers/[slug]/page.tsx    ← 论文详情页（使用 AppShell + MarkdownRenderer）
│   └── learn/[slug]/page.tsx     ← 课程详情页（使用 AppShell + MarkdownRenderer）
├── components/
│   ├── layout/
│   │   └── AppShell.tsx          ← 主布局（管理左侧栏 + 右侧AI面板 + SelectionQuote）
│   ├── content/
│   │   ├── SelectionQuote.tsx    ← 选中文字弹窗（引用/解释/保存笔记）
│   │   └── MarkdownRenderer.tsx  ← Markdown 渲染（含 Mermaid 支持）
│   └── ai/
│       ├── RightAIPanel.tsx      ← 右侧 AI 助手面板
│       ├── ChatMarkdown.tsx      ← 聊天消息 Markdown 渲染（含 Mermaid）
│       └── MermaidBlock.tsx      ← Mermaid 图表渲染组件（动态加载 mermaid 库）
admin/
└── server.js                     ← Admin 后台（含 SYSTEM_PROMPT 论文生成提示词）
```
