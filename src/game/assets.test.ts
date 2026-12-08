import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGN_BOSSES, CAMPAIGN_STAGES } from "./campaign";
import { PET_CATALOG, resolvePetArtImage } from "./content/cosmetics";
import { ageTierBackdropKey, getChapter1Cutscene, type CutsceneId } from "./phaserData";

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

test("全仓 src 静态 /game-art/ 与 /audio/voices/ 字面量资源路径均真实存在于 public/", () => {
  const srcRoot = path.join(process.cwd(), "src");
  const publicRoot = path.join(process.cwd(), "public");
  const files = walkFiles(srcRoot).filter((f) => /\.(ts|tsx|js|jsx|css)$/.test(f));
  const assetLiteralRe = /(["'`])(\/(?:game-art|audio\/voices)\/[^"'`\s$]+)\1/g;

  const checked: string[] = [];
  const missing: string[] = [];

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      let match: RegExpExecArray | null;
      while ((match = assetLiteralRe.exec(line)) !== null) {
        const assetPath = match[2];
        // Ignore directory prefix strings such as "/audio/voices/"
        if (assetPath.endsWith("/")) continue;
        checked.push(assetPath);
        const diskPath = path.join(publicRoot, assetPath.slice(1));
        if (!fs.existsSync(diskPath)) {
          missing.push(`${path.relative(process.cwd(), file)}:${idx + 1} -> ${assetPath}`);
        }
      }
    });
  }

  assert.ok(checked.length > 0, "应扫描到至少一条静态资源引用");
  assert.deepEqual(missing, [], `存在缺失的静态资源文件:\n${missing.join("\n")}`);
});

