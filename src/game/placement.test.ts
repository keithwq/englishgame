import { test } from "node:test";
import assert from "node:assert/strict";
import { PLACEMENT_QUESTIONS, recommendCourseCode } from "./placement";

test("定级题共 6 题且全错推荐小学启蒙", () => {
  assert.equal(PLACEMENT_QUESTIONS.length, 6);
  const res = recommendCourseCode([-1, -1, -1, -1, -1, -1]);
  assert.equal(res.courseCode, "primary");
});

test("仅答对基础与 KET 题推荐 ket", () => {
  const answers = PLACEMENT_QUESTIONS.map((q) => (q.tier <= 2 ? q.answer : -1));
  const res = recommendCourseCode(answers);
  assert.equal(res.courseCode, "ket");
});

test("答对初中题但高阶题未对推荐 middle", () => {
  const answers = PLACEMENT_QUESTIONS.map((q) => (q.tier <= 3 ? q.answer : -1));
  const res = recommendCourseCode(answers);
  assert.equal(res.courseCode, "middle");
});

test("全部答对推荐 high", () => {
  const answers = PLACEMENT_QUESTIONS.map((q) => q.answer);
  const res = recommendCourseCode(answers);
  assert.equal(res.courseCode, "high");
});
