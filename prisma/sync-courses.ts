import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import type { SeedWord } from "./seed-data";
import { SEED_COURSES } from "./seed-data";

try {
  const envText = readFileSync(".env", "utf-8");
  for (const line of envText.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
    }
  }
} catch {
  /* 没有 .env 也无妨（生产环境由 EnvironmentFile 注入） */
}

const prisma = new PrismaClient();
const BATCH_SIZE = 200;

type NormalizedWord = {
  text: string;
  meaning: string;
  phonetic: string | null;
  example: string | null;
  exampleMeaning: string | null;
  topic: string | null;
  frequency: number;
};

function loadSourceWords(c: (typeof SEED_COURSES)[number]): NormalizedWord[] {
  const rawList: SeedWord[] = c.wordFile
    ? (JSON.parse(readFileSync(resolve(process.cwd(), c.wordFile), "utf-8")) as SeedWord[])
    : (c.words ?? []);

  return rawList.map((w, i) => ({
    text: w.text,
    meaning: w.meaning,
    phonetic: w.phonetic?.trim() ? w.phonetic.trim() : null,
    example: w.example?.trim() ? w.example.trim() : null,
    exampleMeaning: w.exampleMeaning?.trim() ? w.exampleMeaning.trim() : null,
    topic: w.topic?.trim() ? w.topic.trim() : null,
    frequency: w.frequency ?? i + 1,
  }));
}

async function flushOps(ops: Promise<unknown>[]) {
  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await prisma.$transaction(ops.slice(i, i + BATCH_SIZE) as any);
  }
}

