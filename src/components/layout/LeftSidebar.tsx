"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LessonMeta, MODULE_CONFIG } from "@/lib/content-config";
import ReviewBadge from "@/components/review/ReviewBadge";

interface LeftSidebarProps {
  lessons: LessonMeta[];
  isOpen: boolean;
  onClose: () => void;
}

const MODULE_ICONS: Record<string, string> = {
  M1: "🧠", M2: "📐", M3: "🎨", M4: "🤖",
  M5: "🔧", M6: "💰", M7: "🔭", M8: "🎯",
};

const ACTIVE_COLORS: Record<string, string> = {
  blue: "bg-blue-50 text-blue-700 border-l-2 border-blue-500",
  indigo: "bg-indigo-50 text-indigo-700 border-l-2 border-indigo-500",
  purple: "bg-purple-50 text-purple-700 border-l-2 border-purple-500",
  cyan: "bg-cyan-50 text-cyan-700 border-l-2 border-cyan-500",
  orange: "bg-orange-50 text-orange-700 border-l-2 border-orange-500",
  green: "bg-green-50 text-green-700 border-l-2 border-green-500",
  red: "bg-red-50 text-red-700 border-l-2 border-red-500",
  rose: "bg-rose-50 text-rose-700 border-l-2 border-rose-500",
};

const HEADER_COLORS: Record<string, string> = {
  blue: "text-blue-600",
  indigo: "text-indigo-600",
  purple: "text-purple-600",
  cyan: "text-cyan-600",
  orange: "text-orange-600",
  green: "text-green-600",
  red: "text-red-600",
  rose: "text-rose-600",
};

export default function LeftSidebar({ lessons, isOpen, onClose }: LeftSidebarProps) {
  const pathname = usePathname();
  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    new Set(Object.keys(MODULE_CONFIG))
  );

  // Group lessons by module
  const grouped = lessons.reduce<Record<string, LessonMeta[]>>((acc, lesson) => {
    if (!acc[lesson.module]) acc[lesson.module] = [];
    acc[lesson.module].push(lesson);
    return acc;
  }, {});

  const toggleModule = (module: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(module)) next.delete(module);
      else next.add(module);
      return next;
    });
  };

  const currentSlug = pathname.startsWith("/learn/")
    ? decodeURIComponent(pathname.replace("/learn/", "").replace(/\/$/, ""))
    : null;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full bg-white border-r border-gray-100 z-40
          w-[260px] flex flex-col
          sidebar-transition
          ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Logo / Title */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <Link href="/" className="flex items-center gap-2 group" onClick={onClose}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-white text-sm font-bold">
              AI
            </div>
            <div>
              <div className="text-sm font-semibold text-[#1d1d1f] leading-tight">AI 产品经理</div>
              <div className="text-xs text-[#6e6e73]">学习系统</div>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="md:hidden p-1 rounded-lg hover:bg-gray-100 text-[#86868b]"
          >
            ✕
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2">
          {/* Home link */}
          <Link
            href="/"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-2 transition-colors
              ${pathname === "/"
                ? "bg-[#f5f5f7] text-[#1d1d1f] font-medium"
                : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
              }`}
          >
            <span>🏠</span>
            <span>课程概览</span>
          </Link>

          {/* Review & Notes links */}
          <Link
            href="/review"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-1 transition-colors
              ${pathname === "/review"
                ? "bg-[#f5f5f7] text-[#1d1d1f] font-medium"
                : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
              }`}
          >
            <span>🔔</span>
            <span>复习计划</span>
            <ReviewBadge />
          </Link>
          <Link
            href="/notes"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-2 transition-colors
              ${pathname === "/notes"
                ? "bg-[#f5f5f7] text-[#1d1d1f] font-medium"
                : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
              }`}
          >
            <span>📝</span>
            <span>我的笔记</span>
          </Link>

          {/* Papers link */}
          <Link
            href="/papers"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-1 transition-colors
              ${pathname.startsWith("/papers")
                ? "bg-[#f5f5f7] text-[#1d1d1f] font-medium"
                : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
              }`}
          >
            <span>📄</span>
            <span>经典论文</span>
          </Link>

          {/* News link */}
          <a
            href="https://nexar.site"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-2 transition-colors text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
          >
            <span>📡</span>
            <span>AI 新闻动态</span>
            <span className="text-xs text-[#86868b]">↗</span>
          </a>

          {/* Module groups */}
          {Object.entries(MODULE_CONFIG).map(([moduleKey, moduleConf]) => {
            const moduleLessons = grouped[moduleKey] || [];
            const isExpanded = expandedModules.has(moduleKey);
            const hasActive = moduleLessons.some((l) => l.slug === currentSlug);

            return (
              <div key={moduleKey} className="mb-1">
                {/* Module header */}
                <button
                  onClick={() => toggleModule(moduleKey)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors
                    ${hasActive
                      ? HEADER_COLORS[moduleConf.color]
                      : "text-[#86868b] hover:text-[#1d1d1f]"
                    } hover:bg-[#f5f5f7]`}
                >
                  <span className="flex items-center gap-2">
                    <span>{MODULE_ICONS[moduleKey]}</span>
                    <span>{moduleKey} · {moduleConf.title}</span>
                  </span>
                  <span className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}>
                    ▾
                  </span>
                </button>

                {/* Lessons */}
                {isExpanded && (
                  <div className="mt-0.5 ml-2">
                    {moduleLessons.map((lesson) => {
                      const isActive = lesson.slug === currentSlug;
                      return (
                        <Link
                          key={lesson.slug}
                          href={`/learn/${lesson.slug}`}
                          onClick={onClose}
                          className={`block px-3 py-1.5 rounded-lg text-xs transition-colors leading-snug
                            ${isActive
                              ? ACTIVE_COLORS[lesson.moduleColor]
                              : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
                            }`}
                        >
                          {lesson.title.replace(/^#\s*/, "")}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Settings link */}
        <div className="px-3 py-3 border-t border-gray-100">
          <Link
            href="/settings"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors
              ${pathname === "/settings"
                ? "bg-[#f5f5f7] text-[#1d1d1f] font-medium"
                : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
              }`}
          >
            <span>⚙️</span>
            <span>设置 AI 助手</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
