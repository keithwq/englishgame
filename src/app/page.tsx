import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { withBasePath } from "@/lib/basePath";
import LegalFooter from "@/components/LegalFooter";
import StartAdventureButton from "@/components/StartAdventureButton";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/play");

  return (
    <main className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#0a081c] px-5 pt-10 pb-8 text-white select-none">
      {/* 全出血月夜城堡水彩画卷背景 */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
        style={{ backgroundImage: `url('${withBasePath("/game-art/bg-camp-night.png")}')` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070618]/80 via-[#0e0b24]/35 to-[#070618]/95" />

      {/* 上部：主标题 */}
      <div className="relative z-10 mt-4 text-center">
        <h1 className="font-game-display mt-2 text-5xl font-black tracking-widest text-[#FFF3D6] drop-shadow-[0_4px_20px_rgba(251,191,36,0.35)]">
          语宠闯关
        </h1>
        <p className="mt-2 text-xs font-bold tracking-widest text-amber-100/85">
          四大分龄英语冒险世界 · 从启蒙童话到雅思实战
        </p>
      </div>

      {/* 中部：手绘星光灵狐立绘 */}
      <div className="relative z-10 my-auto flex flex-col items-center py-6">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <div className="absolute inset-4 rounded-full bg-amber-400/20 blur-2xl" />
          <img
            src={withBasePath("/game-art/v9/pet-fox.png")}
            alt="炽尾灵狐"
            className="relative h-40 w-40 animate-float object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.7)]"
          />
        </div>
      </div>

      {/* 下部：光荣经典竖排金边开始菜单 */}
      <div className="relative z-10 mx-auto w-full max-w-xs space-y-5">
        <div className="overflow-hidden rounded-2xl border border-amber-300/45 bg-[#0e0b25]/88 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-md">
          <StartAdventureButton />

          <Link
            href="/login"
            className="flex w-full items-center justify-between border-b border-white/10 px-5 py-3.5 transition hover:bg-white/6 active:scale-[0.99]"
          >
            <div>
              <div className="flex items-center gap-2 text-base font-black tracking-wider text-white/95">
                <span className="text-sky-300">✦</span>
                <span>继续游戏</span>
              </div>
              <div className="mt-0.5 pl-6 text-[11px] text-white/55">读取已有冒险存档</div>
            </div>
          </Link>

          <Link
            href="/register"
            className="flex w-full items-center justify-between px-5 py-2.5 text-xs font-bold text-amber-100/75 transition hover:bg-white/6 hover:text-amber-100"
          >
            <span>🛡️ 注册正式账号（云端保存进度）</span>
            <span className="text-amber-300/70">▸</span>
          </Link>
        </div>

        <p className="text-center text-[11px] tracking-widest text-amber-100/45">
          星语编年史 · 英语奇幻冒险 RPG
        </p>
        <LegalFooter variant="dark" />
      </div>
    </main>
  );
}
