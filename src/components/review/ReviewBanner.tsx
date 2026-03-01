"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getDueReviewItems, ReviewItem } from "@/lib/review";
import { MODULE_CONFIG } from "@/lib/content-config";

export default function ReviewBanner() {
  const [dueItems, setDueItems] = useState<ReviewItem[]>([]);

  useEffect(() => {
    setDueItems(getDueReviewItems());
  }, []);

  if (dueItems.length === 0) return null;

  const lessonCount = dueItems.filter((i) => i.type === "lesson").length;
  const noteCount = dueItems.filter((i) => i.type === "note").length;

  return (
    <div className="mb-8 p-5 bg-orange-50 border border-orange-200 rounded-2xl">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">🔔</span>
          <div>
            <div className="text-sm font-semibold text-orange-900">今日待复习</div>
            <div className="text-xs text-orange-700">
              {lessonCount > 0 && `${lessonCount} 节课程`}
              {lessonCount > 0 && noteCount > 0 && " · "}
              {noteCount > 0 && `${noteCount} 条笔记`}
            </div>
          </div>
        </div>
        <Link
          href="/review"
          className="text-xs font-medium text-orange-700 bg-orange-100 px-3 py-1.5 rounded-lg hover:bg-orange-200 transition-colors"
        >
          开始复习 →
        </Link>
      </div>

      <div className="space-y-1.5">
        {dueItems.slice(0, 3).map((item) => (
          <div key={item.id} className="flex items-center gap-2 text-xs text-orange-800">
            <span>{item.type === "lesson" ? "📖" : "📝"}</span>
            <span className="truncate">{item.title}</span>
            <span className="text-orange-500 flex-shrink-0">
              · {MODULE_CONFIG[item.moduleKey]?.title}
            </span>
          </div>
        ))}
        {dueItems.length > 3 && (
          <div className="text-xs text-orange-500 pl-5">
            + {dueItems.length - 3} 项更多
          </div>
        )}
      </div>
    </div>
  );
}
