"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { streamChat, getStoredApiKey, ChatMessage } from "@/lib/ai";
import {
  PAPER_INTERPRETATION_SYSTEM_PROMPT,
  PAPER_INTERPRETATION_USER_PROMPT,
  CATEGORY_OPTIONS,
  IMPORTANCE_OPTIONS,
  generatePaperFrontmatter,
} from "@/lib/paper-prompt";
import MarkdownRenderer from "@/components/content/MarkdownRenderer";

export default function GeneratePaperPage() {
  // Form state
  const [paperTitle, setPaperTitle] = useState("");
  const [paperAuthors, setPaperAuthors] = useState("");
  const [paperYear, setPaperYear] = useState("2024");
  const [category, setCategory] = useState("foundation");
  const [importance, setImportance] = useState("recommended");
  const [paperInfo, setPaperInfo] = useState("");

  // Generation state
  const [generatedContent, setGeneratedContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const contentRef = useRef("");

  const handleGenerate = async () => {
    const apiKey = getStoredApiKey();
    if (!apiKey) {
      setError("请先在设置页面配置 API Key");
      return;
    }
    if (!paperInfo.trim()) {
      setError("请输入论文信息（摘要、链接或关键内容）");
      return;
    }

    setIsGenerating(true);
    setError("");
    setGeneratedContent("");
    contentRef.current = "";

    const userPrompt = PAPER_INTERPRETATION_USER_PROMPT.replace(
      "{paper_info}",
      paperInfo
    );

    const messages: ChatMessage[] = [
      { role: "system", content: PAPER_INTERPRETATION_SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ];

    await streamChat(
      messages,
      {
        onToken: (token) => {
          contentRef.current += token;
          setGeneratedContent(contentRef.current);
        },
        onDone: () => {
          setIsGenerating(false);
        },
        onError: (err) => {
          setError(err);
          setIsGenerating(false);
        },
      }
    );
  };

  const getFullMarkdown = () => {
    const frontmatter = generatePaperFrontmatter({
      title: paperTitle || "未命名论文",
      authors: paperAuthors || "Unknown",
      year: parseInt(paperYear) || 2024,
      category,
      importance,
      oneLiner: "",
    });
    return frontmatter + generatedContent;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getFullMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const slug = paperTitle
      ? paperTitle.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]+/g, "-").toLowerCase()
      : "paper";
    const blob = new Blob([getFullMarkdown()], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Top bar */}
      <div className="border-b border-gray-100 px-6 py-3 flex items-center justify-between">
        <Link
          href="/papers"
          className="flex items-center gap-2 text-sm text-[#6e6e73] hover:text-[#0071e3] transition-colors"
        >
          ← 返回论文库
        </Link>
        <h1 className="text-sm font-semibold text-[#1d1d1f]">
          论文解读生成器
        </h1>
        <div className="w-20" />
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Input form */}
          <div>
            <div className="mb-6">
              <h2 className="text-lg font-bold text-[#1d1d1f] mb-1">
                输入论文信息
              </h2>
              <p className="text-xs text-[#6e6e73]">
                填写论文基本信息，粘贴摘要或关键内容，AI
                将自动生成面试导向的解读
              </p>
            </div>

            {/* Meta fields */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] mb-1">
                  论文标题
                </label>
                <input
                  type="text"
                  value={paperTitle}
                  onChange={(e) => setPaperTitle(e.target.value)}
                  placeholder="e.g. Attention Is All You Need"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] mb-1">
                    作者
                  </label>
                  <input
                    type="text"
                    value={paperAuthors}
                    onChange={(e) => setPaperAuthors(e.target.value)}
                    placeholder="e.g. Vaswani et al."
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] mb-1">
                    年份
                  </label>
                  <input
                    type="text"
                    value={paperYear}
                    onChange={(e) => setPaperYear(e.target.value)}
                    placeholder="2024"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] mb-1">
                    领域分类
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:border-transparent bg-white"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] mb-1">
                    重要程度
                  </label>
                  <select
                    value={importance}
                    onChange={(e) => setImportance(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:border-transparent bg-white"
                  >
                    {IMPORTANCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Paper content input */}
            <div className="mb-6">
              <label className="block text-xs font-medium text-[#1d1d1f] mb-1">
                论文内容（摘要 / Abstract / 关键段落 / 论文链接）
              </label>
              <textarea
                value={paperInfo}
                onChange={(e) => setPaperInfo(e.target.value)}
                placeholder={`粘贴以下任一内容：\n\n1. 论文的 Abstract / 摘要\n2. 论文的关键章节内容\n3. 论文的 arXiv 链接\n4. 你对这篇论文的简要描述\n\n内容越详细，生成的解读越准确。`}
                rows={12}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:border-transparent resize-none leading-relaxed"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className={`w-full py-3 rounded-xl text-sm font-semibold transition-all ${
                isGenerating
                  ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                  : "bg-[#1d1d1f] text-white hover:bg-[#333] active:scale-[0.98]"
              }`}
            >
              {isGenerating ? "正在生成解读..." : "生成论文解读"}
            </button>

            {/* Usage hint */}
            <div className="mt-4 p-3 bg-[#f5f5f7] rounded-lg">
              <div className="text-xs text-[#86868b] leading-relaxed">
                <strong>使用方式：</strong>生成完成后，点击「下载 Markdown」，将文件保存到{" "}
                <code className="bg-white px-1 py-0.5 rounded text-[#e3116c]">
                  content/papers/
                </code>{" "}
                目录中，重新构建即可在网站上看到。
              </div>
            </div>
          </div>

          {/* Right: Preview */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#1d1d1f]">预览</h2>
              {generatedContent && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-[#f5f5f7] transition-colors"
                  >
                    {copied ? "已复制 ✓" : "复制 Markdown"}
                  </button>
                  <button
                    onClick={handleDownload}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#0071e3] text-white hover:bg-[#005bb5] transition-colors"
                  >
                    下载 Markdown
                  </button>
                </div>
              )}
            </div>

            {generatedContent ? (
              <div className="border border-gray-200 rounded-2xl p-6 max-h-[80vh] overflow-y-auto">
                <MarkdownRenderer content={generatedContent} />
              </div>
            ) : (
              <div className="border border-dashed border-gray-200 rounded-2xl p-12 flex items-center justify-center">
                <div className="text-center">
                  <span className="text-4xl mb-3 block">📄</span>
                  <p className="text-sm text-[#86868b]">
                    填写左侧信息后点击生成，解读内容将在此实时预览
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
