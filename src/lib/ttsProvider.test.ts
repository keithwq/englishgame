import { mkdtempSync, mkdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeTtsCacheHash,
  getTtsCacheMaxBytes,
  pruneTtsCacheDir,
  resolveStaticVoiceFile,
  resolveTtsProviderName,
} from "./ttsProvider";

test("resolveTtsProviderName 与 getTtsCacheMaxBytes 准确解析环境配置与兜底值", () => {
  assert.equal(resolveTtsProviderName({}), "edge");
  assert.equal(
    resolveTtsProviderName({ TTS_PROVIDER: "local_open" }),
    "local_open",
  );
  assert.equal(
    resolveTtsProviderName({ TTS_PROVIDER: "VOLCENGINE" }),
    "volcengine",
  );
  assert.equal(
    resolveTtsProviderName({ TTS_PROVIDER: "unknown_provider" }),
    "edge",
  );

  assert.equal(getTtsCacheMaxBytes({}), 512 * 1024 * 1024);
  assert.equal(
    getTtsCacheMaxBytes({ TTS_CACHE_MAX_MB: "128" }),
    128 * 1024 * 1024,
  );
  assert.equal(
    getTtsCacheMaxBytes({ TTS_CACHE_MAX_MB: "-5" }),
    512 * 1024 * 1024,
  );
});

test("resolveStaticVoiceFile 命中已存在静态音频并阻断路径穿越", () => {
  const hit = resolveStaticVoiceFile("en", "star");
  assert.ok(hit && hit.endsWith(".mp3"), "预置词 star 应命中静态 MP3 文件");

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "yc-tts-static-"));
  try {
    const voicesDir = path.join(tmpDir, "audio", "voices");
    mkdirSync(voicesDir, { recursive: true });
    writeFileSync(path.join(voicesDir, "ok.mp3"), Buffer.alloc(300, 1));
    writeFileSync(path.join(tmpDir, "secret.mp3"), Buffer.alloc(300, 2));

    const voicePrefix = ["", "audio", "voices"].join("/");
    const manifest = {
      "en:ok": `${voicePrefix}/ok.mp3`,
      "en:escape": `${voicePrefix}/../../secret.mp3`,
    };
    assert.ok(resolveStaticVoiceFile("en", "ok", tmpDir, manifest));
    assert.equal(resolveStaticVoiceFile("en", "escape", tmpDir, manifest), null);
    assert.equal(resolveStaticVoiceFile("en", "missing", tmpDir, manifest), null);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("pruneTtsCacheDir 超出容量上限时优先清理最旧 MP3 至安全水位", async () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "yc-tts-prune-"));
  try {
    const f1 = path.join(tmpDir, "oldest.mp3");
    const f2 = path.join(tmpDir, "middle.mp3");
    const f3 = path.join(tmpDir, "newest.mp3");

    writeFileSync(f1, Buffer.alloc(400, 1));
    writeFileSync(f2, Buffer.alloc(400, 2));
    writeFileSync(f3, Buffer.alloc(400, 3));

    const baseSec = 1_700_000_000;
    utimesSync(f1, baseSec + 10, baseSec + 10);
    utimesSync(f2, baseSec + 20, baseSec + 20);
    utimesSync(f3, baseSec + 30, baseSec + 30);

    // 总大小 1200B，上限 1000B -> 85% 水位 850B -> 应删掉 oldest.mp3 后剩余 800B
    const res = await pruneTtsCacheDir(tmpDir, 1000);
    assert.equal(res.removedFiles, 1);
    assert.equal(res.totalBytesAfter, 800);
    assert.notEqual(
      computeTtsCacheHash("hello", "en"),
      computeTtsCacheHash("hello", "fox"),
    );
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
