import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getCurrentUser())!;
  const course = await prisma.course.findUnique({
    where: { id },
    include: { stages: { orderBy: { sortOrder: "asc" } } },
  });
  if (!course) notFound();

  const stageProgress = await prisma.stageProgress.findMany({
    where: { userId: user.id, stageId: { in: course.stages.map((s) => s.id) } },
    select: { stageId: true, bestStars: true, attempts: true },
  });
  const byStage = new Map(stageProgress.map((p) => [p.stageId, p]));
  const totalStars = stageProgress.reduce((sum, p) => sum + p.bestStars, 0);

  // 通关式解锁：第一关常开，之后需要上一关至少 1 星
  const stages = course.stages.map((s, i) => {
    const prev = i > 0 ? byStage.get(course.stages[i - 1].id) : null;
    const unlocked = i === 0 || (prev?.bestStars ?? 0) > 0;
    const stars = byStage.get(s.id)?.bestStars ?? 0;
    return { ...s, unlocked, stars };
  });
  const current = stages.find((s) => s.unlocked && s.stars === 0) ?? stages[stages.length - 1];

  const stageHref = (s: (typeof stages)[number]) =>
    s.kind === "grammar"
      ? `/learn/boss?stageId=${s.id}`
      : `/learn/word?stageId=${s.id}&size=${Math.min(15, Math.max(5, ((s.wordIds as string[]) ?? []).length))}`;

  return (
    <div className="space-y-5">
      <Link href="/courses" className="text-sm text-ink-soft">
        ← 返回课程
      </Link>

      <div className="rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-5 text-white shadow-lg">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-4xl">{course.icon}</div>
            <h1 className="mt-1 text-2xl font-extrabold">{course.title}</h1>
            <p className="text-sm opacity-90">{course.description}</p>
          </div>
          <div className="rounded-2xl bg-white/20 px-3 py-2 text-center">
            <div className="text-lg font-black">
              ⭐ {totalStars}/{course.stages.length * 3}
            </div>
            <div className="text-[10px] opacity-90">已收集星星</div>
          </div>
        </div>
        {current && (
          <Link
            href={stageHref(current)}
            className="mt-4 block rounded-2xl bg-white py-3 text-center text-base font-extrabold text-brand-600 shadow active:scale-[0.98]"
          >
            {current.kind === "grammar"
              ? current.stars > 0
                ? "再战语法 BOSS"
                : "挑战语法 BOSS 👹"
              : current.stars > 0
                ? "继续挑战"
                : "开始第 " + (current.sortOrder + 1) + " 关"}{" "}
            →
          </Link>
        )}
      </div>

      {/* 闯关地图 */}
      <div>
        <h2 className="mb-3 text-lg font-extrabold text-ink">🗺️ 冒险地图</h2>
        <div className="relative space-y-3 pl-6">
          <div className="absolute bottom-2 left-[13px] top-2 w-0.5 bg-black/10" />
          {stages.map((s, i) => {
            const isCurrent = current?.id === s.id;
            return (
              <Link
                key={s.id}
                href={s.unlocked ? stageHref(s) : "#"}
                className={`relative flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 transition active:scale-[0.99] ${
                  s.unlocked ? "bg-white ring-black/5" : "bg-black/[0.03] ring-black/5 opacity-70"
                } ${isCurrent ? "ring-2 ring-brand-400" : ""}`}
              >
                <div
                  className={`absolute -left-[18px] grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-white shadow ${
                    s.stars > 0 ? "bg-mint-500" : s.unlocked ? "bg-brand-500" : "bg-ink-soft"
                  }`}
                >
                  {!s.unlocked ? "🔒" : s.stars > 0 ? "✓" : i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink">{s.title}</span>
                    {isCurrent && (
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-600">当前</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-soft">
                    {!s.unlocked
                      ? s.kind === "grammar"
                        ? "通关全部单词关后解锁"
                        : "先通关上一关"
                      : s.stars > 0
                        ? "已通关，可再挑战刷星"
                        : s.kind === "grammar"
                          ? "击败 BOSS 赢取星星"
                          : "点击开始战斗"}
                  </div>
                  {s.unlocked && (
                    <div className="mt-1 text-sm leading-none">
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={n <= s.stars ? "" : "opacity-20"}>
                          ⭐
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-2xl">
                  {!s.unlocked ? "🔒" : s.kind === "grammar" ? (s.stars > 0 ? "🏆" : "👹") : s.stars > 0 ? "🏆" : "⚔️"}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 训练场：保留原有四个模块 */}
      <div>
        <h2 className="mb-3 text-sm font-bold text-ink-soft">🏕️ 训练场（不消耗生命）</h2>
        <div className="grid grid-cols-2 gap-3">
          <ModuleCard href={`/learn/word?courseId=${course.id}&size=10`} icon="📖" title="单词练习" desc="看词/看意/听音" />
          <ModuleCard href={`/learn/listen?courseId=${course.id}&size=10`} icon="🎧" title="听力训练" desc="听发音辨单词" />
          <ModuleCard href={`/learn/grammar?courseId=${course.id}&size=10`} icon="✏️" title="语法选择" desc="单选填空" />
          <ModuleCard href={`/learn/speaking?courseId=${course.id}`} icon="🎙️" title="口语跟读" desc="AI 发音评分" />
        </div>
      </div>
    </div>
  );
}

function ModuleCard({ href, icon, title, desc }: { href: string; icon: string; title: string; desc: string }) {
  return (
    <Link href={href} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-95">
      <div className="text-3xl">{icon}</div>
      <div className="mt-1 font-bold text-ink">{title}</div>
      <div className="text-xs text-ink-soft">{desc}</div>
    </Link>
  );
}
