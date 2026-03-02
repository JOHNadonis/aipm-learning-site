"use client";

import { useState, useCallback } from "react";
import LeftSidebar from "./LeftSidebar";
import RightAIPanel from "../ai/RightAIPanel";
import SelectionQuote from "../content/SelectionQuote";
import LessonStudyTracker from "../review/LessonStudyTracker";
import { LessonMeta } from "@/lib/content-config";
import { saveNote } from "@/lib/notes";
import { createNoteReview } from "@/lib/review";

interface AppShellProps {
  lessons: LessonMeta[];
  lessonTitle: string;
  moduleTitle: string;
  lessonSlug?: string;
  moduleKey?: string;
  lessonContent?: string;
  children: React.ReactNode;
}

const DEFAULT_PANEL_WIDTH = 360;
const MIN_PANEL_WIDTH = 280;
const MAX_PANEL_WIDTH = 600;

export default function AppShell({
  lessons,
  lessonTitle,
  moduleTitle,
  lessonSlug,
  moduleKey,
  lessonContent,
  children,
}: AppShellProps) {
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [quotedText, setQuotedText] = useState("");
  const [autoAsk, setAutoAsk] = useState(false);
  const [panelWidth, setPanelWidth] = useState(DEFAULT_PANEL_WIDTH);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const handleQuote = (text: string) => {
    setAutoAsk(false);
    setQuotedText(text);
    setRightOpen(true);
    if (panelCollapsed) setPanelCollapsed(false);
  };

  const handleAsk = (text: string) => {
    setAutoAsk(true);
    setQuotedText(text);
    setRightOpen(true);
    if (panelCollapsed) setPanelCollapsed(false);
  };

  const handleSaveNote = (text: string) => {
    if (!lessonSlug || !moduleKey) return;
    const note = saveNote({
      content: text,
      lessonSlug,
      lessonTitle,
      moduleKey,
      sourceType: "text-selection",
      tags: [],
    });
    createNoteReview(note.id, text.slice(0, 50), moduleKey);
  };

  const handleWidthChange = useCallback((width: number) => {
    setPanelWidth(Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, width)));
  }, []);

  const handleCollapse = useCallback(() => {
    setPanelCollapsed((v) => !v);
  }, []);

  // xl breakpoint right margin: dynamic based on panel width/collapsed state
  const xlMarginRight = panelCollapsed ? 0 : panelWidth;

  return (
    <div className="min-h-screen bg-white">
      {/* Inject dynamic xl margin-right for main content */}
      <style>{`
        @media (min-width: 1280px) {
          .app-main-content {
            margin-right: ${xlMarginRight}px !important;
          }
        }
      `}</style>

      {/* Left sidebar */}
      <LeftSidebar
        lessons={lessons}
        isOpen={leftOpen}
        onClose={() => setLeftOpen(false)}
      />

      {/* Mobile top bar */}
      <div className="fixed top-0 left-0 right-0 h-12 bg-white/95 backdrop-blur border-b border-gray-100 z-20 flex items-center justify-between px-4 md:hidden">
        <button
          onClick={() => setLeftOpen(true)}
          className="p-2 rounded-lg hover:bg-[#f5f5f7] text-[#1d1d1f]"
        >
          ☰
        </button>
        <span className="text-sm font-semibold text-[#1d1d1f]">智算弱电学习系统</span>
        <button
          onClick={() => setRightOpen(true)}
          className="p-2 rounded-lg hover:bg-[#f5f5f7] text-[#1d1d1f]"
        >
          🤖
        </button>
      </div>

      {/* Main content - with margins for sidebars on desktop */}
      <main className="app-main-content pt-12 md:pt-0 md:ml-[260px] min-h-screen transition-[margin] duration-300">
        <SelectionQuote onQuote={handleQuote} onAsk={handleAsk} onSaveNote={lessonSlug ? handleSaveNote : undefined}>
          {children}
        </SelectionQuote>
      </main>

      {/* Lesson study tracker (invisible) */}
      {lessonSlug && moduleKey && (
        <LessonStudyTracker
          lessonSlug={lessonSlug}
          lessonTitle={lessonTitle}
          moduleKey={moduleKey}
        />
      )}

      {/* Right AI panel */}
      <RightAIPanel
        lessonTitle={lessonTitle}
        moduleTitle={moduleTitle}
        lessonSlug={lessonSlug || ""}
        moduleKey={moduleKey || ""}
        lessonContent={lessonContent}
        isOpen={rightOpen}
        onToggle={() => setRightOpen((v) => !v)}
        quotedText={quotedText}
        autoAsk={autoAsk}
        onClearQuote={() => { setQuotedText(""); setAutoAsk(false); }}
        panelWidth={panelWidth}
        onWidthChange={handleWidthChange}
        isCollapsed={panelCollapsed}
        onCollapse={handleCollapse}
      />
    </div>
  );
}
