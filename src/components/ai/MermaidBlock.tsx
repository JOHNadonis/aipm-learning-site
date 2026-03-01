"use client";

import { useEffect, useRef, useState } from "react";

interface MermaidBlockProps {
  code: string;
}

export default function MermaidBlock({ code }: MermaidBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "neutral",
          securityLevel: "loose",
          fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
        });
        const id = "mermaid-" + Math.random().toString(36).slice(2, 8);
        const { svg: rendered } = await mermaid.render(id, code);
        if (!cancelled) {
          setSvg(rendered);
          setError("");
        }
      } catch (e) {
        if (!cancelled) {
          setError(String(e));
        }
      }
    }

    render();
    return () => { cancelled = true; };
  }, [code]);

  if (error) {
    return (
      <pre className="bg-[#1d1d1f] text-[#f5f5f7] rounded-lg p-2.5 my-2 overflow-x-auto text-[11px] leading-relaxed font-mono whitespace-pre-wrap">
        <code>{code}</code>
      </pre>
    );
  }

  if (!svg) {
    return (
      <div className="my-2 p-4 bg-[#f5f5f7] rounded-lg text-xs text-[#86868b] text-center">
        加载图表中...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="my-2 overflow-x-auto bg-white rounded-lg border border-gray-100 p-3"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
