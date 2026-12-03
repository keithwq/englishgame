import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { SEED_COURSES } from "./seed-data";

// tsx 直跑时不会自动加载 .env，手动读入（不覆盖已存在的环境变量）
try {
  const envText = readFileSync(".env", "utf-8");
  for (const line of envText.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
    }
  }
} catch {
  /* 没有 .env 也无妨，依赖已注入的环境变量 */
}

const prisma = new PrismaClient();

const STAGE_SIZE = 15; // 每关 15 个单词（闯关地图）

async function main() {
  // 清空旧数据（保留用户数据）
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

    const words = [];
    for (const w of c.words) {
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
          },
        }),
      );
    }

    // 把单词切成闯关地图的关卡
    for (let i = 0; i < words.length; i += STAGE_SIZE) {
      const chunk = words.slice(i, i + STAGE_SIZE);
      const idx = i / STAGE_SIZE;
      await prisma.stage.create({
        data: {
          courseId: course.id,
          title: `第 ${idx + 1} 关`,
          sortOrder: idx,
          requiredXp: idx * 50,
          wordIds: chunk.map((w) => w.id),
        },
      });
    }

    // 期末单词 BOSS：通关单词关后解锁，拼词决战
    const wordStageCount = Math.ceil(words.length / STAGE_SIZE);
    await prisma.stage.create({
      data: {
        courseId: course.id,
        title: "单词 BOSS",
        sortOrder: wordStageCount,
        requiredXp: 0,
        kind: "grammar",
        wordIds: [],
      },
    });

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

    console.log(`✓ ${c.title}: ${words.length} 单词 / ${c.grammar.length} 语法题 / ${Math.ceil(words.length / STAGE_SIZE)} 关`);
  }
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
