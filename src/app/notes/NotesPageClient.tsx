"use client";

import { useState, useEffect, useMemo } from "react";
import { getAllNotes, deleteNote, updateNote, Note, NoteSourceType } from "@/lib/notes";
import { deleteReviewByTarget } from "@/lib/review";
import { MODULE_CONFIG } from "@/lib/content-config";
import { formatRelativeTime } from "@/lib/date-utils";
import NoteEditor from "@/components/notes/NoteEditor";
import ChatMarkdown from "@/components/ai/ChatMarkdown";

const SOURCE_LABELS: Record<NoteSourceType, { icon: string; label: string }> = {
  "ai-message": { icon: "🤖", label: "AI消息" },
  "ai-conversation": { icon: "💬", label: "AI对话" },
  "text-selection": { icon: "✂️", label: "课文摘选" },
  manual: { icon: "✏️", label: "手动创建" },
};

export default function NotesPageClient() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterModule, setFilterModule] = useState("all");
  const [filterSource, setFilterSource] = useState<NoteSourceType | "all">("all");
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setNotes(getAllNotes());
  }, []);

  const refresh = () => setNotes(getAllNotes());

  const filteredNotes = useMemo(() => {
    let result = notes;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (n) =>
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q)) ||
          n.lessonTitle.toLowerCase().includes(q)
      );
    }
    if (filterModule !== "all") {
      result = result.filter((n) => n.moduleKey === filterModule);
    }
    if (filterSource !== "all") {
      result = result.filter((n) => n.sourceType === filterSource);
    }
    return result;
  }, [notes, searchQuery, filterModule, filterSource]);

  const handleDelete = (id: string) => {
    deleteNote(id);
    deleteReviewByTarget(id);
    refresh();
  };

  const handleUpdate = (content: string, tags: string[]) => {
    if (!editingNote) return;
    updateNote(editingNote.id, { content, tags });
    setEditingNote(null);
    refresh();
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[#1d1d1f]">我的笔记</h1>
          <p className="text-xs text-[#86868b] mt-1">共 {notes.length} 条笔记</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex-1 min-w-[200px]">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 搜索笔记..."
            className="w-full text-xs bg-[#f5f5f7] rounded-xl px-3 py-2.5 text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:bg-white transition-all"
          />
        </div>
        <select
          value={filterModule}
          onChange={(e) => setFilterModule(e.target.value)}
          className="text-xs bg-[#f5f5f7] rounded-xl px-3 py-2.5 text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
        >
          <option value="all">全部模块</option>
          {Object.entries(MODULE_CONFIG).map(([key, conf]) => (
            <option key={key} value={key}>
              {key} · {conf.title}
            </option>
          ))}
        </select>
        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value as NoteSourceType | "all")}
          className="text-xs bg-[#f5f5f7] rounded-xl px-3 py-2.5 text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
        >
          <option value="all">全部来源</option>
          <option value="ai-message">🤖 AI消息</option>
          <option value="ai-conversation">💬 AI对话</option>
          <option value="text-selection">✂️ 课文摘选</option>
          <option value="manual">✏️ 手动创建</option>
        </select>
      </div>

      {/* Notes list */}
      {filteredNotes.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-4">📝</div>
          <div className="text-sm text-[#6e6e73] mb-2">
            {notes.length === 0 ? "还没有笔记" : "没有匹配的笔记"}
          </div>
          <div className="text-xs text-[#86868b]">
            {notes.length === 0
              ? "在学习过程中，选中文字或保存 AI 对话即可创建笔记"
              : "尝试调整搜索条件"}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note) => {
            const source = SOURCE_LABELS[note.sourceType];
            const isExpanded = expandedId === note.id;
            return (
              <div
                key={note.id}
                className="border border-gray-200 rounded-2xl p-4 hover:border-gray-300 transition-colors"
              >
                {/* Header */}
                <div className="flex items-center gap-2 text-xs text-[#86868b] mb-2">
                  <span>{source.icon}</span>
                  <span className="font-medium text-[#6e6e73]">
                    {note.moduleKey} · {MODULE_CONFIG[note.moduleKey]?.title}
                  </span>
                  <span>·</span>
                  <span className="truncate max-w-[200px]">
                    {note.lessonTitle.replace(/^#\s*/, "")}
                  </span>
                </div>

                {/* Content */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : note.id)}
                  className={`text-xs text-[#1d1d1f] leading-relaxed cursor-pointer ${
                    isExpanded ? "" : "line-clamp-4"
                  }`}
                >
                  <ChatMarkdown content={note.content} />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-[10px] text-[#86868b]">
                    <span>{source.label}</span>
                    <span>·</span>
                    <span>{formatRelativeTime(note.createdAt)}</span>
                    {note.tags.length > 0 && (
                      <>
                        <span>·</span>
                        {note.tags.map((tag) => (
                          <span
                            key={tag}
                            className="bg-[#f5f5f7] text-[#6e6e73] px-1.5 py-0.5 rounded"
                          >
                            #{tag}
                          </span>
                        ))}
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingNote(note)}
                      className="text-[10px] text-[#86868b] hover:text-[#0071e3] transition-colors"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(note.id)}
                      className="text-[10px] text-[#86868b] hover:text-red-500 transition-colors"
                    >
                      删除
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit modal */}
      {editingNote && (
        <NoteEditor
          title="编辑笔记"
          initialContent={editingNote.content}
          initialTags={editingNote.tags}
          onSave={handleUpdate}
          onCancel={() => setEditingNote(null)}
        />
      )}
    </div>
  );
}
