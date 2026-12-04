import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { SEED_COURSES } from "./seed-data";
import { KET_WORLD, templateWorld, type WorldDef } from "../src/game/content/worlds";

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

    const world: WorldDef = c.code === "ket" ? KET_WORLD : templateWorld(c.code, c.words.length);
    const topics = world.chapters.flatMap((ch) => ch.topics);

    if (c.code === "ket") {
      const topicTotal = world.chapters.reduce((n, ch) => n + ch.topics.reduce((m, t) => m + t.count, 0), 0);
      if (c.words.length !== topicTotal) {
        throw new Error(`KET 词库与话题词数不一致: ${c.words.length} != ${topicTotal}`);
      }
    }

    const words = [];
    let topicCursor = 0;
    let topicLeft = topics[0]?.count ?? 0;
    for (const w of c.words) {
      let topic: string | null = null;
      if (c.code === "ket" && topics.length > 0) {
        while (topicLeft === 0 && topicCursor < topics.length - 1) {
          topicCursor += 1;
          topicLeft = topics[topicCursor].count;
        }
        topic = topics[topicCursor]?.name ?? null;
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

    let sortOrder = 0;
    let wordCursor = 0;
    for (let ci = 0; ci < world.chapters.length; ci++) {
      const ch = world.chapters[ci];
      const chapterTotal = ch.topics.reduce((n, t) => n + t.count, 0);
      const chapterWords = words.slice(wordCursor, wordCursor + chapterTotal);
      wordCursor += chapterTotal;

      let chapterCursor = 0;
      for (let si = 0; si < ch.stages.length; si++) {
        const st = ch.stages[si];
        const slice = chapterWords.slice(chapterCursor, chapterCursor + st.wordCount);
        chapterCursor += st.wordCount;
        await prisma.stage.create({
          data: {
            courseId: course.id,
            title: `${ch.title}·${si + 1}`,
            sortOrder: sortOrder++,
            kind: "battle",
            mode: "battle",
            minigame: st.minigame,
            enemyKey: st.enemyKey,
            chapterIndex: ci,
            chapterTitle: ch.title,
            wordIds: slice.map((w) => w.id),
          },
        });
      }

      await prisma.stage.create({
        data: {
          courseId: course.id,
          title: `${ch.title}·BOSS`,
          sortOrder: sortOrder++,
          kind: "boss",
          mode: "boss",
          minigame: "spell",
          enemyKey: ch.boss.enemyKey,
          chapterIndex: ci,
          chapterTitle: ch.title,
          wordIds: chapterWords.map((w) => w.id),
        },
      });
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

    console.log(`✓ ${c.title}: ${words.length} 词 / ${world.chapters.length} 章 / ${sortOrder} 关`);
  }
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
