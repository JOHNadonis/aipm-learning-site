import { getAllPaperSlugs, getPaperBySlug, getAllPapers } from "@/lib/papers";
import { getAllLessons } from "@/lib/content";
import AppShell from "@/components/layout/AppShell";
import MarkdownRenderer from "@/components/content/MarkdownRenderer";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPaperCategoryColorClasses } from "@/lib/papers-config";

export async function generateStaticParams() {
  const slugs = getAllPaperSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const paper = getPaperBySlug(decodeURIComponent(slug));
  return {
    title: paper
      ? `${paper.title} · 论文解读 · AI PM 学习系统`
      : "论文未找到",
  };
}

const IMPORTANCE_LABELS: Record<string, { text: string; style: string }> = {
  "must-read": { text: "必读", style: "bg-red-100 text-red-700" },
  recommended: { text: "推荐", style: "bg-blue-100 text-blue-700" },
  optional: { text: "选读", style: "bg-gray-100 text-gray-600" },
};

export default async function PaperPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const paper = getPaperBySlug(decodedSlug);

  if (!paper) {
    notFound();
  }

  const allLessons = getAllLessons();
  const allPapers = getAllPapers();

  // Find prev/next in same category
  const sameCategoryPapers = allPapers.filter(
    (p) => p.category === paper.category
  );
  const currentIndex = sameCategoryPapers.findIndex(
    (p) => p.slug === decodedSlug
  );
  const prevPaper =
    currentIndex > 0 ? sameCategoryPapers[currentIndex - 1] : null;
  const nextPaper =
    currentIndex < sameCategoryPapers.length - 1
      ? sameCategoryPapers[currentIndex + 1]
      : null;

  const colors = getPaperCategoryColorClasses(paper.categoryColor);
  const imp =
    IMPORTANCE_LABELS[paper.importance] || IMPORTANCE_LABELS.recommended;

  return (
    <AppShell
      lessons={allLessons}
      lessonTitle={paper.title}
      moduleTitle="论文解读"
      lessonSlug={`paper-${paper.slug}`}
      moduleKey="papers"
      lessonContent={paper.content}
    >
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#86868b] mb-6">
          <Link
            href="/papers"
            className="hover:text-[#0071e3] transition-colors"
          >
            论文库
          </Link>
          <span>›</span>
          <span className="text-[#6e6e73]">{paper.categoryTitle}</span>
          <span>›</span>
          <span className="text-[#1d1d1f] font-medium truncate max-w-[200px]">
            {paper.title}
          </span>
        </div>

        {/* Paper meta header */}
        <div
          className={`mb-8 p-5 rounded-2xl border ${colors.cardBg} ${colors.cardBorder}`}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${imp.style}`}>
              {imp.text}
            </span>
            <span className={`text-xs px-1.5 py-0.5 rounded ${colors.badge} ${colors.badgeText}`}>
              {paper.categoryTitle}
            </span>
            <span className="text-xs text-[#86868b]">{paper.year}</span>
          </div>
          <div className="text-xs text-[#6e6e73] mt-1">{paper.authors}</div>
          {paper.oneLiner && (
            <div className="text-sm text-[#1d1d1f] mt-3 leading-relaxed font-medium">
              💡 {paper.oneLiner}
            </div>
          )}
        </div>

        {/* Content */}
        <article>
          <MarkdownRenderer content={paper.content} />
        </article>

        {/* Prev/Next navigation */}
        <div className="mt-12 pt-8 border-t border-gray-100 grid grid-cols-2 gap-4">
          {prevPaper ? (
            <Link
              href={`/papers/${prevPaper.slug}`}
              className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-[#0071e3] hover:bg-blue-50 transition-all"
            >
              <span className="text-[#86868b] group-hover:text-[#0071e3] text-lg">
                ←
              </span>
              <div>
                <div className="text-xs text-[#86868b] mb-0.5">上一篇</div>
                <div className="text-sm font-medium text-[#1d1d1f] group-hover:text-[#0071e3] line-clamp-2 leading-tight">
                  {prevPaper.title}
                </div>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {nextPaper ? (
            <Link
              href={`/papers/${nextPaper.slug}`}
              className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-[#0071e3] hover:bg-blue-50 transition-all text-right justify-end"
            >
              <div>
                <div className="text-xs text-[#86868b] mb-0.5">下一篇</div>
                <div className="text-sm font-medium text-[#1d1d1f] group-hover:text-[#0071e3] line-clamp-2 leading-tight">
                  {nextPaper.title}
                </div>
              </div>
              <span className="text-[#86868b] group-hover:text-[#0071e3] text-lg">
                →
              </span>
            </Link>
          ) : (
            <div />
          )}
        </div>

        {/* Back to papers list */}
        <div className="mt-6 text-center">
          <Link
            href="/papers"
            className="text-xs text-[#0071e3] hover:underline"
          >
            ← 返回论文库
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
