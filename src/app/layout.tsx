import type { Metadata } from "next";
import { Noto_Sans_SC, Nunito, ZCOOL_KuaiLe } from "next/font/google";
import BasePathFetchPatch from "@/components/BasePathFetchPatch";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-kid-latin",
  display: "swap",
});

const notoSansSc = Noto_Sans_SC({
  weight: ["400", "500", "700", "900"],
  variable: "--font-kid-zh",
  preload: false,
  display: "swap",
});

const zcoolKuaiLe = ZCOOL_KuaiLe({
  weight: "400",
  variable: "--font-kid-display",
  preload: false,
  display: "swap",
});

// 全站动态渲染：鉴权 cookie + 数据库驱动，不做静态预渲染
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "语宠闯关 · 奇幻冒险",
  description: "和你的语灵伙伴一起在奇幻世界闯关冒险、换装抽盲盒、解锁双语有声故事。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      className={`${nunito.variable} ${notoSansSc.variable} ${zcoolKuaiLe.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <BasePathFetchPatch />
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
