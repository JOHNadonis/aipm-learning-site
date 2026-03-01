import { getAllSlugs, getLessonBySlug, getAllLessons } from "@/lib/content";
import AppShell from "@/components/layout/AppShell";
import MarkdownRenderer from "@/components/content/MarkdownRenderer";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateStaticParams() {
  const slugs = getAllSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lesson = getLessonBySlug(decodeURIComponent(slug));
  return {
    title: lesson ? `${lesson.title} · 智算弱电学习系统` : "课程未找到",
  };
}

export default async function LearnPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const lesson = getLessonBySlug(decodedSlug);

  if (!lesson) {
    notFound();
  }

  const allLessons = getAllLessons();
  const currentIndex = allLessons.findIndex((l) => l.slug === decodedSlug);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  return (
    <AppShell
      lessons={allLessons}
      lessonTitle={lesson.title}
      moduleTitle={lesson.moduleTitle}
      lessonSlug={lesson.slug}
      moduleKey={lesson.module}
      lessonContent={lesson.content}
    >
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#86868b] mb-6">
          <Link href="/" className="hover:text-[#0071e3] transition-colors">
            课程概览
          </Link>
          <span>›</span>
          <span className="text-[#6e6e73]">{lesson.moduleTitle}</span>
          <span>›</span>
          <span className="text-[#1d1d1f] font-medium truncate max-w-[200px]">
            {lesson.title.replace(/^#\s*/, "")}
          </span>
        </div>

        {/* Content */}
        <article>
          <MarkdownRenderer content={lesson.content} />
        </article>

        {/* Prev/Next navigation */}
        <div className="mt-12 pt-8 border-t border-gray-100 grid grid-cols-2 gap-4">
          {prevLesson ? (
            <Link
              href={`/learn/${prevLesson.slug}`}
              className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-[#0071e3] hover:bg-blue-50 transition-all"
            >
              <span className="text-[#86868b] group-hover:text-[#0071e3] text-lg">←</span>
              <div>
                <div className="text-xs text-[#86868b] mb-0.5">上一节</div>
                <div className="text-sm font-medium text-[#1d1d1f] group-hover:text-[#0071e3] line-clamp-2 leading-tight">
                  {prevLesson.title.replace(/^#\s*/, "")}
                </div>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {nextLesson ? (
            <Link
              href={`/learn/${nextLesson.slug}`}
              className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-[#0071e3] hover:bg-blue-50 transition-all text-right justify-end"
            >
              <div>
                <div className="text-xs text-[#86868b] mb-0.5">下一节</div>
                <div className="text-sm font-medium text-[#1d1d1f] group-hover:text-[#0071e3] line-clamp-2 leading-tight">
                  {nextLesson.title.replace(/^#\s*/, "")}
                </div>
              </div>
              <span className="text-[#86868b] group-hover:text-[#0071e3] text-lg">→</span>
            </Link>
          ) : (
            <div />
          )}
        </div>
      </div>
    </AppShell>
  );
}