async function main() {
  console.log("=== 非破坏性增量同步 11 门课程、词库与语法题 ===");

  const [preWordIds, preCourseIds, preProgress, preLogs, preActiveUsers] = await Promise.all([
    prisma.word.findMany({ select: { id: true } }),
    prisma.course.findMany({ select: { id: true } }),
    prisma.userWordProgress.findMany({ select: { id: true, wordId: true } }),
    prisma.reviewLog.findMany({ select: { id: true, wordId: true } }),
    prisma.user.findMany({ where: { activeCourseId: { not: null } }, select: { id: true, activeCourseId: true } }),
  ]);
  const preWordSet = new Set(preWordIds.map((w) => w.id));
  const preCourseSet = new Set(preCourseIds.map((c) => c.id));
  const preOrphanProgress = preProgress.filter((p) => !preWordSet.has(p.wordId)).length;
  const preOrphanLogs = preLogs.filter((r) => !preWordSet.has(r.wordId)).length;
  const preOrphanUsers = preActiveUsers.filter(
    (u) => u.activeCourseId && !preCourseSet.has(u.activeCourseId),
  ).length;
  const preValidRefWordIds = new Set([
    ...preProgress.map((p) => p.wordId).filter((id) => preWordSet.has(id)),
    ...preLogs.map((r) => r.wordId).filter((id) => preWordSet.has(id)),
  ]);

  for (const c of SEED_COURSES) {
    const course = await prisma.course.upsert({
      where: {
        language_code: {
          language: c.language,
          code: c.code,
        },
      },
      update: {
        title: c.title,
        description: c.description,
        sortOrder: c.sortOrder,
        icon: c.icon,
      },
      create: {
        language: c.language,
        code: c.code,
        title: c.title,
        description: c.description,
        sortOrder: c.sortOrder,
        icon: c.icon,
      },
    });

    const sourceWords = loadSourceWords(c);
    const existingWords = await prisma.word.findMany({
      where: { courseId: course.id },
      select: {
        id: true,
        text: true,
        meaning: true,
        phonetic: true,
        example: true,
        exampleMeaning: true,
        topic: true,
        frequency: true,
      },
    });

    const exactMap = new Map<string, (typeof existingWords)[number]>();
    const lowerMap = new Map<string, (typeof existingWords)[number]>();
    for (const row of existingWords) {
      if (!exactMap.has(row.text)) exactMap.set(row.text, row);
      const lk = row.text.trim().toLowerCase();
      if (!lowerMap.has(lk)) lowerMap.set(lk, row);
    }

    const updateQueue: {
      id: string;
      data: {
        meaning: string;
        phonetic: string | null;
        example: string | null;
        exampleMeaning: string | null;
        topic: string | null;
        frequency: number;
      };
    }[] = [];
    const createQueue: NormalizedWord[] = [];
    const seenIds = new Set<string>();

    for (const w of sourceWords) {
      const existing = exactMap.get(w.text) ?? lowerMap.get(w.text.trim().toLowerCase());
      if (existing) {
        if (seenIds.has(existing.id)) {
          continue;
        }
        seenIds.add(existing.id);

        const nextMeaning = existing.meaning.trim() ? existing.meaning : w.meaning;
        const nextPhonetic = w.phonetic ?? existing.phonetic ?? null;

        // 成对保留 example 与 exampleMeaning：若数据库已有带中文翻译的精选例句，不被无中文翻译的词典例句覆盖
        let nextExample = existing.example ?? null;
        let nextExampleMeaning = existing.exampleMeaning ?? null;
        if (w.example && w.exampleMeaning) {
          nextExample = w.example;
          nextExampleMeaning = w.exampleMeaning;
        } else if (existing.example && existing.exampleMeaning) {
          nextExample = existing.example;
          nextExampleMeaning = existing.exampleMeaning;
        } else if (w.example) {
          nextExample = w.example;
          nextExampleMeaning = existing.exampleMeaning ?? null;
        }

        const nextTopic = w.topic ?? existing.topic ?? null;
        const nextFrequency = w.frequency;

        const changed =
          nextMeaning !== existing.meaning ||
          nextPhonetic !== existing.phonetic ||
          nextExample !== existing.example ||
          nextExampleMeaning !== existing.exampleMeaning ||
          nextTopic !== existing.topic ||
          nextFrequency !== existing.frequency;

        if (changed) {
          updateQueue.push({
            id: existing.id,
            data: {
              meaning: nextMeaning,
              phonetic: nextPhonetic,
              example: nextExample,
              exampleMeaning: nextExampleMeaning,
              topic: nextTopic,
              frequency: nextFrequency,
            },
          });
        }
      } else {
        createQueue.push(w);
      }
    }

    for (let i = 0; i < updateQueue.length; i += BATCH_SIZE) {
      const chunk = updateQueue.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        chunk.map((item) =>
          prisma.word.update({
            where: { id: item.id },
            data: item.data,
          }),
        ),
      );
    }

    for (let i = 0; i < createQueue.length; i += BATCH_SIZE) {
      const chunk = createQueue.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        chunk.map((w) =>
          prisma.word.create({
            data: {
              courseId: course.id,
              lang: c.language,
              text: w.text,
              meaning: w.meaning,
              phonetic: w.phonetic,
              example: w.example,
              exampleMeaning: w.exampleMeaning,
              topic: w.topic,
              frequency: w.frequency,
            },
          }),
        ),
      );
    }

    // 非破坏性补充语法题（仅插入不存在 prompt 的题目）
    const existingPrompts = new Set(
      (
        await prisma.grammarQuestion.findMany({
          where: { courseId: course.id },
          select: { prompt: true },
        })
      ).map((g) => g.prompt),
    );
    const newGrammar = c.grammar.filter((g) => !existingPrompts.has(g.prompt));
    if (newGrammar.length > 0) {
      await flushOps(
        newGrammar.map((g) =>
          prisma.grammarQuestion.create({
            data: {
              courseId: course.id,
              lang: c.language,
              prompt: g.prompt,
              options: g.options,
              answer: g.answer,
              explanation: g.explanation,
            },
          }),
        ),
      );
    }

    const [totalWords, withPhonetic, withExample, withExampleMeaning, withTopic] = await Promise.all([
      prisma.word.count({ where: { courseId: course.id } }),
      prisma.word.count({ where: { courseId: course.id, phonetic: { not: null } } }),
      prisma.word.count({ where: { courseId: course.id, example: { not: null } } }),
      prisma.word.count({ where: { courseId: course.id, exampleMeaning: { not: null } } }),
      prisma.word.count({ where: { courseId: course.id, topic: { not: null } } }),
    ]);

    console.log(
      `✓ ${c.code.padEnd(11)} | 总词=${String(totalWords).padStart(5)} | 音标=${String(withPhonetic).padStart(5)} | 例句=${String(withExample).padStart(5)} | 中译=${String(withExampleMeaning).padStart(4)} | 专题=${String(withTopic).padStart(5)} | 更新=${updateQueue.length} 新增=${createQueue.length} 语法+${newGrammar.length}`,
    );
  }

  // 引用完整性自检
  const [allWordIds, allCourseIds, progressRows, reviewLogs, activeUsers] = await Promise.all([
    prisma.word.findMany({ select: { id: true } }),
    prisma.course.findMany({ select: { id: true } }),
    prisma.userWordProgress.findMany({ select: { id: true, wordId: true } }),
    prisma.reviewLog.findMany({ select: { id: true, wordId: true } }),
    prisma.user.findMany({ where: { activeCourseId: { not: null } }, select: { id: true, activeCourseId: true } }),
  ]);

  const wordIdSet = new Set(allWordIds.map((w) => w.id));
  const courseIdSet = new Set(allCourseIds.map((c) => c.id));

  const missingCourseIds = [...preCourseSet].filter((id) => !courseIdSet.has(id));
  const missingRefWordIds = [...preValidRefWordIds].filter((id) => !wordIdSet.has(id));

  const orphanProgress = progressRows.filter((p) => !wordIdSet.has(p.wordId)).length;
  const orphanLogs = reviewLogs.filter((r) => !wordIdSet.has(r.wordId)).length;
  const orphanUsers = activeUsers.filter(
    (u) => u.activeCourseId && !courseIdSet.has(u.activeCourseId),
  ).length;

  console.log(
    `\n=== 完整性校验 ===\nCourse=${allCourseIds.length} (保留原ID=${preCourseSet.size - missingCourseIds.length}/${preCourseSet.size}), Word=${allWordIds.length} (保留引用WordID=${preValidRefWordIds.size - missingRefWordIds.length}/${preValidRefWordIds.size})`,
  );
  console.log(
    `UserWordProgress=${progressRows.length} (孤儿=${orphanProgress}, 同步前=${preOrphanProgress}), ReviewLog=${reviewLogs.length} (孤儿=${orphanLogs}, 同步前=${preOrphanLogs}), User.activeCourseId孤儿=${orphanUsers} (同步前=${preOrphanUsers})`,
  );

  if (
    missingCourseIds.length > 0 ||
    missingRefWordIds.length > 0 ||
    orphanProgress > preOrphanProgress ||
    orphanLogs > preOrphanLogs ||
    orphanUsers > preOrphanUsers
  ) {
    throw new Error("检测到 Course.id/Word.id 丢失或新增孤儿引用，同步校验失败！");
  }
}

main()
  .catch((e) => {
    console.error("Sync failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
