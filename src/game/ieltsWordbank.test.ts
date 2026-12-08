import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildChapterTwoUnits, isChapterTwoTopicNode } from "./chapterTwo";

type RawWordEntry = {
  text: string;
  meaning: string;
  phonetic?: string;
  example?: string;
  exampleMeaning?: string;
  topic?: string;
  frequency?: number;
};

test("data/words/ielts.json 满足 >= 2500 真实考纲词库规模、去重、音标例句覆盖与专题完整度", () => {
  const filePath = resolve(process.cwd(), "data/words/ielts.json");
  const items = JSON.parse(readFileSync(filePath, "utf-8")) as RawWordEntry[];

  assert.ok(
    items.length >= 2500,
    `雅思词库词数应 >= 2500（严禁 250-300 截断），实际=${items.length}`,
  );

  const seen = new Set<string>();
  const topics = new Set<string>();
  let withPhonetic = 0;
  let withExample = 0;

  for (const [idx, item] of items.entries()) {
    const clean = item.text.trim();
    assert.ok(clean.length >= 2, `第 ${idx} 条词条 text 非法: ${item.text}`);
    const low = clean.toLowerCase();
    assert.ok(!seen.has(low), `存在重复词条（大小写不敏感）: ${clean}`);
    seen.add(low);

    assert.ok(item.meaning && item.meaning.trim().length > 0, `${clean} 缺少释义`);
    assert.ok(item.topic && item.topic.trim().length > 0, `${clean} 缺少真实 topic`);
    topics.add(item.topic.trim());

    if (item.phonetic && item.phonetic.trim().length > 0) withPhonetic += 1;
    if (item.example && item.example.trim().length > 0) withExample += 1;
  }

  assert.ok(withPhonetic / items.length >= 0.95, "音标覆盖率应 >= 95%");
  assert.ok(withExample / items.length >= 0.75, "例句覆盖率应 >= 75%");
  assert.ok(topics.size >= 6, `应至少包含 6 个真实专题，实际=${topics.size}`);

  const units = buildChapterTwoUnits({
    courseCode: "ielts",
    ageTier: "global",
    words: items.map((w, i) => ({
      id: `ielts_${i}`,
      text: w.text,
      meaning: w.meaning,
      phonetic: w.phonetic ?? null,
      example: w.example ?? null,
      topic: w.topic ?? null,
      frequency: w.frequency ?? i + 1,
    })),
    clearedStars: {},
    chapter1Cleared: true,
  });

  assert.ok(units.length >= 6, `第二章应基于真实 topic 生成 >= 6 个专题关卡，实际=${units.length}`);
  assert.ok(units.every((u) => isChapterTwoTopicNode(u.nodeKey)));
  assert.equal(
    units.reduce((sum, u) => sum + u.wordCount, 0),
    items.length,
    "第二章专题词数合计必须 100% 覆盖雅思全量词库",
  );
});
