import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BLIND_BOX_POOLS,
  COSMETICS,
  DEFAULT_EQUIPPED_COSMETICS,
  PET_CATALOG,
  STARTER_COSMETIC_KEYS,
  STARTER_SPECIES_KEYS,
  capturedSpiritForStage,
  parseEquippedCosmetics,
  parseUnlockedSpecies,
  rollBlindBox,
} from "./cosmetics";

test("初始免费语灵为 3 只且包含 fox/dragon/cat，VIP 语灵为 3 只", () => {
  assert.deepEqual(STARTER_SPECIES_KEYS, ["fox", "dragon", "cat"]);
  assert.equal(PET_CATALOG.filter((p) => p.tier === "starter").length, 3);
  assert.equal(PET_CATALOG.filter((p) => p.tier === "vip").length, 3);
});

test("新手免费装扮包含 4 个槽位各 1 件且价格为 0", () => {
  assert.equal(STARTER_COSMETIC_KEYS.length, 4);
  for (const key of STARTER_COSMETIC_KEYS) {
    const item = COSMETICS.find((c) => c.key === key);
    assert.ok(item, `缺少新手装扮 ${key}`);
    assert.equal(item.price, 0);
    assert.equal(item.source, "starter");
  }
});

test("盲盒连续 4 次未出稀有后，第 5 抽触发小保底且优先未拥有稀有/史诗", () => {
  const res = rollBlindBox({
    poolKey: "adventure",
    ownedKeys: [...STARTER_COSMETIC_KEYS],
    pityCount: BLIND_BOX_POOLS.adventure.pityThreshold - 1,
    rng: () => 0,
  });
  assert.equal(res.pityTriggered, true);
  assert.equal(res.isDuplicate, false);
  assert.equal(res.refundCoins, 0);
  assert.equal(res.nextPityCount, 0);
  assert.ok(res.item.rarity === "rare" || res.item.rarity === "epic");
});

test("盲盒抽到已拥有装扮时自动折返对应金币", () => {
  const pool = BLIND_BOX_POOLS.adventure;
  const res = rollBlindBox({
    poolKey: "adventure",
    ownedKeys: [...pool.items],
    pityCount: 0,
    rng: () => 0,
  });
  assert.equal(res.isDuplicate, true);
  assert.equal(res.refundCoins, pool.duplicateRefund);
  assert.equal(res.nextPityCount, 1);
});

test("parseUnlockedSpecies 与 parseEquippedCosmetics 兜底非法值", () => {
  assert.deepEqual(parseUnlockedSpecies(null, "cat"), ["cat"]);
  assert.deepEqual(parseUnlockedSpecies(["invalid", "dragon", "dragon"], "fox"), ["dragon"]);
  assert.deepEqual(parseEquippedCosmetics(null), DEFAULT_EQUIPPED_COSMETICS);
  assert.deepEqual(parseEquippedCosmetics({ head: "head_crown", neck: null, hand: "bad" }), {
    head: "head_crown",
    neck: null,
  });
});

test("7 个战役关卡均有对应可收编语灵且可用 capturedSpiritForStage 查出", () => {
  const expectedStageKeys = [
    "ch1_bee_meadow",
    "ch1_nag_bridge",
    "ch1_ft_firefly",
    "ch1_cp_clocktower",
    "ch1_yt_cipher",
    "ch2_cp_riddle",
    "ch2_yt_tribunal",
  ];
  const captured = PET_CATALOG.filter((p) => p.tier === "captured");
  assert.equal(captured.length, 7);
  for (const stageKey of expectedStageKeys) {
    const sp = capturedSpiritForStage(stageKey);
    assert.ok(sp, `关卡 ${stageKey} 应对应一只可收编语灵`);
    assert.equal(sp.tier, "captured");
    assert.ok(sp.artImage && sp.captureHint);
  }
  assert.equal(capturedSpiritForStage("unknown_stage"), undefined);
});
