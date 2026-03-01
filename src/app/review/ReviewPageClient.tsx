"use client";

import { useState, useEffect, useMemo } from "react";
import {
  getAllReviewItems,
  getDueReviewItems,
  markReviewed,
  ReviewItem,
  EBBINGHAUS_INTERVALS,
} from "@/lib/review";
import { getAllNotes } from "@/lib/notes";
import NoteReviewCard from "@/components/review/NoteReviewCard";

type TabKey = "due" | "all" | "completed";

export default function ReviewPageClient() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [tab, setTab] = useState<TabKey>("due");
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  const refresh = () => {
    setItems(getAllReviewItems());
    const notes = getAllNotes();
    const map: Record<string, string> = {};
    notes.forEach((n) => {
      map[n.id] = n.content;
    });
    setNoteMap(map);
  };

  useEffect(() => {
    refresh();
  }, []);

  const dueItems = useMemo(
    () => getDueReviewItems(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items]
  );

  const activeItems = useMemo(
    () => items.filter((i) => !i.completed),
    [items]
  );

  const completedItems = useMemo(
    () => items.filter((i) => i.completed),
    [items]
  );

  const displayItems = useMemo(() => {
    switch (tab) {
      case "due":
        return dueItems;
      case "all":
        return activeItems;
      case "completed":
        return completedItems;
    }
  }, [tab, dueItems, activeItems, completedItems]);

  const handleReview = (id: string) => {
    const result = markReviewed(id);
    refresh();
    if (result?.completed) {
      // Could show a toast here
    }
  };

  const dueCount = dueItems.length;
  const completedCount = completedItems.length;
  const activeCount = activeItems.length;

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: "due", label: "今日待复习", count: dueCount },
    { key: "all", label: "全部计划", count: activeCount },
    { key: "completed", label: "已完成", count: completedCount },
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#1d1d1f] flex items-center gap-2">
          📋 复习计划
        </h1>
        <p className="text-xs text-[#86868b] mt-1">
          今日待复习: {dueCount} · 进行中: {activeCount} · 已完成: {completedCount}
        </p>
      </div>

      {/* Ebbinghaus info */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-2xl">
        <div className="text-xs text-blue-800 font-medium mb-1">艾宾浩斯遗忘曲线</div>
        <div className="text-xs text-blue-700 leading-relaxed">
          按照科学的间隔重复法，在学习后第{" "}
          {EBBINGHAUS_INTERVALS.join("、")} 天分别复习，
          将知识从短期记忆转化为长期记忆。
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 bg-[#f5f5f7] rounded-xl p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 text-xs font-medium py-2 px-3 rounded-lg transition-colors ${
              tab === t.key
                ? "bg-white text-[#1d1d1f] shadow-sm"
                : "text-[#6e6e73] hover:text-[#1d1d1f]"
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span
                className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${
                  tab === t.key
                    ? "bg-[#0071e3] text-white"
                    : "bg-gray-200 text-[#6e6e73]"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Items */}
      {displayItems.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-4">
            {tab === "due" ? "🎉" : tab === "completed" ? "📊" : "📋"}
          </div>
          <div className="text-sm text-[#6e6e73]">
            {tab === "due"
              ? "今日复习已全部完成！"
              : tab === "completed"
              ? "暂无已完成的复习计划"
              : "暂无复习计划，开始学习课程后自动生成"}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {displayItems.map((item) => (
            <NoteReviewCard
              key={item.id}
              item={item}
              noteContent={item.type === "note" ? noteMap[item.targetId] : undefined}
              onReviewed={() => handleReview(item.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
