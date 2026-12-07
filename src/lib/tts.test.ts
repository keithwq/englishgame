import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTtsErrorSummary, withRetry } from "./ttsRetry";
import { langForSpeaker, playNeuralAudio, playVoiceSequence, speakStoryQueue } from "./tts";

test("withRetry 首次成功时不退避且仅执行 1 次", async () => {
  let calls = 0;
  let slept = 0;
  const result = await withRetry(
    async () => {
      calls += 1;
      return "ok";
    },
    {
      maxRetries: 1,
      delayMs: 300,
      sleep: async (ms) => {
        slept += ms;
      },
    },
  );
  assert.equal(result, "ok");
  assert.equal(calls, 1);
  assert.equal(slept, 0);
});

test("withRetry 首次失败后退避重试 1 次并成功返回", async () => {
  let calls = 0;
  const sleepCalls: number[] = [];
  const retryLogs: number[] = [];

  const result = await withRetry(
    async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error("transient edge_tts failure");
      }
      return Buffer.from("mp3data");
    },
    {
      maxRetries: 1,
      delayMs: 300,
      sleep: async (ms) => {
        sleepCalls.push(ms);
      },
      onRetry: (attempt) => {
        retryLogs.push(attempt);
      },
    },
  );

  assert.equal(result.toString(), "mp3data");
  assert.equal(calls, 2);
  assert.deepEqual(sleepCalls, [300]);
  assert.deepEqual(retryLogs, [1]);
});

test("withRetry 重试耗尽后抛出最终异常", async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      withRetry(
        async () => {
          calls += 1;
          throw new Error(`fail-${calls}`);
        },
        {
          maxRetries: 1,
          delayMs: 10,
          sleep: async () => {},
        },
      ),
    /fail-2/,
  );
  assert.equal(calls, 2);
});

test("formatTtsErrorSummary 提取 stderr 并清理换行且限制长度", () => {
  const err = Object.assign(new Error("Command failed"), {
    stderr: "Traceback line 1\n  Error: No audio received from service\n",
  });
  const summary = formatTtsErrorSummary(err);
  assert.ok(summary.includes("No audio received from service"));
  assert.equal(summary.includes("\n"), false);

  const longErr = new Error("x".repeat(400));
  assert.equal(formatTtsErrorSummary(longErr).length, 200);
});

test("langForSpeaker 正确区分中英文角色音色", () => {
  assert.equal(langForSpeaker("en"), "en-US");
  assert.equal(langForSpeaker("fox_en"), "en-US");
  assert.equal(langForSpeaker("narrator_en"), "en-US");
  assert.equal(langForSpeaker("nag"), "zh-CN");
  assert.equal(langForSpeaker("fox"), "zh-CN");
});

test("客户端 /api/tts 500 失败时静默降级至高自然度浏览器语音且不抛未捕获异常", async () => {
  const g = globalThis as Record<string, unknown>;
  const origWindow = g.window;
  const origAudio = g.Audio;
  const origUtterance = g.SpeechSynthesisUtterance;

  const spokenTexts: string[] = [];

  class FakeUtterance {
    text: string;
    voice: unknown = null;
    lang = "";
    pitch = 1;
    rate = 1;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(text: string) {
      this.text = text;
    }
  }

  class FailingAudio {
    preload = "";
    currentTime = 0;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    src: string;
    constructor(src: string) {
      this.src = src;
    }
    play() {
      return Promise.reject(new Error("HTTP 500"));
    }
    pause() {}
  }

  const fakeWindow = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    addEventListener: () => {},
    removeEventListener: () => {},
    speechSynthesis: {
      cancel: () => {},
      getVoices: () => [
        { lang: "en-US", name: "Microsoft Aria Online (Natural) - English (United States)" },
        { lang: "zh-CN", name: "Microsoft Xiaoxiao Online (Natural) - Chinese" },
      ],
      speak: (u: FakeUtterance) => {
        spokenTexts.push(u.text);
        globalThis.setTimeout(() => u.onend?.(), 5);
      },
    },
  };

  g.window = fakeWindow;
  g.Audio = FailingAudio;
  g.SpeechSynthesisUtterance = FakeUtterance;

  try {
    await new Promise<void>((resolve) => {
      playNeuralAudio("/api/tts?speaker=nag&text=hello", {
        interrupt: true,
        fallback: { text: "hello fallback", lang: "en-US" },
        onError: () => resolve(),
      });
    });
    assert.deepEqual(spokenTexts, ["hello fallback"]);

    await new Promise<void>((resolve) => {
      playVoiceSequence(
        [
          { speaker: "nag", text: "第一句" },
          { speaker: "en", text: "second" },
        ],
        {
          gapMs: 5,
          onEnd: () => resolve(),
        },
      );
    });
    assert.deepEqual(spokenTexts, ["hello fallback", "第一句", "second"]);

    await new Promise<void>((resolve) => {
      speakStoryQueue([{ en: "Story line", zh: "故事线" }], {
        mode: "en",
        onEnd: () => resolve(),
      });
    });
    assert.deepEqual(spokenTexts, ["hello fallback", "第一句", "second", "Story line"]);
  } finally {
    g.window = origWindow;
    g.Audio = origAudio;
    g.SpeechSynthesisUtterance = origUtterance;
  }
});

test("无高自然度浏览器声线时 /api/tts 失败静默跳过并正常推进序列", async () => {
  const g = globalThis as Record<string, unknown>;
  const origWindow = g.window;
  const origAudio = g.Audio;

  class FailingAudio {
    preload = "";
    currentTime = 0;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    play() {
      return Promise.reject(new Error("HTTP 500"));
    }
    pause() {}
  }

  g.window = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    addEventListener: () => {},
    removeEventListener: () => {},
    speechSynthesis: {
      cancel: () => {},
      getVoices: () => [{ lang: "en-US", name: "Microsoft David Desktop" }],
      speak: () => {
        throw new Error("should not call SAPI desktop voice");
      },
    },
  };
  g.Audio = FailingAudio;

  try {
    await new Promise<void>((resolve) => {
      playVoiceSequence([{ speaker: "nag", text: "测试跳过" }], {
        gapMs: 5,
        onEnd: () => resolve(),
      });
    });
  } finally {
    g.window = origWindow;
    g.Audio = origAudio;
  }
});