test("全部 5 段剧情 × 4 档分龄 × 21 种语灵的对话立绘均指向 public/ 下真实存在的文件", () => {
  const publicRoot = path.join(process.cwd(), "public");
  const ids: CutsceneId[] = ["intro", "bee_pre", "nag_ambush", "nag_pre", "epilogue"];
  const tiers = ["fairytale", "campus", "youth", "global"] as const;

  for (const species of PET_CATALOG) {
    for (const tier of tiers) {
      for (const id of ids) {
        const lines = getChapter1Cutscene(id, "Lumi", tier, species.key);
        for (const line of lines) {
          if (line.speaker === "narrator") continue;
          assert.ok(
            line.portrait,
            `${species.key}/${tier}/${id} 的 ${line.speaker}(${line.name}) 缺少 portrait`,
          );
          if (line.speaker === "fox") {
            assert.equal(line.portrait, resolvePetArtImage(species.key));
          }
          const diskPath = path.join(publicRoot, line.portrait.replace(/^\//, ""));
          assert.equal(
            fs.existsSync(diskPath),
            true,
            `剧情立绘文件不存在: ${line.portrait} (${species.key}/${tier}/${id})`,
          );
        }
      }
    }
  }
});

test("CAMPAIGN_BOSSES 全部立绘与 CAMPAIGN_STAGES/PET_CATALOG 全贴图键均已在 textures.ts 注册并存在", () => {
  const publicRoot = path.join(process.cwd(), "public");
  for (const boss of Object.values(CAMPAIGN_BOSSES)) {
    assert.ok(boss.image, `${boss.key} 缺少 image`);
    const diskPath = path.join(publicRoot, boss.image.replace(/^\//, ""));
    assert.equal(fs.existsSync(diskPath), true, `Boss 立绘不存在: ${boss.image}`);
  }

  const texturesSrc = fs.readFileSync(
    path.join(process.cwd(), "src/game/phaser/textures.ts"),
    "utf8",
  );
  const preloadedKeys = new Set<string>();
  for (const m of texturesSrc.matchAll(/\["([a-z0-9_]+)",\s*"\/game-art\/[^"]+"\]/g)) {
    preloadedKeys.add(m[1]);
  }
  for (const m of texturesSrc.matchAll(/(?:load\.image|load\.svg|createCanvas|addCanvas)\(\s*"([a-z0-9_]+)"/g)) {
    preloadedKeys.add(m[1]);
  }

  for (const stage of CAMPAIGN_STAGES) {
    assert.equal(
      preloadedKeys.has(stage.enemyTexture),
      true,
      `关卡 ${stage.key} 的 enemyTexture "${stage.enemyTexture}" 未在 textures.ts 预加载`,
    );
  }

  const tiers = ["fairytale", "campus", "youth", "global"] as const;
  const campKeys = new Set<string>();
  const battleKeys = new Set<string>();
  for (const tier of tiers) {
    const ck = ageTierBackdropKey(tier, "camp");
    const bk = ageTierBackdropKey(tier, "battle");
    campKeys.add(ck);
    battleKeys.add(bk);
    assert.equal(preloadedKeys.has(ck), true, `${tier} 庭院底图 "${ck}" 未在 textures.ts 注册`);
    assert.equal(preloadedKeys.has(bk), true, `${tier} 战斗底图 "${bk}" 未在 textures.ts 注册`);
  }
  assert.equal(campKeys.size, 4, "4 套分龄世界观应拥有 4 张独立庭院底图");
  assert.equal(battleKeys.size, 4, "4 套分龄世界观应拥有 4 张独立战斗底图");

  const crimeStage = CAMPAIGN_STAGES.find((s) => s.key === "ch1_yt_crime_scene");
  const airportStage = CAMPAIGN_STAGES.find((s) => s.key === "ch1_gl_airport");
  const seminarStage = CAMPAIGN_STAGES.find((s) => s.key === "ch1_gl_seminar");
  assert.equal(crimeStage?.enemyTexture, "npc_witness");
  assert.equal(airportStage?.enemyTexture, "npc_customs");
  assert.equal(seminarStage?.enemyTexture, "npc_seminar");
  assert.equal(resolvePetArtImage("witness_spirit"), "/game-art/v9/npc-witness.svg");
  assert.equal(resolvePetArtImage("airport_spirit"), "/game-art/v9/npc-customs.svg");
  assert.equal(resolvePetArtImage("seminar_spirit"), "/game-art/v9/npc-seminar.svg");
  const ytIntro = getChapter1Cutscene("intro", "Lumi", "youth");
  assert.equal(ytIntro.some((l) => l.portrait?.includes("boss-principal")), false);
  const glIntro = getChapter1Cutscene("intro", "Lumi", "global");
  assert.equal(glIntro.some((l) => l.portrait?.includes("spirit-clock")), false);

  const petSpriteSrc = fs.readFileSync(
    path.join(process.cwd(), "src/game/phaser/petSprite.ts"),
    "utf8",
  );
  const mappedBody = petSpriteSrc.match(/const mapped:\s*Record<string,\s*string>\s*=\s*\{([\s\S]*?)\};/);
  assert.ok(mappedBody, "应能解析 petSprite.ts 的 species -> texture 映射表");
  const speciesTextureMap = new Map<string, string>();
  for (const m of mappedBody[1].matchAll(/([a-z0-9_]+)\s*:\s*"([a-z0-9_]+)"/g)) {
    speciesTextureMap.set(m[1], m[2]);
  }

  for (const pet of PET_CATALOG) {
    if (pet.key === "fox") continue;
    const texKey = speciesTextureMap.get(pet.key);
    assert.ok(texKey, `语灵 ${pet.key} 未在 petSprite.ts mapped 中注册贴图键`);
    assert.equal(
      preloadedKeys.has(texKey),
      true,
      `语灵 ${pet.key} 映射的贴图 "${texKey}" 未在 textures.ts 中注册`,
    );
  }
});

test("public/game-art 下全部 SVG 均具备完整闭合结构、命名空间、viewBox 与显式宽高", () => {
  const artRoot = path.join(process.cwd(), "public/game-art");
  const svgs = walkFiles(artRoot).filter((f) => f.endsWith(".svg"));
  assert.ok(svgs.length > 0, "应存在 SVG 美术资源");

  for (const svgPath of svgs) {
    const rel = path.relative(process.cwd(), svgPath);
    const content = fs.readFileSync(svgPath, "utf8");
    const openTag = content.match(/<svg\b[^>]*>/)?.[0];
    assert.ok(openTag, `${rel} 缺少 <svg> 起始标签`);
    assert.ok(content.includes("</svg>"), `${rel} 缺少 </svg> 闭合标签`);
    assert.ok(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(openTag), `${rel} 缺少标准 SVG xmlns`);
    assert.ok(/\bviewBox="[^"]+"/.test(openTag), `${rel} 缺少 viewBox`);
    assert.ok(/\bwidth="\d+"/.test(openTag), `${rel} 缺少显式整数 width`);
    assert.ok(/\bheight="\d+"/.test(openTag), `${rel} 缺少显式整数 height`);
    const rawAmp = content.match(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g);
    assert.equal(rawAmp, null, `${rel} 存在未转义的 & 字符`);
  }
});
