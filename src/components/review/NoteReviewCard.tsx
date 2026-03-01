"use client";

import { useState } from "react";
import { ReviewItem, EBBINGHAUS_INTERVALS } from "@/lib/review";
import { MODULE_CONFIG } from "@/lib/content-config";

interface NoteReviewCardProps {
  item: ReviewItem;
  noteContent?: string;
  onReviewed: () => void;
}

export default function NoteReviewCard({ item, noteContent, onReviewed }: NoteReviewCardProps) {
  const [expanded, setExpanded] = useState(false);

  const intervalLabel = EBBINGHAUS_INTERVALS[item.currentIntervalIndex];

  return (
    <div className="border border-gray-200 rounded-2xl p-4 transition-all">
      <div className="flex items-center gap-2 text-xs text-[#86868b] mb-2">
        <span>{item.type === "lesson" ? "📖" : "📝"}</span>
        <span className="font-medium text-[#6e6e73]">
          {MODULE_CONFIG[item.moduleKey]?.title}
        </span>
        <span>·</span>
        <span>第 {item.currentIntervalIndex + 1} 次复习</span>
        <span>·</span>
        <span>间隔 {intervalLabel} 天</span>
      </div>

      <div className="text-sm font-medium text-[#1d1d1f] mb-2">{item.title}</div>

      {/* Progress dots */}
      <div className="flex items-center gap-1.5 mb-3">
        {EBBINGHAUS_INTERVALS.map((interval, i) => (
          <div key={interval} className="flex items-center gap-1">
            <div
              className={`w-2 h-2 rounded-full ${
                i <= item.currentIntervalIndex
                  ? "bg-[#0071e3]"
                  : "bg-gray-200"
              }`}
            />
            <span className="text-[9px] text-[#86868b]">{interval}</span>
          </div>
        ))}
        <span className="text-[9px] text-[#86868b] ml-0.5">天</span>
      </div>

      {/* Note content (expandable) */}
      {noteContent && (
        <div
          onClick={() => setExpanded(!expanded)}
          className={`text-xs text-[#6e6e73] leading-relaxed whitespace-pre-wrap cursor-pointer bg-[#f5f5f7] rounded-xl p-3 mb-3 ${
            expanded ? "" : "line-clamp-3"
          }`}
        >
          {noteContent}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-2">
        {item.type === "lesson" && (
          <a
            href={`/learn/${item.targetId}`}
            className="text-xs text-[#0071e3] hover:underline"
          >
            去学习 →
          </a>
        )}
        <button
          onClick={onReviewed}
          className="text-xs font-medium text-white bg-[#0071e3] px-4 py-2 rounded-lg hover:bg-[#0077ed] transition-colors"
        >
          标记已复习 ✓
        </button>
      </div>
    </div>
  );
}
