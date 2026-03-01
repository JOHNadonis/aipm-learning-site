"use client";

import { useState } from "react";
import { saveNote } from "@/lib/notes";
import { createNoteReview } from "@/lib/review";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface SaveConversationButtonProps {
  messages: Message[];
  lessonSlug: string;
  lessonTitle: string;
  moduleKey: string;
  tutorName: string;
}

export default function SaveConversationButton({
  messages,
  lessonSlug,
  lessonTitle,
  moduleKey,
  tutorName,
}: SaveConversationButtonProps) {
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (messages.length === 0) return;

    const conversationMd = messages
      .map((m) =>
        m.role === "user"
          ? `**我：**\n${m.content}`
          : `**${tutorName}：**\n${m.content}`
      )
      .join("\n\n---\n\n");

    const note = saveNote({
      content: conversationMd,
      lessonSlug,
      lessonTitle,
      moduleKey,
      sourceType: "ai-conversation",
      tags: [tutorName],
    });
    createNoteReview(note.id, `与${tutorName}的对话 - ${lessonTitle}`, moduleKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (messages.length === 0) return null;

  return (
    <button
      onClick={handleSave}
      disabled={saved}
      className="text-xs text-[#86868b] hover:text-[#1d1d1f] px-2 py-1 rounded hover:bg-[#f5f5f7] transition-colors disabled:text-green-600"
    >
      {saved ? "✓ 已保存" : "保存对话"}
    </button>
  );
}
