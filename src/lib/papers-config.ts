// Papers module configuration - safe to import in client components

export interface PaperMeta {
  slug: string;
  title: string;
  authors: string;
  year: number;
  category: string;
  categoryTitle: string;
  categoryColor: string;
  importance: "must-read" | "recommended" | "optional";
  oneLiner: string; // 一句话概括论文价值
  filename: string;
  order: number;
}

export interface PaperCategory {
  title: string;
  color: string;
  icon: string;
  description: string;
}

export const PAPER_CATEGORIES: Record<string, PaperCategory> = {
  foundation: {
    title: "基础认知层",
    color: "blue",
    icon: "🧬",
    description: "理解当前 AI 的能力从何而来，这是做产品决策的地基",
  },
  product: {
    title: "产品设计层",
    color: "purple",
    icon: "🛠️",
    description: "把 AI 能力变成产品的关键架构和范式",
  },
  evaluation: {
    title: "评估与质量层",
    color: "amber",
    icon: "📊",
    description: "如何衡量 AI 产品好不好，建立质量标准",
  },
  safety: {
    title: "安全与伦理层",
    color: "red",
    icon: "🛡️",
    description: "AI 产品的红线，不可忽视的风险与责任",
  },
  frontier: {
    title: "前沿趋势层",
    color: "emerald",
    icon: "🔭",
    description: "看清 AI 的发展方向，提前布局产品策略",
  },
};

export const PAPER_CATEGORY_COLORS: Record<string, {
  bg: string;
  text: string;
  border: string;
  activeBg: string;
  activeText: string;
  activeBorder: string;
  headerText: string;
  dot: string;
  cardBg: string;
  cardBorder: string;
  cardHover: string;
  badge: string;
  badgeText: string;
}> = {
  blue: {
    bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200",
    activeBg: "bg-blue-50", activeText: "text-blue-700", activeBorder: "border-l-2 border-blue-500",
    headerText: "text-blue-600", dot: "bg-blue-500",
    cardBg: "bg-blue-50", cardBorder: "border-blue-100", cardHover: "hover:border-blue-300",
    badge: "bg-blue-100", badgeText: "text-blue-700",
  },
  purple: {
    bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200",
    activeBg: "bg-purple-50", activeText: "text-purple-700", activeBorder: "border-l-2 border-purple-500",
    headerText: "text-purple-600", dot: "bg-purple-500",
    cardBg: "bg-purple-50", cardBorder: "border-purple-100", cardHover: "hover:border-purple-300",
    badge: "bg-purple-100", badgeText: "text-purple-700",
  },
  amber: {
    bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200",
    activeBg: "bg-amber-50", activeText: "text-amber-700", activeBorder: "border-l-2 border-amber-500",
    headerText: "text-amber-600", dot: "bg-amber-500",
    cardBg: "bg-amber-50", cardBorder: "border-amber-100", cardHover: "hover:border-amber-300",
    badge: "bg-amber-100", badgeText: "text-amber-700",
  },
  red: {
    bg: "bg-red-50", text: "text-red-700", border: "border-red-200",
    activeBg: "bg-red-50", activeText: "text-red-700", activeBorder: "border-l-2 border-red-500",
    headerText: "text-red-600", dot: "bg-red-500",
    cardBg: "bg-red-50", cardBorder: "border-red-100", cardHover: "hover:border-red-300",
    badge: "bg-red-100", badgeText: "text-red-700",
  },
  emerald: {
    bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200",
    activeBg: "bg-emerald-50", activeText: "text-emerald-700", activeBorder: "border-l-2 border-emerald-500",
    headerText: "text-emerald-600", dot: "bg-emerald-500",
    cardBg: "bg-emerald-50", cardBorder: "border-emerald-100", cardHover: "hover:border-emerald-300",
    badge: "bg-emerald-100", badgeText: "text-emerald-700",
  },
};

export function getPaperCategoryColorClasses(color: string) {
  return PAPER_CATEGORY_COLORS[color] || PAPER_CATEGORY_COLORS.blue;
}
