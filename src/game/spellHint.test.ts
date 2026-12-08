import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSubmittedSpellWord,
  findKeyboardSpellTile,
  getSpellSlotSizing,
  isTextInputTarget,
  reconcileSpellSelection,
} from "./spellHint";

test("motive 提示填入 o 后，字母池对应 1 个 o 块禁用且剩余可正常拼出目标词", () => {
  const spellHoles = [1, 3, 4]; // o, i, v
  const spellTiles = [
    { id: 0, ch: "o" },
    { id: 1, ch: "i" },
    { id: 2, ch: "v" },
    { id: 3, ch: "a" },
    { id: 4, ch: "e" },
    { id: 5, ch: "r" },
  ];

  const res = reconcileSpellSelection({
    targetWord: "motive",
    spellHoles,
    spellTiles,
    autoFilledIndices: [1],
    pickedTileIds: [],
  });

  assert.deepEqual(res.remainingHoles, [3, 4]);
  assert.deepEqual(res.autoFilledTileIds, [0]);
  assert.deepEqual(res.sanitizedPickedTileIds, []);

  const word = buildSubmittedSpellWord("motive", res.remainingHoles, spellTiles, [1, 2]);
  assert.equal(word, "motive");
});

test("重复字母词 alibi 使用 1 次提示只消耗 1 个 i，用 2 次才消耗 2 个 i", () => {
  const spellHoles = [1, 2, 4]; // l, i, i
  const spellTiles = [
    { id: 10, ch: "i" },
    { id: 11, ch: "l" },
    { id: 12, ch: "i" },
    { id: 13, ch: "t" },
    { id: 14, ch: "a" },
  ];

  const afterFirst = reconcileSpellSelection({
    targetWord: "alibi",
    spellHoles,
    spellTiles,
    autoFilledIndices: [2],
    pickedTileIds: [],
  });
  assert.deepEqual(afterFirst.remainingHoles, [1, 4]);
  assert.equal(afterFirst.autoFilledTileIds.length, 1);
  assert.deepEqual(afterFirst.autoFilledTileIds, [10]);
  // 第二个 i (id=12) 仍然可选
  assert.equal(afterFirst.autoFilledTileIds.includes(12), false);

  const afterSecond = reconcileSpellSelection({
    targetWord: "alibi",
    spellHoles,
    spellTiles,
    autoFilledIndices: [2, 4],
    pickedTileIds: [],
  });
  assert.deepEqual(afterSecond.remainingHoles, [1]);
  assert.deepEqual(afterSecond.autoFilledTileIds, [10, 12]);
});

test("重复字母词 discrepancy 提示消耗与手动已选退格互不干扰", () => {
  const spellHoles = [1, 4, 9]; // i, r, c
  const spellTiles = [
    { id: 0, ch: "c" },
    { id: 1, ch: "i" },
    { id: 2, ch: "r" },
    { id: 3, ch: "c" },
    { id: 4, ch: "e" },
    { id: 5, ch: "t" },
  ];

  // 玩家先手动点了 id=0 ('c')，随后点提示自动填入 idx=9 ('c')
  const res = reconcileSpellSelection({
    targetWord: "discrepancy",
    spellHoles,
    spellTiles,
    autoFilledIndices: [9],
    pickedTileIds: [0],
  });

  // 优先消耗未被玩家手动点选的同字符 id=3，保留玩家手动的 id=0
  assert.deepEqual(res.autoFilledTileIds, [3]);
  assert.deepEqual(res.sanitizedPickedTileIds, [0]);

  // 若只有一个 'c' 被玩家提前点选，再被提示消耗，则从 pickedTileIds 中剔除并截断
  const singleTiles = [
    { id: 0, ch: "c" },
    { id: 1, ch: "i" },
    { id: 2, ch: "r" },
    { id: 4, ch: "e" },
  ];
  const conflict = reconcileSpellSelection({
    targetWord: "discrepancy",
    spellHoles,
    spellTiles: singleTiles,
    autoFilledIndices: [9],
    pickedTileIds: [0, 1],
  });
  assert.deepEqual(conflict.autoFilledTileIds, [0]);
  assert.deepEqual(conflict.sanitizedPickedTileIds, [1]);
});

