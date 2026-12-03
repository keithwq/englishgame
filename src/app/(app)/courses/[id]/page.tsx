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

  const allIds = course.stages.flatMap((s) => (s.wordIds as string[]) ?? []);
  const prog = await prisma.userWordProgress.findMany({
    where: { userId: user.id, wordId: { in: allIds } },
    select: { wordId: true, reps: true },
  });
  const learnedSet = new Set(prog.filter((p) => p.reps > 0).map((p) => p.wordId));

  return (
    <div className="space-y-5">
      <Link href="/courses" className="text-sm text-ink-soft">← 返回课程</Link>
      <div className="rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-5 text-white shadow-lg">
        <div className="text-4xl">{course.icon}</div>
        <h1 className="mt-1 text-2xl font-extrabold">{course.title}</h1>
        <p className="text-sm opacity-90">{course.description}</p>
      </div>

      {/* 模块入口 */}
      <div className="grid grid-cols-2 gap-3">
        <ModuleCard href={`/learn/word?courseId=${course.id}&size=10`} icon="📖" title="单词闯关" desc="看词/看意/听音" />
        <ModuleCard href={`/learn/listen?courseId=${course.id}&size=10`} icon="🎧" title="听力训练" desc="听发音辨单词" />
        <ModuleCard href={`/learn/grammar?courseId=${course.id}&size=10`} icon="✏️" title="语法选择" desc="单选填空" />
        <ModuleCard href={`/learn/speaking?courseId=${course.id}`} icon="🎙️" title="口语跟读" desc="AI 发音评分" />
      </div>

      {/* 闯关地图 */}
      <div>
        <h2 className="mb-3 text-lg font-extrabold text-ink">🗺️ 闯关地图</h2>
        <div className="relative space-y-3 pl-6">
          <div className="absolute left-[13px] top-2 bottom-2 w-0.5 bg-black/10" />
          {course.stages.map((s, i) => {
            const ids = (s.wordIds as string[]) ?? [];
            const learned = ids.filter((w) => learnedSet.has(w)).length;
            const locked = user.xp < s.requiredXp;
            const done = ids.length > 0 && learned >= ids.length;
            return (
              <Link
                key={s.id}
                href={locked ? "#" : `/learn/word?stageId=${s.id}&size=${Math.min(15, Math.max(5, ids.length))}`}
                className={`relative flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 transition active:scale-[0.99] ${
                  locked ? "bg-black/[0.03] ring-black/5 opacity-70" : "bg-white ring-black/5"
                }`}
              >
                <div
                  className={`absolute -left-[18px] grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-white shadow ${
                    done ? "bg-mint-500" : locked ? "bg-ink-soft" : "bg-brand-500"
                  }`}
                >
                  {locked ? "🔒" : done ? "✓" : i + 1}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-ink">{s.title}</div>
                  <div className="text-xs text-ink-soft">
                    {locked ? `需要 ${s.requiredXp} XP 解锁` : `${learned}/${ids.length} 词已掌握`}
                  </div>
                </div>
                <span className="text-2xl">{done ? "🏆" : locked ? "🔒" : "⚔️"}</span>
              </Link>
            );
          })}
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
