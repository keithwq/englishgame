import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { xpProgress, ensurePet } from "@/lib/gamification";
import { petBattleKit, petExpForLevel } from "@/lib/battle";
import { MINIGAME_DEFS } from "@/game/content/minigames";

export default async function CampPage() {
  const user = (await getCurrentUser())!;
  const [pet, courses, stages, progressRows, lastSession] = await Promise.all([
    ensurePet(user.id),
    prisma.course.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.stage.findMany({
      select: { id: true, courseId: true, sortOrder: true, title: true, chapterTitle: true, minigame: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.stageProgress.findMany({ where: { userId: user.id }, select: { stageId: true, bestStars: true } }),
    prisma.studySession.findFirst({
      where: { userId: user.id, courseId: { not: null } },
      orderBy: { startedAt: "desc" },
      select: { courseId: true },
    }),
  ]);

  const kit = petBattleKit(pet);
  const xp = xpProgress(user.xp);
  const petNeed = petExpForLevel(pet.level);
  const byStage = new Map(progressRows.map((p) => [p.stageId, p.bestStars]));

  const world = courses.find((c) => c.id === lastSession?.courseId) ?? courses[0];
  const worldStages = stages.filter((s) => s.courseId === world?.id);
  let currentStage = worldStages[0];
  for (let i = 0; i < worldStages.length; i++) {
    const prevStars = i > 0 ? byStage.get(worldStages[i - 1].id) ?? 0 : 1;
    const unlocked = i === 0 || prevStars > 0;
    const stars = byStage.get(worldStages[i].id) ?? 0;
    if (unlocked && stars === 0) { currentStage = worldStages[i]; break; }
    if (i === worldStages.length - 1) currentStage = worldStages[i];
  }

  const worldStats = courses.map((c) => {
    const list = stages.filter((s) => s.courseId === c.id);
    const stars = list.reduce((n, s) => n + (byStage.get(s.id) ?? 0), 0);
    return { course: c, stages: list.length, stars, maxStars: list.length * 3 };
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink">冒险营地</h1>
        <p className="text-sm text-ink-soft">
          {user.streak > 0 ? `已连续冒险 ${user.streak} 天` : "准备出发"} · Lv.{xp.level} · 🪙 {user.coins}
        </p>
      </div>

      {world && (
        <Link href={`/worlds/${world.id}`} className="block overflow-hidden rounded-3xl bg-gradient-to-br from-ink to-ink-soft p-5 text-white shadow-lg">
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>{world.icon} {world.title}</span>
            <span>Lv.{xp.level}</span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">继续冒险</div>
              <div className="mt-1 text-2xl font-black">{currentStage?.title ?? "选择世界"}</div>
              {currentStage && <div className="mt-1 text-xs opacity-80">{MINIGAME_DEFS[currentStage.minigame as keyof typeof MINIGAME_DEFS]?.name ?? "试炼"}</div>}
            </div>
            <div className="animate-float text-5xl">{kit.emoji}</div>
          </div>
          <div className="mt-4 rounded-2xl bg-brand-500 py-3.5 text-center text-lg font-extrabold shadow-lg shadow-brand-500/30">继续冒险 →</div>
        </Link>
      )}

      <div>
        <h2 className="mb-2 text-sm font-bold text-ink-soft">选择世界</h2>
        <div className="space-y-2.5">
          {worldStats.map(({ course, stages: count, stars, maxStars }) => (
            <Link key={course.id} href={`/worlds/${course.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-[0.99]">
              <span className="text-3xl">{course.icon}</span>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">{course.title}</span>
                  <span className="text-xs font-bold text-amber-500">⭐ {stars}/{maxStars}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${maxStars ? Math.round((stars / maxStars) * 100) : 0}%` }} />
                </div>
                <div className="mt-1 text-[10px] text-ink-soft">{count} 关 · {course.description.slice(0, 22)}…</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <Link href="/pet" className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <span className="text-4xl">{kit.emoji}</span>
        <div className="flex-1">
          <div className="font-bold text-ink">{kit.name} <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] text-brand-600">Lv.{pet.level}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-gradient-to-r from-mint-400 to-mint-600" style={{ width: `${Math.min(100, (pet.exp / petNeed) * 100)}%` }} />
          </div>
          <div className="mt-1 text-[10px] text-ink-soft">心情 {pet.mood} · 🛡️{kit.shield} 💡{kit.hint} ⏳{kit.slow}</div>
        </div>
      </Link>
    </div>
  );
}