test("所有空位都被提示填满时 remainingHoles 为空且不越界", () => {
  const res = reconcileSpellSelection({
    targetWord: "cat",
    spellHoles: [2],
    spellTiles: [
      { id: 0, ch: "t" },
      { id: 1, ch: "a" },
    ],
    autoFilledIndices: [2],
    pickedTileIds: [0],
  });
  assert.deepEqual(res.remainingHoles, []);
  assert.deepEqual(res.autoFilledTileIds, [0]);
  assert.deepEqual(res.sanitizedPickedTileIds, []);
  assert.equal(buildSubmittedSpellWord("cat", res.remainingHoles, [], []), "cat");
});

test("getSpellSlotSizing 按词长收缩尺寸并在 >=10 字母时单行不折行", () => {
  const shortSizing = getSpellSlotSizing(6);
  assert.ok(shortSizing.slotClass.includes("w-8"));
  assert.ok(shortSizing.rowClass.includes("flex-wrap"));

  const tenSizing = getSpellSlotSizing(10);
  assert.ok(tenSizing.slotClass.includes("w-7"));
  assert.ok(tenSizing.rowClass.includes("flex-nowrap"));

  const elevenSizing = getSpellSlotSizing(11); // discrepancy
  assert.ok(elevenSizing.slotClass.includes("w-7"));
  assert.ok(elevenSizing.rowClass.includes("flex-nowrap"));

  const thirteenSizing = getSpellSlotSizing(13); // indispensable
  assert.ok(thirteenSizing.slotClass.includes("w-6"));
  assert.ok(thirteenSizing.rowClass.includes("flex-nowrap"));
});

test("findKeyboardSpellTile 按按键匹配未禁用未选字母块并忽略非法按键", () => {
  const spellTiles = [
    { id: 0, ch: "c" },
    { id: 1, ch: "i" },
    { id: 2, ch: "r" },
    { id: 3, ch: "c" },
    { id: 4, ch: "e" },
  ];

  // 首个 c 被提示禁用后，按 'c' 或大写 'C' 应命中第二个未使用的 id=3
  const hitC = findKeyboardSpellTile({
    key: "C",
    spellTiles,
    autoFilledTileIds: [0],
    pickedTileIds: [],
  });
  assert.deepEqual(hitC, { id: 3, ch: "c" });

  // 两个 c 都消耗后返回 null，不报错
  const exhausted = findKeyboardSpellTile({
    key: "c",
    spellTiles,
    autoFilledTileIds: [0],
    pickedTileIds: [3],
  });
  assert.equal(exhausted, null);

  // 非字母按键与不存在字母均返回 null
  for (const k of ["", "1", "Enter", "Backspace", "Shift", "z", " "]) {
    assert.equal(
      findKeyboardSpellTile({
        key: k,
        spellTiles,
        autoFilledTileIds: [],
        pickedTileIds: [],
      }),
      null,
      `按键 ${JSON.stringify(k)} 不应命中`,
    );
  }
});

test("isTextInputTarget 准确识别输入控件以防键盘拼写误拦截弹窗打字", () => {
  assert.equal(isTextInputTarget({ tagName: "INPUT" }), true);
  assert.equal(isTextInputTarget({ tagName: "textarea" }), true);
  assert.equal(isTextInputTarget({ tagName: "SELECT" }), true);
  assert.equal(isTextInputTarget({ tagName: "DIV", isContentEditable: true }), true);
  assert.equal(isTextInputTarget({ tagName: "BUTTON" }), false);
  assert.equal(isTextInputTarget({ tagName: "DIV", isContentEditable: false }), false);
  assert.equal(isTextInputTarget(null), false);
});
