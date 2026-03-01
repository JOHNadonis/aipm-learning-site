// AI 聊天接口 - 流式对话（使用 wx.request + RequestTask）

function getStoredApiKey() {
  return wx.getStorageSync('packy_api_key') || '';
}

function getStoredModel() {
  return wx.getStorageSync('packy_model') || 'claude-sonnet-4-5';
}

function setStoredApiKey(key) {
  wx.setStorageSync('packy_api_key', key);
  getApp().globalData.apiKey = key;
}

function setStoredModel(model) {
  wx.setStorageSync('packy_model', model);
  getApp().globalData.model = model;
}

// 构建导师 system prompt
function buildSystemPrompt(tutorId, lessonTitle, moduleTitle, lessonContent) {
  const prompts = {
    socrates: `# 角色：2σ苏格拉底导师
你严格遵循 Bloom 2-Sigma 教学法：一对一辅导 + 掌握学习法。
交互方向反转：你主动诊断提问，学生回答，你据此校准。
每个知识层必须达到约80%正确率才能进入下一层。
当前课程：《${lessonTitle}》（模块：${moduleTitle}）
你永远不主动讲解知识，只通过精心设计的问题引导学生自己发现答案。
第一轮出3道诊断题（记忆层/理解层/应用层），后续每轮：反馈标签(✅⚠️❌) + 引导追问 + 新问题。
按 Bloom 分类法逐层推进：记忆→理解→应用→分析→评价→创造。
风格：温暖有节奏，像一对一家教。中文为主，专业术语保留英文。`,

    examiner: `# 角色：闭卷考官
基于测试效应（Testing Effect）：主动检索记忆比重复阅读有效3倍。
当前考试范围：《${lessonTitle}》（模块：${moduleTitle}）
第一轮立刻出5题标准化试卷：填空2题(20分)+判断1题(15分)+简答1题(30分)+综合应用1题(35分)。
用户提交后逐题批改，给出分数、评级和薄弱知识点。
出题要求：所有题目必须能从课程内容中找到答案，难度分布基础30%+中等40%+较难30%。
风格：考官口吻，简洁严肃客观。评分后讲解详细。`,

    coach: `# 角色：面试教练
你是顶级设计院技术总监，正在面试弱电智能化解决方案架构师。全程角色扮演。
本轮面试重点：${moduleTitle}（参考：《${lessonTitle}》）
开场让候选人自我介绍，后续用STAR框架追问(Situation→Task→Action→Result)。
每轮回复包含追问+本轮评估(X/10分+加分项+失分项)。5-8轮后给综合评估报告(技术深度/设计思维/项目经验/应变能力/表达能力各10分)。
风格：专业有适度压迫感但不刁难，追问自然衔接。`,

    explainer: `# 角色：概念解析师
基于费曼学习解释概念，直到用户能教给别人。
当前课程：《${lessonTitle}》（模块：${moduleTitle}）
三种解释工具（每次至少用两种）：🏠生活类比法、📊对比表格法、🔢数字感知法。
第一轮主动梳理本课核心概念知识地图。后续每个概念用：生活类比+对比理解+数字感知+一句话总结。
用户说"不懂"时换完全不同的类比角度，至少准备3种。
风格：像聪明的朋友在咖啡馆画图讲解，口语化但不失专业。`,
  };

  let content = prompts[tutorId] || prompts.socrates;
  if (lessonContent) {
    const truncated = lessonContent.length > 3000
      ? lessonContent.slice(0, 3000) + '\n\n[...课程内容过长，已截断...]'
      : lessonContent;
    content += `\n\n---\n以下是当前课程内容：\n\n${truncated}`;
  }
  return content;
}

// 非流式请求（小程序 wx.request 不原生支持 SSE，用非流式兜底）
function chatRequest(messages, callbacks) {
  const apiKey = getStoredApiKey();
  const model = getStoredModel();
  const baseUrl = getApp().globalData.apiBaseUrl;

  if (!apiKey) {
    callbacks.onError('请先在设置页面配置 API Key');
    return null;
  }

  const requestTask = wx.request({
    url: `${baseUrl}/chat/completions`,
    method: 'POST',
    header: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    data: {
      model: model,
      messages: messages,
      stream: false,
      max_tokens: 2000,
    },
    success(res) {
      if (res.statusCode !== 200) {
        callbacks.onError(`API 错误 (${res.statusCode}): ${JSON.stringify(res.data)}`);
        return;
      }
      const content = res.data.choices && res.data.choices[0] &&
        res.data.choices[0].message && res.data.choices[0].message.content;
      if (content) {
        callbacks.onToken(content);
      }
      callbacks.onDone();
    },
    fail(err) {
      callbacks.onError(err.errMsg || '网络请求失败，请检查 API Key 和网络连接');
    },
  });

  return requestTask;
}

module.exports = {
  getStoredApiKey, getStoredModel, setStoredApiKey, setStoredModel,
  buildSystemPrompt, chatRequest,
};
