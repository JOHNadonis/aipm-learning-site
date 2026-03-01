"use client";

import { useState } from "react";
import { saveNote, NoteSourceType } from "@/lib/notes";
import { createNoteReview } from "@/lib/review";

interface SaveNoteButtonProps {
  content: string;
  lessonSlug: string;
  lessonTitle: string;
  moduleKey: string;
  sourceType: NoteSourceType;
}

export default function SaveNoteButton({
  content,
  lessonSlug,
  lessonTitle,
  moduleKey,
  sourceType,
}: SaveNoteButtonProps) {
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    const note = saveNote({
      content,
      lessonSlug,
      lessonTitle,
      moduleKey,
      sourceType,
      tags: [],
    });
    createNoteReview(note.id, content.slice(0, 50), moduleKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <button
      onClick={handleSave}
      disabled={saved}
      className="text-[10px] text-[#86868b] hover:text-[#0071e3] transition-colors disabled:text-green-600 mt-1 flex items-center gap-1"
      title="保存到笔记"
    >
      {saved ? (
        <>
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          已保存
        </>
      ) : (
        <>
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
          保存笔记
        </>
      )}
    </button>
  );
}
