import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 产品经理 · 学习系统",
  description: "AI 产品经理知识体系学习平台 | AI 基础 / 产品方法论 / AI 产品设计 / Agent 生态 / 技术理解力 / 商业落地 / 前沿追踪",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased bg-white text-[#1d1d1f]">
        {children}
      </body>
    </html>
  );
}
