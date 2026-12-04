import Link from "next/link";

const TRIALS = [
  { href: "/learn/listen", icon: "🎧", title: "听音试炼", desc: "听发音辨单词" },
  { href: "/learn/grammar", icon: "✏️", title: "语法试炼", desc: "单选填空" },
  { href: "/learn/speaking", icon: "🎙️", title: "口语试炼", desc: "跟读发音评分" },
];

export default function TrialsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink">自由试炼</h1>
        <p className="text-sm text-ink-soft">不计入章节，按到期词与错词出题。</p>
      </div>
      <div className="space-y-3">
        {TRIALS.map((t) => (
          <Link key={t.href} href={t.href} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-[0.99]">
            <span className="text-3xl">{t.icon}</span>
            <div>
              <div className="font-bold text-ink">{t.title}</div>
              <div className="text-xs text-ink-soft">{t.desc}</div>
            </div>
            <span className="ml-auto text-ink-soft">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}