import { getAllPapers, getPapersByCategory, PAPER_CATEGORIES } from "@/lib/papers";
import { getAllLessons } from "@/lib/content";
import AppShell from "@/components/layout/AppShell";
import Link from "next/link";
import { getPaperCategoryColorClasses } from "@/lib/papers-config";

const IMPORTANCE_LABELS: Record<string, { text: string; style: string }> = {
  "must-read": { text: "必读", style: "bg-red-100 text-red-700" },
  recommended: { text: "推荐", style: "bg-blue-100 text-blue-700" },
  optional: { text: "选读", style: "bg-gray-100 text-gray-600" },
};

export default function PapersPage() {
  const allLessons = getAllLessons();
  const allPapers = getAllPapers();
  const byCategory = getPapersByCategory();

  return (
    <AppShell lessons={allLessons} lessonTitle="经典论文解读" moduleTitle="论文库">
      <div className="max-w-4xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#f59e0b] to-[#ef4444] flex items-center justify-center text-white text-xl shadow-sm">
              📄
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1d1d1f]">经典论文解读</h1>
              <p className="text-sm text-[#6e6e73]">
                AI 产品经理必读论文，面试导向深度解读
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-6 text-sm text-[#6e6e73]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#f59e0b] rounded-full" />
              {Object.keys(PAPER_CATEGORIES).length} 个领域
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-red-500 rounded-full" />
              {allPapers.filter((p) => p.importance === "must-read").length} 篇必读
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-blue-500 rounded-full" />
              {allPapers.length} 篇论文
            </span>
          </div>
        </div>

        {/* Guide banner */}
        <div className="mb-8 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
          <span className="text-xl mt-0.5">💡</span>
          <div>
            <div className="text-sm font-semibold text-amber-800 mb-1">
              阅读指南
            </div>
            <div className="text-xs text-amber-700 leading-relaxed">
              每篇解读都围绕「理解 → 复述 → 面试」三个层次展开。
              <strong>必读</strong> 标记的论文是面试高频考点，建议优先阅读。
              <br />
              右侧 AI 助手可以帮你进一步理解论文概念，随时提问。
            </div>
          </div>
        </div>

        {/* Category sections */}
        <div className="space-y-8">
          {Object.entries(PAPER_CATEGORIES).map(([catKey, catConf]) => {
            const papers = byCategory[catKey] || [];
            const colors = getPaperCategoryColorClasses(catConf.color);
            if (papers.length === 0) return null;

            return (
              <div key={catKey}>
                {/* Category header */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-2xl">{catConf.icon}</span>
                  <div>
                    <h2 className={`text-lg font-bold ${colors.headerText}`}>
                      {catConf.title}
                    </h2>
                    <p className="text-xs text-[#6e6e73]">
                      {catConf.description}
                    </p>
                  </div>
                  <span
                    className={`ml-auto text-xs px-2 py-0.5 rounded-full ${colors.badge} ${colors.badgeText}`}
                  >
                    {papers.length} 篇
                  </span>
                </div>

                {/* Paper cards */}
                <div className="space-y-2">
                  {papers.map((paper) => {
                    const imp = IMPORTANCE_LABELS[paper.importance] || IMPORTANCE_LABELS.recommended;
                    return (
                      <Link
                        key={paper.slug}
                        href={`/papers/${paper.slug}`}
                        className={`block p-4 rounded-xl border transition-all ${colors.cardBg} ${colors.cardBorder} ${colors.cardHover} group`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`text-xs px-1.5 py-0.5 rounded font-medium ${imp.style}`}
                              >
                                {imp.text}
                              </span>
                              <span className="text-xs text-[#86868b]">
                                {paper.year}
                              </span>
                            </div>
                            <div className="text-sm font-semibold text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors mb-1">
                              {paper.title}
                            </div>
                            <div className="text-xs text-[#6e6e73] mb-1">
                              {paper.authors}
                            </div>
                            {paper.oneLiner && (
                              <div className="text-xs text-[#86868b] leading-relaxed">
                                {paper.oneLiner}
                              </div>
                            )}
                          </div>
                          <span className="text-[#86868b] group-hover:text-[#0071e3] text-sm mt-1 flex-shrink-0">
                            →
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Generate hint for admin */}
        <div className="mt-12 p-5 bg-[#f5f5f7] rounded-2xl">
          <h2 className="text-base font-semibold text-[#1d1d1f] mb-2 flex items-center gap-2">
            <span>🔧</span> 管理员工具
          </h2>
          <p className="text-xs text-[#6e6e73] mb-3 leading-relaxed">
            使用 AI 自动生成新论文的解读内容，上传论文 PDF 链接或粘贴摘要即可。
          </p>
          <Link
            href="/papers/generate"
            className="inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-lg bg-[#1d1d1f] text-white hover:bg-[#333] transition-colors"
          >
            生成论文解读 →
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
