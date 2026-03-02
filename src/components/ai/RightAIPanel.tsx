"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { TUTORS, Tutor, DEFAULT_TUTOR_ID } from "@/lib/tutors";
import { streamChat, ChatMessage, getStoredApiKey } from "@/lib/ai";
import Link from "next/link";
import ChatMarkdown from "./ChatMarkdown";
import SaveNoteButton from "../notes/SaveNoteButton";
import SaveConversationButton from "../notes/SaveConversationButton";

interface RightAIPanelProps {
  lessonTitle: string;
  moduleTitle: string;
  lessonSlug: string;
  moduleKey: string;
  lessonContent?: string;
  isOpen: boolean;
  onToggle: () => void;
  quotedText?: string;
  autoAsk?: boolean;
  onClearQuote?: () => void;
  panelWidth: number;
  onWidthChange: (width: number) => void;
  isCollapsed: boolean;
  onCollapse: () => void;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

export default function RightAIPanel({
  lessonTitle,
  moduleTitle,
  lessonSlug,
  moduleKey,
  lessonContent,
  isOpen,
  onToggle,
  quotedText,
  autoAsk,
  onClearQuote,
  panelWidth,
  onWidthChange,
  isCollapsed,
  onCollapse,
}: RightAIPanelProps) {
  const [selectedTutorId, setSelectedTutorId] = useState(DEFAULT_TUTOR_ID);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(0);

  const selectedTutor = TUTORS.find((t) => t.id === selectedTutorId) || TUTORS[0];

  useEffect(() => {
    setHasApiKey(!!getStoredApiKey());
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-focus input when quote arrives, auto-send if autoAsk
  useEffect(() => {
    if (quotedText && autoAsk && hasApiKey && !isLoading) {
      sendMessage();
    } else if (quotedText) {
      inputRef.current?.focus();
    }
  }, [quotedText, autoAsk]); // eslint-disable-line react-hooks/exhaustive-deps

  // Drag resize handlers
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const delta = dragStartX.current - e.clientX;
      onWidthChange(dragStartWidth.current + delta);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, onWidthChange]);

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragStartX.current = e.clientX;
    dragStartWidth.current = panelWidth;
    setIsDragging(true);
  }, [panelWidth]);

  // Reset chat when tutor or lesson changes
  const handleTutorChange = (tutor: Tutor) => {
    setSelectedTutorId(tutor.id);
    setMessages([]);
  };

  const buildSystemMessage = useCallback((): ChatMessage => {
    let content = selectedTutor.systemPrompt(lessonTitle, moduleTitle);
    if (lessonContent) {
      const truncated = lessonContent.length > 4000
        ? lessonContent.slice(0, 4000) + "\n\n[...课程内容过长，已截断...]"
        : lessonContent;
      content += `\n\n---\n以下是当前课程的完整内容（供你出题和教学参考）：\n\n${truncated}`;
    }
    return { role: "system", content };
  }, [selectedTutor, lessonTitle, moduleTitle, lessonContent]);

  const sendMessage = useCallback(async (text?: string) => {
    const rawContent = text || input.trim();
    if ((!rawContent && !quotedText) || isLoading) return;

    if (!hasApiKey) return;

    setInput("");

    // Build display content and API content
    let displayContent = rawContent;
    let apiContent = rawContent;

    if (quotedText) {
      const quotedLines = quotedText.split("\n").join("\n> ");
      if (rawContent) {
        displayContent = `> ${quotedLines}\n\n${rawContent}`;
        apiContent = `[用户引用了以下课程内容]\n\n> ${quotedLines}\n\n[用户的问题]\n${rawContent}`;
      } else {
        displayContent = `> ${quotedLines}`;
        apiContent = `[用户引用了以下课程内容]\n\n> ${quotedLines}\n\n[用户想了解这部分内容]`;
      }
      onClearQuote?.();
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: displayContent,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const assistantMsgId = (Date.now() + 1).toString();
    setMessages((prev) => [
      ...prev,
      { id: assistantMsgId, role: "assistant", content: "", isStreaming: true },
    ]);

    const apiMessages: ChatMessage[] = [
      buildSystemMessage(),
      ...messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      { role: "user" as const, content: apiContent },
    ];

    await streamChat(apiMessages, {
      onToken: (token) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: m.content + token }
              : m
          )
        );
      },
      onDone: () => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, isStreaming: false } : m
          )
        );
        setIsLoading(false);
      },
      onError: (error) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: `❌ ${error}`, isStreaming: false }
              : m
          )
        );
        setIsLoading(false);
      },
    });
  }, [input, isLoading, hasApiKey, messages, buildSystemMessage, quotedText, onClearQuote]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => setMessages([]);

  const TUTOR_COLOR_MAP: Record<string, string> = {
    blue: "bg-blue-100 text-blue-700 border-blue-200",
    purple: "bg-purple-100 text-purple-700 border-purple-200",
    green: "bg-green-100 text-green-700 border-green-200",
    orange: "bg-orange-100 text-orange-700 border-orange-200",
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 xl:hidden"
          onClick={onToggle}
        />
      )}

      {/* Toggle button (mobile/tablet) */}
      <button
        onClick={onToggle}
        className="fixed bottom-6 right-6 xl:hidden z-50 w-12 h-12 bg-[#0071e3] text-white rounded-full shadow-lg flex items-center justify-center text-xl hover:bg-[#0077ed] transition-colors"
        title="AI 学习助手"
      >
        🤖
      </button>

      {/* Desktop collapse/expand toggle (xl+) */}
      {isCollapsed && (
        <button
          onClick={onCollapse}
          className="hidden xl:flex fixed top-1/2 -translate-y-1/2 right-0 z-50 w-8 h-16 bg-white border border-r-0 border-gray-200 rounded-l-lg items-center justify-center text-[#86868b] hover:text-[#0071e3] hover:bg-[#f5f5f7] transition-colors shadow-sm"
          title="展开 AI 助手"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Panel */}
      <aside
        className={`
          fixed top-0 right-0 h-full bg-white border-l border-gray-100 z-40 flex flex-col
          sidebar-transition
          ${isOpen ? "translate-x-0" : "translate-x-full"}
          ${!isOpen && !isCollapsed ? "xl:translate-x-0" : ""}
          ${isCollapsed ? "xl:translate-x-full" : ""}
        `}
        style={{ width: panelWidth }}
      >
        {/* Drag handle (left edge) - desktop only */}
        <div
          onMouseDown={handleDragStart}
          className={`hidden xl:block absolute left-0 top-0 bottom-0 w-1 cursor-col-resize z-50 group
            ${isDragging ? "bg-[#0071e3]" : "hover:bg-[#0071e3]/40"}
          `}
        >
          <div className="absolute left-[-2px] top-0 bottom-0 w-[5px]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 bg-white">
          <div className="flex items-center gap-2">
            <span className="text-lg">{selectedTutor.icon}</span>
            <div>
              <div className="text-sm font-semibold text-[#1d1d1f]">AI 学习助手</div>
              <div className="text-xs text-[#6e6e73]">{selectedTutor.name}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <>
                <SaveConversationButton
                  messages={messages}
                  lessonSlug={lessonSlug}
                  lessonTitle={lessonTitle}
                  moduleKey={moduleKey}
                  tutorName={selectedTutor.name}
                />
                <button
                  onClick={clearChat}
                  className="text-xs text-[#86868b] hover:text-[#1d1d1f] px-2 py-1 rounded hover:bg-[#f5f5f7] transition-colors"
                >
                  清空
                </button>
              </>
            )}
            {/* Desktop collapse button */}
            <button
              onClick={onCollapse}
              className="hidden xl:flex p-1 rounded-lg hover:bg-gray-100 text-[#86868b] hover:text-[#1d1d1f] transition-colors"
              title="收起面板"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            {/* Mobile close button */}
            <button
              onClick={onToggle}
              className="xl:hidden p-1 rounded-lg hover:bg-gray-100 text-[#86868b]"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tutor selector */}
        <div className="px-3 py-2.5 border-b border-gray-100 bg-[#fafafa]">
          <div className="text-xs text-[#86868b] mb-2 font-medium">选择助教角色</div>
          <div className="grid grid-cols-2 gap-1.5">
            {TUTORS.map((tutor) => (
              <button
                key={tutor.id}
                onClick={() => handleTutorChange(tutor)}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all text-left border
                  ${selectedTutorId === tutor.id
                    ? TUTOR_COLOR_MAP[tutor.color] + " border-current"
                    : "bg-white text-[#6e6e73] border-gray-200 hover:bg-[#f5f5f7]"
                  }`}
              >
                <span className="text-sm">{tutor.icon}</span>
                <span className="leading-tight">{tutor.name}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-[#86868b] mt-2 leading-relaxed">
            {selectedTutor.description}
          </p>
        </div>

        {/* No API key warning */}
        {!hasApiKey && (
          <div className="mx-3 mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
            <div className="font-semibold mb-1">⚠️ 需要配置 API Key</div>
            <div className="text-amber-700 mb-2">前往设置页面配置 PackyAPI Key 后即可使用</div>
            <Link
              href="/settings"
              className="inline-block bg-amber-500 text-white px-3 py-1 rounded-lg text-xs font-medium hover:bg-amber-600 transition-colors"
            >
              去配置 →
            </Link>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
          {messages.length === 0 && hasApiKey && (
            <div className="text-center py-8">
              <div className="text-3xl mb-3">{selectedTutor.icon}</div>
              <div className="text-sm font-medium text-[#1d1d1f] mb-1">
                {selectedTutor.name}
              </div>
              <div className="text-xs text-[#6e6e73] mb-4 px-4">
                {selectedTutor.description}
              </div>
              <button
                onClick={() => sendMessage("你好，请开始")}
                className="text-xs bg-[#0071e3] text-white px-4 py-2 rounded-lg hover:bg-[#0077ed] transition-colors"
              >
                开始学习 →
              </button>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="w-6 h-6 rounded-full bg-[#f5f5f7] flex items-center justify-center text-xs mr-2 mt-0.5 flex-shrink-0">
                  {selectedTutor.icon}
                </div>
              )}
              <div className="max-w-[85%]">
                <div
                  className={`px-3 py-2.5 rounded-2xl text-xs leading-relaxed ai-message
                    ${msg.role === "user"
                      ? "bg-[#0071e3] text-white rounded-br-sm"
                      : "bg-[#f5f5f7] text-[#1d1d1f] rounded-bl-sm"
                    }`}
                >
                  {msg.role === "assistant" ? (
                    <ChatMarkdown content={msg.content} isStreaming={msg.isStreaming} />
                  ) : (
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content}
                    </div>
                  )}
                </div>
                {msg.role === "assistant" && !msg.isStreaming && msg.content && (
                  <SaveNoteButton
                    content={msg.content}
                    lessonSlug={lessonSlug}
                    lessonTitle={lessonTitle}
                    moduleKey={moduleKey}
                    sourceType="ai-message"
                  />
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Quote preview */}
        {quotedText && (
          <div className="px-3 py-2 border-t border-gray-100 bg-[#fafafa]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-[#86868b] mb-1 font-medium">引用内容</div>
                <div className="text-xs text-[#6e6e73] border-l-2 border-[#0071e3] pl-2 line-clamp-3 leading-relaxed">
                  {quotedText}
                </div>
              </div>
              <button
                onClick={onClearQuote}
                className="text-[#86868b] hover:text-[#1d1d1f] p-1 rounded hover:bg-gray-100 transition-colors flex-shrink-0"
                title="取消引用"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="px-3 py-3 border-t border-gray-100 bg-white">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={hasApiKey ? "输入消息... (Enter 发送)" : "请先配置 API Key"}
              disabled={!hasApiKey || isLoading}
              rows={2}
              className="flex-1 resize-none text-xs bg-[#f5f5f7] rounded-xl px-3 py-2.5 text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:bg-white transition-all disabled:opacity-50"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!hasApiKey || (!input.trim() && !quotedText) || isLoading}
              className="w-9 h-9 bg-[#0071e3] text-white rounded-xl flex items-center justify-center hover:bg-[#0077ed] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            >
              {isLoading ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </div>
          <p className="text-[10px] text-[#86868b] mt-1.5 text-center">
            Shift+Enter 换行 · Enter 发送
          </p>
        </div>
      </aside>
    </>
  );
}
