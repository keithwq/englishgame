import type { Metadata } from "next";
import BasePathFetchPatch from "@/components/BasePathFetchPatch";
import "./globals.css";

// 全站动态渲染：鉴权 cookie + 数据库驱动，不做静态预渲染
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "语宠闯关 · 奇幻冒险",
  description: "和你的语灵伙伴一起在奇幻世界闯关冒险、换装抽盲盒、解锁双语有声故事。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full">
        <BasePathFetchPatch />
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
