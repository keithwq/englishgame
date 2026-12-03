import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { xpProgress, ensurePet, BADGE_DEFS } from "@/lib/gamification";
import { petBattleKit, petExpForLevel } from "@/lib/battle";
import { dateStr, lastNDaysLabels } from "@/lib/date";

export default async function DashboardPage() {
  const user = (await getCurrentUser())!;
  const labels = lastNDaysLabels(7);
  const since = new Date(labels[0] + "T00:00:00");

  const [dueCount, learnedCount, todayReviews, pet, badges, logs, accuracyBase, course] = await Promise.all([
    prisma.userWordProgress.count({ where: { userId: user.id, due: { lte: new Date() } } }),
    prisma.userWordProgress.count({ where: { userId: user.id, reps: { gt: 0 } } }),
    prisma.reviewLog.count({ where: { userId: user.id, reviewedAt: { gte: new Date(dateStr() + "T00:00:00") } } }),
    ensurePet(user.id),
    prisma.badge.findMany({ where: { userId: user.id }, select: { code: true } }),
    prisma.reviewLog.findMany({ where: { userId: user.id, reviewedAt: { gte: since } }, select: { reviewedAt: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { totalReviews: true, correctReviews: true } }),
    prisma.course.findFirst({
      where: { language: "en" },
      orderBy: { sortOrder: "asc" },
      include: { stages: { orderBy: { sortOrder: "asc" } } },
    }),
  ]);

  const xp = xpProgress(user.xp);
  const kit = petBattleKit(pet);
  const petExpNeed = petExpForLevel(pet.level);
  const earned = new Set(badges.map((b) => b.code));
  const activity = labels.map((label) => logs.filter((l) => dateStr(l.reviewedAt) === label).length);
  const maxAct = Math.max(1, ...activity);
  const accuracy = accuracyBase && accuracyBase.totalReviews > 0 ? Math.round((accuracyBase.correctReviews / accuracyBase.totalReviews) * 100) : 0;

  const stages = course?.stages ?? [];
  const stageProgress = stages.length
    ? await prisma.stageProgress.findMany({
        where: { userId: user.id, stageId: { in: stages.map((s) => s.id) } },
        select: { stageId: true, bestStars: true },
      })
    : [];
  const byStage = new Map(stageProgress.map((p) => [p.stageId, p.bestStars]));
  const totalStars = stageProgress.reduce((sum, p) => sum + p.bestStars, 0);
  const withLock = stages.map((s, i) => {
    const prevStars = i > 0 ? byStage.get(stages[i - 1].id) ?? 0 : 1;
    return { ...s, unlocked: i === 0 || prevStars > 0, stars: byStage.get(s.id) ?? 0 };
  });
  const currentStage = withLock.find((s) => s.unlocked && s.stars === 0) ?? withLock[withLock.length - 1];
  const allCleared = withLock.length > 0 && withLock.every((s) => s.stars > 0);
  const currentHref = currentStage
    ? currentStage.kind === "grammar"
      ? `/learn/boss?stageId=${currentStage.id}`
      : `/learn/word?stageId=${currentStage.id}&size=${Math.min(15, Math.max(5, ((currentStage.wordIds as string[]) ?? []).length))}`
    : "/courses";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink">冒险营地</h1>
        <p className="text-sm text-ink-soft">
          {user.streak > 0 ? `已连续冒险 ${user.streak} 天` : "准备出发，第一关在等你"} · Lv.{xp.level}
        </p>
      </div>

      {/* 继续冒险 */}
      {course && currentStage ? (
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-ink to-ink-soft p-5 text-white shadow-lg">
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>{course.icon} {course.title}</span>
            <span>⭐ {totalStars}/{stages.length * 3}</span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                {allCleared ? "全部通关" : "当前关卡"}
              </div>
              <div className="mt-1 text-2xl font-black">{currentStage.title}</div>
              <div className="mt-1 flex gap-1 text-sm">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= currentStage.stars ? "" : "opacity-30"}>
                    ⭐
                  </span>
                ))}
              </div>
            </div>
            <div className="text-5xl animate-float">{kit.emoji}</div>
          </div>
          <Link
            href={currentHref}
            className="mt-4 block rounded-2xl bg-brand-500 py-3.5 text-center text-lg font-extrabold text-white shadow-lg shadow-brand-500/30 active:scale-[0.98]"
          >
            {allCleared ? "再战一局" : currentStage.kind === "grammar" ? "挑战语法 BOSS 👹" : "继续冒险"} →
          </Link>
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <p className="text-sm text-ink-soft">还没有可冒险的课程。</p>
          <Link href="/courses" className="mt-2 inline-block font-bold text-brand-600">去选择课程 →</Link>
        </div>
      )}

      {/* 宠物伙伴 */}
      <Link href="/pet" className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-[0.99]">
        <div className="flex items-center gap-3">
          <div className="text-4xl">{kit.emoji}</div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink">{kit.name}</span>
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-600">Lv.{kit.level}</span>
              <span className="text-[10px] text-ink-soft">心情 {pet.mood}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${Math.min(100, (pet.exp / petExpNeed) * 100)}%` }} />
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {kit.skills.map((s) => (
                <span key={s.key} className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                  {s.icon} {s.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Link>

      {/* 今日副本 + 课程 */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/learn/word?size=10" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-95">
          <div className="text-3xl">🔁</div>
          <div className="mt-1 font-bold text-ink">今日副本</div>
          <div className="text-xs text-ink-soft">{dueCount > 0 ? `${dueCount} 个词待复习` : "暂无到期，去闯关吧"}</div>
        </Link>
        <Link href="/courses" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-95">
          <div className="text-3xl">🗺️</div>
          <div className="mt-1 font-bold text-ink">冒险地图</div>
          <div className="text-xs text-ink-soft">小学 / 中考 / 高考</div>
        </Link>
      </div>

      {/* 战绩（次要信息） */}
      <div className="grid grid-cols-3 gap-2">
        <MiniStat label="今日复习" value={todayReviews} />
        <MiniStat label="已学单词" value={learnedCount} />
        <MiniStat label="正确率" value={`${accuracy}%`} />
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

      {/* 最近 7 天 */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h3 className="text-sm font-bold text-ink-soft">冒险足迹 · 最近 7 天</h3>
        <div className="mt-3 flex h-16 items-end justify-between gap-1.5">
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
