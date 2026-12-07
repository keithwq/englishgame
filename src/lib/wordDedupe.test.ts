import test from "node:test";
import assert from "node:assert/strict";
import { dedupeInscribedWords, dedupeWordsByText } from "./wordDedupe";

test("dedupeWordsByText 按小写词形去重并保留更有学习进度的条目", () => {
  const input = [
    {
      id: "w-high",
      text: "August",
      meaning: "八月",
      phonetic: null,
      example: null,
      progress: null,
    },
    {
      id: "w-ket",
      text: "august ",
      meaning: "八月",
      phonetic: "/ˈɔːɡəst/",
      example: "In August we travel.",
      progress: { reps: 2, isFavorite: true, wrongCount: 1, everWrong: true, state: 2 },
    },
    {
      id: "w-ability",
      text: "ability",
      meaning: "能力",
      phonetic: "/əˈbɪləti/",
      example: null,
      progress: { reps: 1, isFavorite: false, wrongCount: 0, everWrong: false, state: 1 },
    },
    {
      id: "w-ability-dup",
      text: "Ability",
      meaning: "才能",
      phonetic: null,
      example: null,
      progress: null,
    },
  ];

  const out = dedupeWordsByText(input);
  assert.equal(out.length, 2);
  assert.equal(out[0]?.id, "w-ket");
  assert.equal(out[0]?.progress?.isFavorite, true);
  assert.equal(out[1]?.id, "w-ability");
});

test("dedupeInscribedWords 按小写词形去重并合并 everWrong 与音标信息", () => {
  const input = [
    { word: "The", meaning: "这/那", phonetic: null, everWrong: false },
    { word: "the", meaning: "定冠词", phonetic: "/ðə/", everWrong: true },
    { word: "alibi", meaning: "不在场证明", phonetic: "/ˈælɪbaɪ/", everWrong: false },
  ];

  const out = dedupeInscribedWords(input);
  assert.equal(out.length, 2);
  assert.equal(out[0]?.word.toLowerCase(), "the");
  assert.equal(out[0]?.everWrong, true);
  assert.equal(out[0]?.phonetic, "/ðə/");
  assert.equal(out[1]?.word, "alibi");
});
