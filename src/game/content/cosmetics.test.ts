import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGN_STAGES } from "../campaign";
import {
  BLIND_BOX_POOLS,
  COSMETICS,
  DEFAULT_EQUIPPED_COSMETICS,
  PET_CATALOG,
  STARTER_COSMETIC_KEYS,
  STARTER_SPECIES_KEYS,
  capturedSpiritForStage,
  getPetHeadAnchorOffsetY,
  parseEquippedCosmetics,
  parseUnlockedSpecies,
  resolvePetArtImage,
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

test("全部 15 个战役关卡均有对应可收编语灵且可用 capturedSpiritForStage 查出", () => {
  const captured = PET_CATALOG.filter((p) => p.tier === "captured");
  assert.equal(captured.length, CAMPAIGN_STAGES.length);
  for (const st of CAMPAIGN_STAGES) {
    const sp = capturedSpiritForStage(st.key);
    assert.ok(sp, `关卡 ${st.key} 应对应一只可收编语灵`);
    assert.equal(sp.tier, "captured");
    assert.ok(sp.artImage && sp.captureHint);
  }
  assert.equal(capturedSpiritForStage("unknown_stage"), undefined);
});

test("PET_CATALOG 全部 21 种语灵均有有效立绘资源且 8 个新物种不回退 fox", () => {
  assert.equal(PET_CATALOG.length, 21);
  for (const pet of PET_CATALOG) {
    assert.ok(pet.artImage, `${pet.key} 应配置 artImage`);
    const resolved = resolvePetArtImage(pet.key);
    assert.equal(resolved, pet.artImage);
    if (pet.key !== "fox") {
      assert.notEqual(resolved, "/game-art/v9/pet-fox.png", `${pet.key} 不应回退为默认狐狸立绘`);
    }
    const assetPath = path.join(process.cwd(), "public", resolved.replace(/^\//, ""));
    assert.equal(fs.existsSync(assetPath), true, `缺少立绘文件: ${assetPath}`);
  }

  const expectedNewSpirits: Record<string, string> = {
    hallway_cat_spirit: "/game-art/v9/boss-cat.svg",
    proctor_spirit: "/game-art/v9/boss-teacher.svg",
    witness_spirit: "/game-art/v9/boss-principal.svg",
    advocate_spirit: "/game-art/v9/boss-examiner.svg",
    airport_spirit: "/game-art/v9/pet-owl.png",
    seminar_spirit: "/game-art/v9/boss-principal.svg",
    diplomat_spirit: "/game-art/v9/boss-teacher.svg",
    summit_spirit: "/game-art/v9/boss-examiner.svg",
  };
  for (const [species, expectedArt] of Object.entries(expectedNewSpirits)) {
    assert.equal(resolvePetArtImage(species), expectedArt);
  }

  assert.equal(resolvePetArtImage("unknown_species"), "/game-art/v9/pet-fox.png");
  assert.ok(getPetHeadAnchorOffsetY("witness_spirit") > 0);
  assert.equal(getPetHeadAnchorOffsetY("fox"), 0);
});
