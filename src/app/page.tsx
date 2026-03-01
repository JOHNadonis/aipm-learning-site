import { getAllLessons, getLessonsByModule, MODULE_CONFIG } from "@/lib/content";
import { getAllPapers, PAPER_CATEGORIES } from "@/lib/papers";
import AppShell from "@/components/layout/AppShell";
import ReviewBanner from "@/components/review/ReviewBanner";
import Link from "next/link";

const MODULE_ICONS: Record<string, string> = {
  M1: "🧠", M2: "📐", M3: "🎨", M4: "🤖",
  M5: "🔧", M6: "💰", M7: "🔭", M8: "🎯",
};

const BG_COLORS: Record<string, string> = {
  blue: "bg-blue-50 border-blue-100 hover:border-blue-300",
  indigo: "bg-indigo-50 border-indigo-100 hover:border-indigo-300",
  purple: "bg-purple-50 border-purple-100 hover:border-purple-300",
  cyan: "bg-cyan-50 border-cyan-100 hover:border-cyan-300",
  orange: "bg-orange-50 border-orange-100 hover:border-orange-300",
  green: "bg-green-50 border-green-100 hover:border-green-300",
  red: "bg-red-50 border-red-100 hover:border-red-300",
  rose: "bg-rose-50 border-rose-100 hover:border-rose-300",
};

const TEXT_COLORS: Record<string, string> = {
  blue: "text-blue-700", indigo: "text-indigo-700",
  purple: "text-purple-700", cyan: "text-cyan-700",
  orange: "text-orange-700", green: "text-green-700",
  red: "text-red-700", rose: "text-rose-700",
};

export default function HomePage() {
  const allLessons = getAllLessons();
  const allPapers = getAllPapers();
  const byModule = getLessonsByModule();

  return (
    <AppShell lessons={allLessons} lessonTitle="AI 产品经理学习系统" moduleTitle="课程概览">
      <div className="max-w-4xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-white text-xl font-bold shadow-sm">
              AI
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1d1d1f]">AI 产品经理学习系统</h1>
              <p className="text-sm text-[#6e6e73]">从基础认知到前沿实践，构建完整的 AI PM 知识体系</p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-6 text-sm text-[#6e6e73]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#6366f1] rounded-full" />
              {Object.keys(MODULE_CONFIG).length} 个模块
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              {allLessons.length} 节课程
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-purple-500 rounded-full" />
              4 个 AI 学习助教
            </span>
          </div>
        </div>

        {/* Info banner */}
        <div className="mb-8 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-3">
          <span className="text-xl mt-0.5">🚀</span>
          <div>
            <div className="text-sm font-semibold text-indigo-800 mb-1">持续追踪 AI 前沿动态</div>
            <div className="text-xs text-indigo-700 leading-relaxed">
              涵盖大模型 / Agent / Skills / MCP / RAG 等核心技术方向
              <br/>课程内容持续更新，紧跟最新论文和开源项目。
              <a href="https://nexar.site" target="_blank" rel="noopener noreferrer"
                 className="inline-flex items-center gap-1 ml-1 text-indigo-600 hover:underline font-medium">
                AI 新闻动态 →
              </a>
            </div>
          </div>
        </div>

        {/* Review banner */}
        <ReviewBanner />

        {/* Module cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(MODULE_CONFIG).map(([moduleKey, moduleConf]) => {
            const lessons = byModule[moduleKey] || [];
            const firstLesson = lessons[0];

            return (
              <div
                key={moduleKey}
                className={`rounded-2xl border p-5 transition-all ${BG_COLORS[moduleConf.color]}`}
              >
                {/* Module header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{MODULE_ICONS[moduleKey]}</span>
                    <div>
                      <div className={`text-xs font-bold uppercase tracking-wider ${TEXT_COLORS[moduleConf.color]}`}>
                        {moduleKey}
                      </div>
                      <div className="text-base font-semibold text-[#1d1d1f]">
                        {moduleConf.title}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-[#86868b] bg-white/70 px-2 py-0.5 rounded-full">
                    {lessons.length} 节
                  </span>
                </div>

                <p className="text-xs text-[#6e6e73] mb-4 leading-relaxed">
                  {moduleConf.description}
                </p>

                {/* Lesson list */}
                <div className="space-y-1.5 mb-4">
                  {lessons.slice(0, 3).map((lesson) => (
                    <Link
                      key={lesson.slug}
                      href={`/learn/${lesson.slug}`}
                      className="flex items-center gap-2 text-xs text-[#1d1d1f] hover:text-[#6366f1] transition-colors group"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${TEXT_COLORS[moduleConf.color].replace("text-", "bg-")}`} />
                      <span className="group-hover:underline truncate">
                        {lesson.title.replace(/^#\s*/, "")}
                      </span>
                    </Link>
                  ))}
                  {lessons.length > 3 && (
                    <div className="text-xs text-[#86868b] pl-3.5">
                      + {lessons.length - 3} 节更多内容
                    </div>
                  )}
                </div>

                {/* Start button */}
                {firstLesson && (
                  <Link
                    href={`/learn/${firstLesson.slug}`}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white/80 hover:bg-white transition-colors ${TEXT_COLORS[moduleConf.color]}`}
                  >
                    开始学习 →
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Papers section */}
        {allPapers.length > 0 && (
          <div className="mt-8">
            <Link
              href="/papers"
              className="block rounded-2xl border bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100 hover:border-amber-300 p-5 transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">📄</span>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-600">
                      论文库
                    </div>
                    <div className="text-base font-semibold text-[#1d1d1f]">
                      经典论文解读
                    </div>
                  </div>
                </div>
                <span className="text-xs text-[#86868b] bg-white/70 px-2 py-0.5 rounded-full">
                  {allPapers.length} 篇 · {Object.keys(PAPER_CATEGORIES).length} 领域
                </span>
              </div>
              <p className="text-xs text-[#6e6e73] mb-3 leading-relaxed">
                AI PM 必读论文，面试导向深度解读。覆盖 Transformer / RAG / RLHF / Agent 等核心方向。
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 group-hover:text-[#0071e3] transition-colors">
                开始阅读 →
              </span>
            </Link>
          </div>
        )}

        {/* AI Assistants info */}
        <div className="mt-8 p-5 bg-[#f5f5f7] rounded-2xl">
          <h2 className="text-base font-semibold text-[#1d1d1f] mb-3 flex items-center gap-2">
            <span>🤖</span> AI 学习助教
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: "🎓", name: "2σ苏格拉底导师", desc: "主动提问，根据回答校准难度" },
              { icon: "📝", name: "闭卷考官", desc: "出题→等答→评分→讲解" },
              { icon: "💼", name: "面试教练", desc: "STAR法则，模拟AI PM面试" },
              { icon: "💡", name: "概念解析师", desc: "生活类比，从零解释技术概念" },
            ].map((t) => (
              <div key={t.name} className="flex items-start gap-2 bg-white rounded-xl p-3">
                <span className="text-lg">{t.icon}</span>
                <div>
                  <div className="text-xs font-semibold text-[#1d1d1f]">{t.name}</div>
                  <div className="text-xs text-[#6e6e73] leading-relaxed">{t.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#86868b] mt-3">
            点击右侧 🤖 按钮或侧边栏按钮打开 AI 助手 · 需先在
            <Link href="/settings" className="text-[#6366f1] hover:underline mx-1">设置</Link>
            页面配置 API Key
          </p>
        </div>
      </div>
    </AppShell>
  );
}
