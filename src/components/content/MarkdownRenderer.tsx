"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import MermaidBlock from "../ai/MermaidBlock";
import "highlight.js/styles/github.css";

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="prose prose-sm sm:prose max-w-none markdown-body
      prose-headings:font-semibold prose-headings:text-[#1d1d1f]
      prose-h1:text-2xl prose-h1:font-bold prose-h1:border-b prose-h1:border-gray-100 prose-h1:pb-3 prose-h1:mb-6
      prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4
      prose-h3:text-lg prose-h3:mt-6 prose-h3:mb-3
      prose-p:text-[#1d1d1f] prose-p:leading-relaxed
      prose-a:text-[#0071e3] prose-a:no-underline hover:prose-a:underline
      prose-strong:text-[#1d1d1f] prose-strong:font-semibold
      prose-blockquote:border-l-4 prose-blockquote:border-[#0071e3] prose-blockquote:bg-blue-50 prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:rounded-r-lg prose-blockquote:not-italic
      prose-table:text-sm
      prose-th:bg-[#f5f5f7] prose-th:font-semibold prose-th:text-[#1d1d1f]
      prose-td:border prose-td:border-gray-200
      prose-code:bg-[#f5f5f7] prose-code:text-[#e3116c] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:font-mono
      prose-pre:bg-[#1d1d1f] prose-pre:rounded-xl prose-pre:p-4
      prose-li:text-[#1d1d1f]
      prose-hr:border-gray-200
    ">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, rehypeRaw]}
        components={{
          // Custom table with horizontal scroll
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 rounded-xl border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">{children}</table>
            </div>
          ),
          // Code blocks with copy-friendly styling
          pre: ({ children }) => (
            <pre className="bg-[#1d1d1f] text-[#f5f5f7] rounded-xl p-4 overflow-x-auto text-xs leading-relaxed">
              {children}
            </pre>
          ),
          // Inline code
          code: ({ className, children, ...props }) => {
            const isMermaid = className?.includes("language-mermaid");
            const isBlock = className?.includes("language-");
            if (isMermaid) {
              const code = String(children).replace(/\n$/, "");
              return <MermaidBlock code={code} />;
            }
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="bg-[#f5f5f7] text-[#e3116c] px-1.5 py-0.5 rounded text-xs font-mono"
                {...props}
              >
                {children}
              </code>
            );
          },
          // Blockquote with callout style
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[#0071e3] bg-blue-50 py-2 px-4 rounded-r-lg my-4 not-italic">
              {children}
            </blockquote>
          ),
          // H1 with separator
          h1: ({ children }) => (
            <h1 className="text-2xl font-bold text-[#1d1d1f] border-b border-gray-100 pb-3 mb-6 mt-2">
              {children}
            </h1>
          ),
          // H2 with section break
          h2: ({ children }) => (
            <h2 className="text-xl font-semibold text-[#1d1d1f] mt-10 mb-4 flex items-center gap-2">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-[#1d1d1f] mt-6 mb-3">
              {children}
            </h3>
          ),
          // Links open in same tab (internal)
          a: ({ href, children }) => (
            <a href={href} className="text-[#0071e3] hover:underline">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
