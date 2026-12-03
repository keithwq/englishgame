// 口语跟读评分：优先调用科大讯飞 ISE（语音评测），无凭证或调用失败时降级为 Mock。
// 输入音频格式：浏览器端录制后重采样为 16kHz / 16bit / 单声道 PCM，base64 编码。

import WebSocket from "ws";
import crypto from "node:crypto";

export type PronunciationResult = {
  mock: boolean;
  total: number; // 0-100
  accuracy: number;
  fluency: number;
  integrity: number;
  message?: string;
};

const APP_ID = process.env.IFLYTEK_APP_ID || "";
const API_KEY = process.env.IFLYTEK_API_KEY || "";
const API_SECRET = process.env.IFLYTEK_API_SECRET || "";
const HAS_IFLYTEK = Boolean(APP_ID && API_KEY && API_SECRET);

// ---- Mock 评分（无凭证 / 失败时使用）----
function mockScore(text: string, audioBase64: string): PronunciationResult {
  const audioBytes = Buffer.from(audioBase64, "base64").length;
  // 16k / 16bit / mono => 32000 bytes/sec
  const seconds = audioBytes / 32000;
  // 用文本长度 + 音频长度做一个确定性的伪随机分数，区间 58~96
  const seed = hashString(text + "|" + Math.round(seconds * 10));
  const base = 58 + (seed % 39); // 58..96
  // 音频太短（< 0.3s）明显扣分
  const penalty = seconds < 0.3 ? 20 : seconds < 0.6 ? 8 : 0;
  const total = Math.max(30, Math.min(100, base - penalty));
  return {
    mock: true,
    total,
    accuracy: clamp(total - 4 + (seed % 7) - 3),
    fluency: clamp(total - 6 + (seed % 9) - 4),
    integrity: clamp(total - 2 + (seed % 5) - 2),
    message: "未配置科大讯飞凭证，当前为模拟评分（配置 IFLYTEK_* 后启用真实评测）",
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

// ---- 科大讯飞 ISE v2 WebSocket ----
function buildAuthUrl(): string {
  const host = "ise-api.xfyun.cn";
  const date = new Date().toUTCString();
  const signatureOrigin = `host: ${host}\ndate: ${date}\nGET /v2/open-ise HTTP/1.1`;
  const signatureSha = crypto
    .createHmac("sha256", API_SECRET)
    .update(signatureOrigin)
    .digest("base64");
  const authorizationOrigin =
    `api_key="${API_KEY}", algorithm="hmac-sha256", headers="host date request-line", signature="${signatureSha}"`;
  const authorization = Buffer.from(authorizationOrigin).toString("base64");
  const qs = new URLSearchParams({
    appid: APP_ID,
    date,
    authorization,
  }).toString();
  return `wss://${host}/v2/open-ise?${qs}`;
}

function callIflytek(text: string, audioBase64: string, language: string): Promise<PronunciationResult> {
  return new Promise((resolve) => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(buildAuthUrl());
    } catch (e) {
      resolve({ ...mockScore(text, audioBase64), message: "讯飞连接初始化失败，已降级模拟评分" });
      return;
    }
    const timer = setTimeout(() => {
      try { ws.close(); } catch { /* noop */ }
      resolve({ ...mockScore(text, audioBase64), message: "讯飞评测超时，已降级模拟评分" });
    }, 15000);

    const finish = (res: PronunciationResult) => {
      clearTimeout(timer);
      try { ws.close(); } catch { /* noop */ }
      resolve(res);
    };

    ws.on("error", () => {
      finish({ ...mockScore(text, audioBase64), message: "讯飞连接错误，已降级模拟评分" });
    });

    ws.on("open", () => {
      const wordCount = text.trim().split(/\s+/).length;
      const frame = {
        common: { app_id: APP_ID },
        business: {
          aue: "raw",
          auf: "audio/L16;rate=16000",
          ise_unite: "1",
          ise_cate: wordCount <= 1 ? "word" : "sentence",
          sub: "ise",
          text,
          language,
          rstcd: "utf-8",
          group: "pupil",
        },
        data: {
          status: 0,
          format: "audio/L16;rate=16000;byte",
          encoding: "raw",
          audio: audioBase64,
        },
      };
      ws.send(JSON.stringify(frame));
      // 单帧发送完毕，发送结束帧
      ws.send(JSON.stringify({ data: { status: 2, audio: "" } }));
    });

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.code !== 0 && msg.code !== undefined) {
          console.warn("[iflytek] error:", msg.code, msg.message);
          finish({ ...mockScore(text, audioBase64), message: `讯飞返回错误码 ${msg.code}${msg.message ? `：${msg.message}` : ""}，已降级模拟评分` });
          return;
        }
        if (msg.data && msg.data.status === 2) {
          // 最终结果：data.result 为 base64 编码的 XML（部分场景直接是 XML）
          const result = parseIflytekResult(msg.data.result);
          if (!result.parsed) {
            console.warn("[iflytek] parse failed, raw head:", String(msg.data.result).slice(0, 120));
            finish({ ...mockScore(text, audioBase64), message: "讯飞结果解析失败，已降级模拟评分" });
            return;
          }
          finish({ mock: false, total: result.total, accuracy: result.accuracy, fluency: result.fluency, integrity: result.integrity });
        }
      } catch {
        // 忽略解析错误，等下一帧
      }
    });
  });
}

