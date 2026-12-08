import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import type { SeedWord } from "./seed-data";
import { SEED_COURSES } from "./seed-data";

const KET_TOPICS: { name: string; count: number }[] = [
  { name: "家庭与朋友", count: 14 },
  { name: "学校", count: 14 },
  { name: "食物与饮料", count: 30 },
  { name: "日常活动", count: 28 },
  { name: "地点与旅行", count: 39 },
  { name: "动物", count: 18 },
  { name: "天气与自然", count: 17 },
  { name: "身体与健康", count: 19 },
  { name: "衣着", count: 14 },
  { name: "爱好与娱乐", count: 18 },
  { name: "颜色与描述", count: 34 },
  { name: "时间与数字", count: 16 },
  { name: "常见动词", count: 36 },
];

try {
  const envText = readFileSync(".env", "utf-8");
  for (const line of envText.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
    }
  }
} catch {
  /* 没有 .env 也无妨 */
}

const prisma = new PrismaClient();

async function main() {
  await prisma.stage.deleteMany();
  await prisma.grammarQuestion.deleteMany();
  await prisma.word.deleteMany();
  await prisma.course.deleteMany();

  for (const c of SEED_COURSES) {
    const course = await prisma.course.create({
      data: {
        language: c.language,
        code: c.code,
        title: c.title,
        description: c.description,
        sortOrder: c.sortOrder,
        icon: c.icon,
      },
    });

    // 解析词数据源：优先 wordFile（JSON），否则走 words 硬编码数组
    let sourceWords: { text: string; meaning: string; phonetic: string | null; example: string | null; exampleMeaning: string | null; topic: string | null; frequency: number }[];
    if (c.wordFile) {
      const absPath = resolve(process.cwd(), c.wordFile);
      const raw = readFileSync(absPath, "utf-8");
      const parsed = JSON.parse(raw) as SeedWord[];
      sourceWords = parsed.map((w, i) => ({
        text: w.text,
        meaning: w.meaning,
        phonetic: w.phonetic ?? null,
        example: w.example ?? null,
        exampleMeaning: w.exampleMeaning ?? null,
        topic: w.topic?.trim() ? w.topic.trim() : null,
        frequency: w.frequency ?? i + 1,
      }));
      console.log(`  📂 从 ${c.wordFile} 加载 ${sourceWords.length} 词`);
    } else {
      const arr = c.words ?? [];
      sourceWords = arr.map((w, i) => ({
        text: w.text,
        meaning: w.meaning,
        phonetic: w.phonetic ?? null,
        example: w.example ?? null,
        exampleMeaning: w.exampleMeaning ?? null,
        topic: w.topic?.trim() ? w.topic.trim() : null,
        frequency: w.frequency ?? i + 1,
      }));
    }

    // 话题分配：仅对老的硬编码词表生效，wordFile 模式跳过（话题由源数据决定或留空）
    let topicCursor = 0;
    let topicLeft = KET_TOPICS[0]?.count ?? 0;
    const useTopics = !c.wordFile && c.code === "ket";

    if (useTopics) {
      const topicTotal = KET_TOPICS.reduce((n, t) => n + t.count, 0);
      if (sourceWords.length !== topicTotal) {
        throw new Error(`KET 词库与话题词数不一致: ${sourceWords.length} != ${topicTotal}`);
      }
    }

    const words = [];
    for (const w of sourceWords) {
      let topic: string | null = w.topic;
      if (!topic && useTopics && KET_TOPICS.length > 0) {
        while (topicLeft === 0 && topicCursor < KET_TOPICS.length - 1) {
          topicCursor += 1;
          topicLeft = KET_TOPICS[topicCursor].count;
        }
        topic = KET_TOPICS[topicCursor]?.name ?? null;
        topicLeft -= 1;
      }
      words.push(
        await prisma.word.create({
          data: {
            courseId: course.id,
            lang: c.language,
            text: w.text,
            meaning: w.meaning,
            phonetic: w.phonetic,
            example: w.example,
            exampleMeaning: w.exampleMeaning,
            frequency: w.frequency,
            topic,
          },
        }),
      );
    }

    for (const g of c.grammar) {
      await prisma.grammarQuestion.create({
        data: {
          courseId: course.id,
          lang: c.language,
          prompt: g.prompt,
          options: g.options,
          answer: g.answer,
          explanation: g.explanation,
        },
      });
    }

    console.log(`✓ ${c.title}: ${words.length} 词`);
  }
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
