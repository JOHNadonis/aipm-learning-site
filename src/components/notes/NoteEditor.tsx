"use client";

import { useState } from "react";

interface NoteEditorProps {
  initialContent?: string;
  initialTags?: string[];
  title: string;
  onSave: (content: string, tags: string[]) => void;
  onCancel: () => void;
}

export default function NoteEditor({
  initialContent = "",
  initialTags = [],
  title,
  onSave,
  onCancel,
}: NoteEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [tagInput, setTagInput] = useState(initialTags.join(", "));

  const handleSave = () => {
    if (!content.trim()) return;
    const tags = tagInput
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean);
    onSave(content, tags);
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-[#1d1d1f]">{title}</h3>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <label className="text-xs text-[#86868b] font-medium mb-1.5 block">内容</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="w-full text-xs bg-[#f5f5f7] rounded-xl px-3 py-2.5 text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:bg-white transition-all resize-none"
              placeholder="输入笔记内容..."
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs text-[#86868b] font-medium mb-1.5 block">标签（逗号分隔）</label>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              className="w-full text-xs bg-[#f5f5f7] rounded-xl px-3 py-2.5 text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:bg-white transition-all"
              placeholder="如: UPS, 供电, 重要"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            className="text-xs text-[#6e6e73] px-4 py-2 rounded-lg hover:bg-[#f5f5f7] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={!content.trim()}
            className="text-xs font-medium text-white bg-[#0071e3] px-4 py-2 rounded-lg hover:bg-[#0077ed] transition-colors disabled:opacity-40"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
