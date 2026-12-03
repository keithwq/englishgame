import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import CheckInButton from "@/components/CheckInButton";

export default async function CommunityPage() {
  const user = (await getCurrentUser())!;
  const [topUsers, feed] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ xp: "desc" }, { streak: "desc" }],
      take: 20,
      select: { id: true, name: true, avatar: true, xp: true, level: true, streak: true },
    }),
    prisma.checkIn.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { name: true, avatar: true } } },
    }),
  ]);
  const myRank = (await prisma.user.count({ where: { xp: { gt: user.xp } } })) + 1;
  const medal = ["🥇", "🥈", "🥉"];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-ink">社区广场</h1>

      <CheckInButton />

      {/* 我的排名 */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-400 to-brand-600 p-4 text-white shadow">
        <div className="flex items-center justify-between">
          <span className="text-sm opacity-90">我的排名</span>
          <span className="text-2xl font-black">第 {myRank} 名</span>
        </div>
        <div className="mt-1 text-sm opacity-90">XP {user.xp} · Lv.{user.level} · 🔥 {user.streak} 天</div>
      </div>

      {/* 排行榜 */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h2 className="font-bold text-ink">🏆 XP 排行榜</h2>
        <ul className="mt-2 divide-y divide-black/5">
          {topUsers.map((u, i) => (
            <li key={u.id} className={`flex items-center gap-3 py-2 ${u.id === user.id ? "rounded-xl bg-brand-50" : ""}`}>
              <span className="w-7 text-center font-bold text-ink-soft">{medal[i] ?? i + 1}</span>
              <span className="text-2xl">{u.avatar}</span>
              <div className="flex-1">
                <div className="font-semibold text-ink">
                  {u.name} {u.id === user.id && <span className="text-xs text-brand-600">(我)</span>}
                </div>
                <div className="text-xs text-ink-soft">Lv.{u.level} · 🔥 {u.streak}</div>
              </div>
              <span className="font-black text-brand-600">{u.xp}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 打卡动态 */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h2 className="font-bold text-ink">📅 打卡动态</h2>
        {feed.length === 0 ? (
          <p className="mt-3 text-center text-sm text-ink-soft">还没有人打卡，来做第一个吧！</p>
        ) : (
          <ul className="mt-2 divide-y divide-black/5">
            {feed.map((c) => (
              <li key={c.id} className="flex items-start gap-3 py-2.5">
                <span className="text-2xl">{c.user.avatar}</span>
                <div className="flex-1">
                  <div className="text-sm">
                    <span className="font-semibold text-ink">{c.user.name}</span>
                    <span className="ml-2 text-xs text-ink-soft">{c.day}</span>
                  </div>
                  {c.message && <p className="text-sm text-ink-soft">“{c.message}”</p>}
                </div>
                <span className="text-xs font-bold text-brand-600">+{c.xp} XP</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
