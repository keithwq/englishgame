import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { withBasePath } from "@/lib/basePath";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/camp");

  return (
    <main className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#0a081c] px-5 pt-10 pb-8 text-white select-none">
      {/* 全出血月夜城堡水彩画卷背景 */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
        style={{ backgroundImage: `url('${withBasePath("/game-art/bg-camp-night.png")}')` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070618]/80 via-[#0e0b24]/35 to-[#070618]/95" />

      {/* 上部：光荣风暗金主标题 */}
      <div className="relative z-10 mt-4 text-center">
        <div className="mx-auto flex max-w-[240px] items-center gap-2 text-[10px] font-bold tracking-[0.28em] text-amber-300/80">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/60" />
          <span>LEXIPET CHRONICLES</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/60" />
        </div>
        <h1 className="mt-2 bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text font-serif text-5xl font-black tracking-[0.22em] text-transparent drop-shadow-[0_4px_20px_rgba(251,191,36,0.35)]">
          语宠闯关
        </h1>
        <p className="mt-2 text-xs font-bold tracking-widest text-amber-100/80">
          第一章 · 失窃的星语书页
        </p>
      </div>

      {/* 中部：手绘星光灵狐立绘 */}
      <div className="relative z-10 my-auto flex flex-col items-center py-6">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <div className="absolute inset-4 rounded-full bg-amber-400/20 blur-2xl" />
          <img
            src={withBasePath("/game-art/pet-fox.png")}
            alt="炽尾灵狐"
            className="relative h-40 w-40 animate-float object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.7)]"
          />
        </div>
      </div>

      {/* 下部：光荣经典竖排金边开始菜单 */}
      <div className="relative z-10 mx-auto w-full max-w-xs space-y-5">
        <div className="overflow-hidden rounded-2xl border border-amber-300/45 bg-[#0e0b25]/88 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-md">
          <Link
            href="/register"
            className="flex w-full items-center justify-between border-b border-amber-300/20 bg-gradient-to-r from-amber-400/22 via-amber-500/10 to-transparent px-5 py-4 transition hover:from-amber-400/32 active:scale-[0.99]"
          >
            <div>
              <div className="flex items-center gap-2 text-lg font-black tracking-wider text-amber-200">
                <span className="text-amber-300">▶</span>
                <span>开始游戏</span>
              </div>
              <div className="mt-0.5 pl-6 text-[11px] text-amber-100/70">
                缔结你的第一只语灵，踏上冒险
              </div>
            </div>
          </Link>

          <Link
            href="/login"
            className="flex w-full items-center justify-between px-5 py-3.5 transition hover:bg-white/6 active:scale-[0.99]"
          >
            <div>
              <div className="flex items-center gap-2 text-base font-black tracking-wider text-white/95">
                <span className="text-sky-300">✦</span>
                <span>继续游戏</span>
              </div>
              <div className="mt-0.5 pl-6 text-[11px] text-white/55">读取已有冒险存档</div>
            </div>
          </Link>
        </div>

        <p className="text-center text-[11px] tracking-widest text-amber-100/45">
          星语编年史 · 英语奇幻冒险 RPG
        </p>
      </div>
    </main>
  );
}
