import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_GAME_SETTINGS,
  extractCluePosHint,
  getGameSettings,
  saveGameSettings,
  shouldShowBattleClue,
} from "./gameSettings";

function installMockLocalStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prev = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = mockWindow;
  return () => {
    if (prev === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prev;
    }
  };
}

test("GameSettings 默认 hideChineseClue/eyeCareMinutes 为关闭且兼容旧存档持久化读写", () => {
  assert.equal(DEFAULT_GAME_SETTINGS.hideChineseClue, false);
  assert.equal(DEFAULT_GAME_SETTINGS.eyeCareMinutes, 0);

  const restore = installMockLocalStorage({
    "game.settings.v1": JSON.stringify({
      sfxEnabled: false,
      voiceEnabled: true,
      voiceLang: "en",
      animLevel: "reduced",
    }),
  });
  try {
    const legacy = getGameSettings();
    assert.equal(legacy.sfxEnabled, false);
    assert.equal(legacy.voiceLang, "en");
    assert.equal(legacy.hideChineseClue, false);
    assert.equal(legacy.eyeCareMinutes, 0);

    const saved = saveGameSettings({ hideChineseClue: true, eyeCareMinutes: 20 });
    assert.equal(saved.hideChineseClue, true);
    assert.equal(saved.eyeCareMinutes, 20);
    assert.equal(getGameSettings().hideChineseClue, true);
    assert.equal(getGameSettings().eyeCareMinutes, 20);

    saveGameSettings({ hideChineseClue: false, eyeCareMinutes: 0 });
    assert.equal(getGameSettings().hideChineseClue, false);
    assert.equal(getGameSettings().eyeCareMinutes, 0);
  } finally {
    restore();
  }
});

test("shouldShowBattleClue 控制隐藏中文线索与单题临时偷看", () => {
  assert.equal(shouldShowBattleClue(false, false), true);
  assert.equal(shouldShowBattleClue(false, true), true);
  assert.equal(shouldShowBattleClue(true, false), false);
  assert.equal(shouldShowBattleClue(true, true), true);
});

test("extractCluePosHint 仅保留词性与题型提示且不泄露中文释义", () => {
  const verbCast = extractCluePosHint("动词 · 让雾气或阴影散开", "cast");
  assert.equal(verbCast, "动词 · 语境填空");
  assert.equal(verbCast.includes("雾气"), false);

  const nounSpell = extractCluePosHint("名词 · 桥身跨越两岸的跨度", "spell");
  assert.equal(nounSpell, "名词 · 语境拼写");
  assert.equal(nounSpell.includes("跨度"), false);

  const storyCue = extractCluePosHint("失窃书页 · 第 1 行：满眼都是大树和小鸟唱歌的地方", "cast");
  assert.equal(storyCue, "语境填空");
  assert.equal(storyCue.includes("大树"), false);

  const rebuttalCue = extractCluePosHint("找出证词时间线中的矛盾", "rebuttal");
  assert.equal(rebuttalCue, "逻辑反驳 · 读英文证词辨破绽");
  assert.equal(rebuttalCue.includes("时间线"), false);
});
