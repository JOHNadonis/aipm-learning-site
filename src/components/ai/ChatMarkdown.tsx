"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import MermaidBlock from "./MermaidBlock";

interface ChatMarkdownProps {
  content: string;
  isStreaming?: boolean;
}

export default function ChatMarkdown({ content, isStreaming }: ChatMarkdownProps) {
  return (
    <div className="chat-markdown text-xs leading-relaxed text-[#1d1d1f]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          strong: ({ children }) => <strong className="font-semibold text-[#1d1d1f]">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          h1: ({ children }) => <h1 className="font-bold text-sm mb-2 mt-3 first:mt-0">{children}</h1>,
          h2: ({ children }) => <h2 className="font-bold text-xs mb-1.5 mt-3 first:mt-0">{children}</h2>,
          h3: ({ children }) => <h3 className="font-semibold text-xs mb-1 mt-2 first:mt-0">{children}</h3>,
          ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-0.5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-0.5">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          code: ({ className, children }) => {
            const isMermaid = className?.includes("language-mermaid");
            const isBlock = className?.includes("language-");
            if (isMermaid) {
              const code = String(children).replace(/\n$/, "");
              return <MermaidBlock code={code} />;
            }
            if (isBlock) {
              return (
                <pre className="bg-[#1d1d1f] text-[#f5f5f7] rounded-lg p-2.5 my-2 overflow-x-auto text-[11px] leading-relaxed font-mono whitespace-pre-wrap">
                  <code>{children}</code>
                </pre>
              );
            }
            return (
              <code className="bg-black/10 text-[#e3116c] px-1 py-0.5 rounded text-[11px] font-mono">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <>{children}</>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#0071e3] pl-2.5 my-2 text-[#6e6e73] italic">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-2">
              <table className="text-[11px] border-collapse w-full">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-gray-300 bg-gray-100 px-2 py-1 text-left font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-gray-200 px-2 py-1">{children}</td>
          ),
          hr: () => <hr className="border-gray-200 my-2" />,
          a: ({ href, children }) => (
            <a href={href} className="text-[#0071e3] underline" target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && (
        <span className="inline-block w-1.5 h-3 bg-[#0071e3] animate-pulse ml-0.5 align-middle rounded-sm" />
      )}
    </div>
  );
}