// data.result 是 base64 编码的 XML（也可能直接是 XML/JSON），先解码再解析
function decodeResult(raw: string): string {
  if (!raw) return "";
  if (raw.includes("<") || raw.includes("{")) return raw; // 已经是明文
  try {
    const d = Buffer.from(raw, "base64").toString("utf-8");
    return d.includes("<") || d.includes("{") ? d : raw;
  } catch {
    return raw;
  }
}

function parseIflytekResult(raw: string): { parsed: boolean; total: number; accuracy: number; fluency: number; integrity: number } {
  const xml = decodeResult(raw);
  const total = extractScore(xml, "total_score") ?? extractScore(xml, "score");
  const parsed = total !== null;
  // 子维度需开通「全维度」功能，未开通时缺失或为 0 → 回退到总分，避免 UI 全 0
  const accuracy =
    extractScore(xml, "accuracy_score") ?? extractScore(xml, "accuracy_socre") ?? extractScore(xml, "accuracy") ?? total ?? 0;
  const fluency = extractScore(xml, "fluency_score") ?? extractScore(xml, "fluency") ?? total ?? 0;
  const integrity = extractScore(xml, "integrity_score") ?? extractScore(xml, "integrity") ?? total ?? 0;
  return { parsed, total: total ?? 0, accuracy, fluency, integrity };
}

// 兼容三种写法：<read_word total_score="85.5">（属性）、<total_score value="85.5"/>（value 属性）、<total_score>85.5</total_score>（子文本）
function extractScore(xml: string, tag: string): number | null {
  const attrRe = new RegExp(`${tag}\\s*=\\s*"([^"]+)"`);
  const am = xml.match(attrRe);
  if (am) {
    const n = Number(am[1]);
    if (Number.isFinite(n)) return clamp(n);
  }
  const valRe = new RegExp(`<${tag}[^>]*\\bvalue\\s*=\\s*"([^"]+)"`);
  const vm = xml.match(valRe);
  if (vm) {
    const n = Number(vm[1]);
    if (Number.isFinite(n)) return clamp(n);
  }
  const tm = xml.match(new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`));
  if (tm) {
    const n = Number(tm[1]);
    if (Number.isFinite(n)) return clamp(n);
  }
  return null;
}

export async function evaluatePronunciation(
  text: string,
  audioBase64: string,
  language: string = "en_us",
): Promise<PronunciationResult> {
  if (!HAS_IFLYTEK) return mockScore(text, audioBase64);
  try {
    return await callIflytek(text, audioBase64, language);
  } catch {
    return { ...mockScore(text, audioBase64), message: "讯飞评测异常，已降级模拟评分" };
  }
}
