"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface SelectionQuoteProps {
  children: React.ReactNode;
  onQuote: (text: string) => void;
  onAsk?: (text: string) => void;
  onSaveNote?: (text: string) => void;
}

export default function SelectionQuote({ children, onQuote, onAsk, onSaveNote }: SelectionQuoteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<{ x: number; y: number; text: string } | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (!text || text.length < 5) {
      setPopup(null);
      return;
    }

    // Make sure selection is inside our container
    if (!containerRef.current) return;
    const range = selection?.getRangeAt(0);
    if (!range) return;
    const container = containerRef.current;
    if (!container.contains(range.commonAncestorContainer)) {
      setPopup(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    setPopup({
      x: rect.left - containerRect.left + rect.width / 2,
      y: rect.top - containerRect.top - 8,
      text,
    });
  }, []);

  // Close popup on click outside
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-quote-btn]")) {
        setPopup(null);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, []);

  const handleQuote = () => {
    if (!popup) return;
    onQuote(popup.text);
    setPopup(null);
    window.getSelection()?.removeAllRanges();
  };

  const handleAsk = () => {
    if (!popup || !onAsk) return;
    onAsk(popup.text);
    setPopup(null);
    window.getSelection()?.removeAllRanges();
  };

  const handleSaveNote = () => {
    if (!popup || !onSaveNote) return;
    onSaveNote(popup.text);
    setPopup(null);
    window.getSelection()?.removeAllRanges();
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 1500);
  };

  return (
    <div ref={containerRef} onMouseUp={handleMouseUp} className="relative">
      {children}

      {popup && (
        <div
          data-quote-btn
          className="absolute pointer-events-auto"
          style={{
            left: popup.x,
            top: popup.y,
            transform: "translate(-50%, -100%)",
            zIndex: 2147483647,
          }}
        >
          <div className="flex items-center bg-[#1d1d1f] rounded-full shadow-lg overflow-hidden">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleQuote}
              className="flex items-center gap-1.5 text-white text-xs px-3 py-1.5 hover:bg-[#333] transition-colors whitespace-nowrap"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              引用到助手
            </button>
            {onAsk && (
              <>
                <div className="w-px h-4 bg-gray-600" />
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleAsk}
                  className="flex items-center gap-1.5 text-white text-xs px-3 py-1.5 hover:bg-[#333] transition-colors whitespace-nowrap"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  解释一下
                </button>
              </>
            )}
            {onSaveNote && (
              <>
                <div className="w-px h-4 bg-gray-600" />
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleSaveNote}
                  className="flex items-center gap-1.5 text-white text-xs px-3 py-1.5 hover:bg-[#333] transition-colors whitespace-nowrap"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                  保存笔记
                </button>
              </>
            )}
          </div>
          {/* Arrow */}
          <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0
            border-l-4 border-r-4 border-t-4
            border-l-transparent border-r-transparent border-t-[#1d1d1f]" />
        </div>
      )}

      {/* Save toast */}
      {saveToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#1d1d1f] text-white text-xs px-4 py-2 rounded-full shadow-lg animate-pulse">
          ✓ 已保存到笔记
        </div>
      )}
    </div>
  );
}
