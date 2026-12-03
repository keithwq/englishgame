import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { buildWordQuestionsFromDb, type DbWord } from "@/lib/question";
import { ensurePet } from "@/lib/gamification";
import { maxHeartsFor, petBattleKit } from "@/lib/battle";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  type: z.enum(["word", "grammar"]).default("word"),
  courseId: z.string().optional(),
  stageId: z.string().optional(),
  size: z.number().int().min(5).max(30).default(10),
  questionType: z.enum(["choose_meaning", "choose_word", "listen"]).optional(),
});

export async function POST(req: Request) {
  const body = (await readJson<z.infer<typeof schema>>(req)) ?? {};
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");
  const { type, courseId, stageId, size, questionType } = parsed.data;

  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  if (type === "grammar") {
    let cid = courseId;
    let stageMeta: { id: string; title: string; index: number; total: number; courseTitle: string } | null = null;
    if (stageId) {
      const stage = await prisma.stage.findUnique({
        where: { id: stageId },
        select: { id: true, title: true, sortOrder: true, courseId: true, kind: true, course: { select: { title: true } } },
      });
      if (!stage) return fail("关卡不存在", 404);
      if (stage.kind !== "grammar") return fail("该关卡不是 BOSS 关", 400);
      cid = stage.courseId;
      const [before, total] = await Promise.all([
        prisma.stage.count({ where: { courseId: stage.courseId, sortOrder: { lt: stage.sortOrder } } }),
        prisma.stage.count({ where: { courseId: stage.courseId } }),
      ]);
      stageMeta = { id: stage.id, title: stage.title, index: before + 1, total, courseTitle: stage.course.title };
    }
    if (!cid) {
      const c = await prisma.course.findFirst({ where: { questions: { some: {} } }, select: { id: true } });
      if (!c) return fail("暂无语法题");
      cid = c.id;
    }
    const qs = await prisma.grammarQuestion.findMany({ where: { courseId: cid } });
    const shuffled = qs.sort(() => Math.random() - 0.5).slice(0, stageId ? Math.max(size, 10) : size);
    const session = await prisma.studySession.create({
      data: { userId: user.id, courseId: cid, type: "grammar" },
      select: { id: true },
    });
    const pet = await ensurePet(user.id);
    const kit = petBattleKit(pet);
    // BOSS 血量：答对约 70% 才能击败，留出容错但不无限试错
    const bossHp = stageId ? Math.max(3, Math.ceil(shuffled.length * 0.7)) : null;
    return ok({
      sessionId: session.id,
      type: "grammar",
      questions: shuffled.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options as string[],
        answer: q.answer,
        explanation: q.explanation,
      })),
      stage: stageMeta,
      battle: {
        maxHearts: maxHeartsFor(kit),
        shield: kit.shield,
        hints: kit.hints,
        skills: kit.skills,
        pet: { emoji: kit.emoji, name: kit.name, level: kit.level },
      },
      boss: bossHp ? { hp: bossHp, maxHp: bossHp } : null,
    });
  }

  // ===== word session =====
  // 1. 确定候选单词 id（先到期，后新词）
  let candidateIds: string[] = [];
  let stageMeta: { id: string; title: string; index: number; total: number; courseTitle: string } | null = null;
  let bossStage = false;
  if (stageId) {
    const stage = await prisma.stage.findUnique({
      where: { id: stageId },
      select: { id: true, title: true, sortOrder: true, kind: true, wordIds: true, courseId: true, course: { select: { title: true } } },
    });
    if (!stage) return fail("关卡不存在", 404);
    const [before, total] = await Promise.all([
      prisma.stage.count({ where: { courseId: stage.courseId, sortOrder: { lt: stage.sortOrder } } }),
      prisma.stage.count({ where: { courseId: stage.courseId } }),
    ]);
    stageMeta = { id: stage.id, title: stage.title, index: before + 1, total, courseTitle: stage.course.title };
    if (stage.kind === "grammar") {
      // 语法 BOSS 改为拼词决战：从本课程词库随机抽 10 个词
      bossStage = true;
      const pool = await prisma.word.findMany({ where: { courseId: stage.courseId }, select: { id: true } });
      candidateIds = pool
        .sort(() => Math.random() - 0.5)
        .slice(0, 10)
        .map((w) => w.id);
    } else {
      candidateIds = (stage.wordIds as string[]) ?? [];
    }
  } else if (courseId) {
    const words = await prisma.word.findMany({ where: { courseId }, orderBy: { frequency: "asc" }, select: { id: true } });
    candidateIds = words.map((w) => w.id);
  } else {
    const due = await prisma.userWordProgress.findMany({
      where: { userId: user.id, due: { lte: new Date() } },
      orderBy: { due: "asc" },
      take: size * 2,
      select: { wordId: true },
    });
    const dueIds = due.map((d) => d.wordId);
    const startedWordIds = await prisma.userWordProgress.findMany({ where: { userId: user.id }, select: { wordId: true } });
    const startedSet = new Set(startedWordIds.map((p) => p.wordId));
    const newWords = await prisma.word.findMany({
      where: { id: { notIn: [...startedSet] } },
      orderBy: { frequency: "asc" },
      take: size * 2,
      select: { id: true },
    });
    candidateIds = [...dueIds, ...newWords.map((w) => w.id)];
  }

  // 去重，保持顺序
  candidateIds = [...new Set(candidateIds)].slice(0, size);
  if (candidateIds.length === 0) return fail("没有可学习的单词，请先选择课程或关卡", 400);

  const selected = await prisma.word.findMany({
    where: { id: { in: candidateIds } },
    select: { id: true, courseId: true, text: true, meaning: true, phonetic: true, example: true },
  });
  const order = new Map(candidateIds.map((id, i) => [id, i]));
  selected.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  // 按课程分组出题，干扰项来自同课程
  const byCourse = new Map<string, DbWord[]>();
  for (const w of selected) {
    const arr = byCourse.get(w.courseId) ?? [];
    arr.push(w);
    byCourse.set(w.courseId, arr);
  }
  let questions = [] as ReturnType<typeof buildWordQuestionsFromDb>;
  for (const [cid, words] of byCourse) {
    const pool = await prisma.word.findMany({
      where: { courseId: cid },
      select: { id: true, text: true, meaning: true, phonetic: true, example: true },
    });
    questions.push(...buildWordQuestionsFromDb(words, { type: questionType, distractorPool: pool }));
  }
  // 打乱题目顺序（但保持每道题内部选项已打乱）
  questions = questions.sort(() => Math.random() - 0.5);

  const session = await prisma.studySession.create({
    data: { userId: user.id, courseId: selected[0]?.courseId, type: "word" },
    select: { id: true },
  });

  const pet = await ensurePet(user.id);
  const kit = petBattleKit(pet);

  // 拼词战斗：敌人血量约 70% 题量，拼对即造成伤害
  const enemyMax = Math.max(3, Math.ceil(questions.length * 0.7));

  return ok({
    sessionId: session.id,
    type: "word",
    questions,
    stage: stageMeta,
    bossStage,
    boss: { hp: enemyMax, maxHp: enemyMax },
    battle: {
      maxHearts: maxHeartsFor(kit),
      shield: kit.shield,
      hints: kit.hints,
      skills: kit.skills,
      pet: { emoji: kit.emoji, name: kit.name, level: kit.level },
    },
  });
}
