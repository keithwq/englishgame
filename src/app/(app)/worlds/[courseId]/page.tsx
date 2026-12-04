import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { MINIGAME_DEFS, isImplemented } from "@/game/content/minigames";
import { ENEMIES } from "@/game/content/enemies";
import { KET_WORLD } from "@/game/content/worlds";

export default async function WorldPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = (await getCurrentUser())!;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) notFound();

  const stages = await prisma.stage.findMany({ where: { courseId }, orderBy: { sortOrder: "asc" } });
  const progress = await prisma.stageProgress.findMany({
    where: { userId: user.id, stageId: { in: stages.map((s) => s.id) } },
    select: { stageId: true, bestStars: true },
  });
  const byStage = new Map(progress.map((p) => [p.stageId, p.bestStars]));

  const chapters = [...new Set(stages.map((s) => s.chapterIndex))].map((ci) => {
    const list = stages.filter((s) => s.chapterIndex === ci);
    const def = course.code === "ket" ? KET_WORLD.chapters[ci] : undefined;
    return {
      ci,
      title: list[0]?.chapterTitle ?? `第 ${ci + 1} 章`,
      hook: def?.hook ?? "遗忘雾漫过此地，词语在风里碎裂。",
      stars: list.reduce((n, s) => n + (byStage.get(s.id) ?? 0), 0),
      maxStars: list.length * 3,
      stages: list,
    };
  });

  const globalIndex = (id: string) => stages.findIndex((s) => s.id === id);
  const isUnlocked = (id: string) => {
    const i = globalIndex(id);
    if (i <= 0) return true;
    return (byStage.get(stages[i - 1].id) ?? 0) > 0;
  };

  return (
    <div className="space-y-5">
      <Link href="/camp" className="text-sm text-ink-soft">← 返回营地</Link>

      <div className="rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-4xl">{course.icon}</span>
          <div>
            <h1 className="text-xl font-extrabold">{KET_WORLD.courseCode === course.code ? KET_WORLD.title : course.title}</h1>
            <p className="text-xs opacity-90">{course.description}</p>
          </div>
        </div>
      </div>

      {chapters.map((ch) => (
        <section key={ch.ci}>
          <div className="mb-2 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-ink">{ch.title}</h2>
              <p className="mt-0.5 text-[11px] text-ink-soft">{ch.hook}</p>
            </div>
            <span className="shrink-0 text-xs font-bold text-amber-500">⭐ {ch.stars}/{ch.maxStars}</span>
          </div>
          <div className="space-y-2">
            {ch.stages.map((s) => {
              const def = MINIGAME_DEFS[s.minigame as keyof typeof MINIGAME_DEFS];
              const enemy = ENEMIES[s.enemyKey] ?? ENEMIES.mistling;
              const stars = byStage.get(s.id) ?? 0;
              const unlocked = isUnlocked(s.id);
              const implemented = isImplemented(s.minigame);
              const inner = (
                <div className={`flex items-center gap-3 rounded-2xl p-3.5 shadow-sm ring-1 ring-black/5 ${unlocked ? "bg-white" : "bg-black/[0.03] opacity-70"}`}>
                  <span className="text-2xl">{!unlocked ? "🔒" : s.mode === "boss" ? "👹" : def?.icon ?? "⚔️"}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-ink">{s.title}</span>
                      {s.mode === "boss" && <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-600">BOSS</span>}
                      {!implemented && <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[9px] text-ink-soft">建设中</span>}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-soft">
                      {def?.name ?? s.minigame} · {enemy.emoji} {enemy.name}
                    </div>
                    {unlocked && (
                      <div className="mt-0.5 text-xs leading-none">
                        {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? "" : "opacity-20"}>⭐</span>)}
                      </div>
                    )}
                  </div>
                  <span className="text-lg">{unlocked ? (stars > 0 ? "🏆" : "⚔️") : "🔒"}</span>
                </div>
              );
              if (!unlocked || !implemented) return <div key={s.id}>{inner}</div>;
              return <Link key={s.id} href={`/battle/${s.id}`} className="block active:scale-[0.99]">{inner}</Link>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}