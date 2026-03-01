// Pure data config - no Node.js dependencies, safe to import in client components

export interface LessonMeta {
  slug: string;
  title: string;
  module: string;
  moduleTitle: string;
  moduleColor: string;
  order: number;
  filename: string;
}

export const MODULE_CONFIG: Record<
  string,
  { title: string; color: string; description: string }
> = {
  M1: {
    title: "AI 基础认知",
    color: "blue",
    description: "大模型原理 / Transformer / Prompt Engineering / 能力边界与幻觉",
  },
  M2: {
    title: "产品方法论",
    color: "indigo",
    description: "需求分析 / PRD 写作 / 用户研究 / 数据驱动决策 / 竞品分析",
  },
  M3: {
    title: "AI 产品设计",
    color: "purple",
    description: "AI 交互范式 / RAG 产品 / 多模态产品 / 对话式 UI / Copilot 模式",
  },
  M4: {
    title: "Agent 生态与前沿",
    color: "cyan",
    description: "Skills / Agent / Agent 集群 / MCP / OpenClaw / Claude Code SDK / Dify",
  },
  M5: {
    title: "技术理解力",
    color: "orange",
    description: "API 对接 / 模型选型 / 成本估算 / 评测体系 / Fine-tuning vs RAG",
  },
  M6: {
    title: "商业与落地",
    color: "green",
    description: "商业模式 / ROI 计算 / 合规伦理 / 行业案例拆解 / PMF 验证",
  },
  M7: {
    title: "前沿追踪",
    color: "red",
    description: "最新论文解读 / 开源项目分析 / 技术趋势 / AI 新闻动态",
  },
  M8: {
    title: "面试冲刺",
    color: "rose",
    description: "笔试题库 / 结构化面试 / 产品 Sense / 案例答辩 / 行业认知",
  },
};

export const MODULE_ICONS: Record<string, string> = {
  M1: "🧠", M2: "📐", M3: "🎨",
  M4: "🤖", M5: "🔧", M6: "💰",
  M7: "🔭", M8: "🎯",
};

export function getColorClasses(color: string): string {
  const map: Record<string, string> = {
    blue: "bg-blue-100 text-blue-700 border-blue-200",
    indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
    purple: "bg-purple-100 text-purple-700 border-purple-200",
    cyan: "bg-cyan-100 text-cyan-700 border-cyan-200",
    orange: "bg-orange-100 text-orange-700 border-orange-200",
    green: "bg-green-100 text-green-700 border-green-200",
    red: "bg-red-100 text-red-700 border-red-200",
    rose: "bg-rose-100 text-rose-700 border-rose-200",
  };
  return map[color] || map.blue;
}
