import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  { icon: "📚", title: "分级课程", desc: "小学→中考→高考，循序渐进" },
  { icon: "⚔️", title: "单词闯关", desc: "看词选义 / 看意选词 / 听音辨词" },
  { icon: "🎙️", title: "口语跟读", desc: "AI 发音评分，大胆开口说" },
  { icon: "🦊", title: "萌宠养成", desc: "学习赚金币，喂养你的小伙伴" },
];

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center px-6 pt-safe pb-10">
      <div className="mt-10 text-center">
        <div className="animate-float text-7xl">🦊</div>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-ink">
          语宠<span className="text-brand-500">闯关</span>
        </h1>
        <p className="mt-2 text-ink-soft">像玩游戏一样学语言</p>
      </div>

      <div className="mt-10 grid w-full max-w-sm grid-cols-2 gap-3">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-black/5 backdrop-blur"
          >
            <div className="text-3xl">{f.icon}</div>
            <div className="mt-2 font-bold text-ink">{f.title}</div>
            <div className="text-sm text-ink-soft">{f.desc}</div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex w-full max-w-sm flex-col gap-3">
        <Link
          href="/register"
          className="rounded-2xl bg-brand-500 py-4 text-center text-lg font-bold text-white shadow-lg shadow-brand-500/30 transition active:scale-95"
        >
          开始学习
        </Link>
        <Link
          href="/login"
          className="rounded-2xl bg-white py-4 text-center text-lg font-bold text-ink shadow-sm ring-1 ring-black/5 transition active:scale-95"
        >
          已有账号，登录
        </Link>
      </div>

      <p className="mt-8 text-center text-xs text-ink-soft/70">
        英语已开课 · 日语 / 韩语即将上线 · 学习数据本地加密存储
      </p>
    </main>
  );
}
