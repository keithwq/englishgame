import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export default async function CoursesPage() {
  const user = (await getCurrentUser())!;
  const courses = await prisma.course.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { words: true, stages: true, questions: true } } },
  });

  const progress = await prisma.userWordProgress.findMany({
    where: { userId: user.id },
    select: { word: { select: { courseId: true } }, reps: true, due: true },
  });
  const learned: Record<string, number> = {};
  const due: Record<string, number> = {};
  for (const p of progress) {
    if (p.reps > 0) learned[p.word.courseId] = (learned[p.word.courseId] ?? 0) + 1;
    if (p.due.getTime() <= Date.now()) due[p.word.courseId] = (due[p.word.courseId] ?? 0) + 1;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-ink">选择课程</h1>
      <div className="space-y-3">
        {courses.map((c) => {
          const total = c._count.words;
          const ln = learned[c.id] ?? 0;
          const pct = total ? Math.round((ln / total) * 100) : 0;
          const comingSoon = c.language !== "en";
          return (
            <Link
              key={c.id}
              href={comingSoon ? "#" : `/courses/${c.id}`}
              className={`block rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition active:scale-[0.99] ${comingSoon ? "opacity-70" : ""}`}
            >
              <div className="flex items-center gap-3">
                <span className="text-4xl">{c.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-ink">{c.title}</h2>
                    {comingSoon && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] text-ink-soft">即将上线</span>}
                  </div>
                  <p className="text-xs text-ink-soft">{c.description}</p>
                </div>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-ink-soft">
                  <span>{ln}/{total} 词 · {c._count.stages} 关 · {c._count.questions} 语法</span>
                  {due[c.id] > 0 && <span className="font-bold text-brand-600">{due[c.id]} 待复习</span>}
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
