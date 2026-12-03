import type { Metadata } from "next";
import "./globals.css";

// 全站动态渲染：鉴权 cookie + 数据库驱动，不做静态预渲染
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "语宠闯关 · 多语种趣味学习",
  description:
    "语宠闯关是一款面向中小学生的多语种在线学习平台：分级课程、单词闯关、口语跟读、听力训练，搭配萌宠养成与成就激励，让语言学习像游戏一样上瘾。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full">
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
