import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { xpProgress, ensurePet, BADGE_DEFS } from "@/lib/gamification";
import { dateStr, lastNDaysLabels } from "@/lib/date";
import { PET_SPECIES } from "@/lib/constants";

export default async function DashboardPage() {
  const user = (await getCurrentUser())!;
  const labels = lastNDaysLabels(7);
  const since = new Date(labels[0] + "T00:00:00");

  const [dueCount, learnedCount, todayReviews, pet, badges, logs, accuracyBase] = await Promise.all([
    prisma.userWordProgress.count({ where: { userId: user.id, due: { lte: new Date() } } }),
    prisma.userWordProgress.count({ where: { userId: user.id, reps: { gt: 0 } } }),
    prisma.reviewLog.count({ where: { userId: user.id, reviewedAt: { gte: new Date(dateStr() + "T00:00:00") } } }),
    ensurePet(user.id),
    prisma.badge.findMany({ where: { userId: user.id }, select: { code: true } }),
    prisma.reviewLog.findMany({ where: { userId: user.id, reviewedAt: { gte: since } }, select: { reviewedAt: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { totalReviews: true, correctReviews: true } }),
  ]);

  const xp = xpProgress(user.xp);
  const species = PET_SPECIES.find((s) => s.key === pet.species) ?? PET_SPECIES[0];
  const petExpNeed = 100 * pet.level;
  const earned = new Set(badges.map((b) => b.code));
  const activity = labels.map((label) => logs.filter((l) => dateStr(l.reviewedAt) === label).length);
  const maxAct = Math.max(1, ...activity);
  const accuracy = accuracyBase && accuracyBase.totalReviews > 0 ? Math.round((accuracyBase.correctReviews / accuracyBase.totalReviews) * 100) : 0;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink">你好，{user.name} 👋</h1>
        <p className="text-sm text-ink-soft">
          {user.streak > 0 ? `已连续学习 ${user.streak} 天，太棒了！` : "今天还没学习，开始闯关吧～"}
        </p>
      </div>

      {/* 萌宠卡片 */}
      <Link href="/pet" className="block rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-5 text-white shadow-lg active:scale-[0.99]">
        <div className="flex items-center gap-4">
          <div className="text-6xl animate-float">{species.emoji}</div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold">{pet.name}</span>
              <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-bold">Lv.{pet.level}</span>
            </div>
            <div className="mt-2">
              <div className="flex justify-between text-xs opacity-90">
                <span>经验 {pet.exp}/{petExpNeed}</span>
                <span>心情 {pet.mood}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/30">
                <div className="h-full bg-white" style={{ width: `${Math.min(100, (pet.exp / petExpNeed) * 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 rounded-xl bg-white/20 py-1.5 text-center text-sm font-bold">喂养萌宠，陪它一起成长 →</div>
      </Link>

      {/* 两个主 CTA */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/learn/word?size=10" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-95">
          <div className="text-3xl">🔁</div>
          <div className="mt-1 font-bold text-ink">今日复习</div>
          <div className="text-xs text-ink-soft">{dueCount > 0 ? `${dueCount} 个单词到期` : "暂无到期，学新词吧"}</div>
        </Link>
        <Link href="/courses" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-95">
          <div className="text-3xl">⚔️</div>
          <div className="mt-1 font-bold text-ink">闯关学习</div>
          <div className="text-xs text-ink-soft">小学 / 中考 / 高考</div>
        </Link>
      </div>

      {/* 数据概览 */}
      <div className="grid grid-cols-3 gap-2">
        <MiniStat label="今日复习" value={todayReviews} />
        <MiniStat label="已学单词" value={learnedCount} />
        <MiniStat label="正确率" value={`${accuracy}%`} />
      </div>

      {/* 最近 7 天活动 */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h3 className="font-bold text-ink">最近 7 天</h3>
        <div className="mt-3 flex h-24 items-end justify-between gap-1.5">
          {activity.map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full rounded-t-md ${v > 0 ? "bg-gradient-to-t from-brand-400 to-brand-500" : "bg-black/5"}`}
                  style={{ height: `${(v / maxAct) * 100}%`, minHeight: v > 0 ? "6px" : "2px" }}
                />
              </div>
              <span className="text-[9px] text-ink-soft">{labels[i].slice(5)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 徽章 */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h3 className="font-bold text-ink">徽章墙</h3>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {BADGE_DEFS.map((b) => {
            const got = earned.has(b.code);
            return (
              <div key={b.code} className={`flex flex-col items-center rounded-xl p-2 text-center ${got ? "bg-amber-50" : "bg-black/[0.03]"}`}>
                <span className={`text-3xl ${got ? "" : "grayscale opacity-40"}`}>{b.icon}</span>
                <span className={`mt-1 text-[10px] font-bold ${got ? "text-ink" : "text-ink-soft"}`}>{b.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-2" />
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-black/5">
      <div className="text-2xl font-black text-ink">{value}</div>
      <div className="text-[11px] text-ink-soft">{label}</div>
    </div>
  );
}
