import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { formatTtsErrorSummary, withRetry } from "@/lib/ttsRetry";
import { VOICE_MANIFEST } from "@/lib/voiceManifest";

const execFileAsync = promisify(execFile);

export type TtsProviderName = "local_open" | "volcengine" | "aliyun" | "azure" | "edge";

export type VoiceProfile = {
  voice: string;
  rate: string;
  pitch: string;
};

export const VOICE_PROFILES: Record<string, VoiceProfile> = {
  fox: { voice: "zh-CN-XiaoyiNeural", rate: "+6%", pitch: "+6Hz" },
  bee: { voice: "zh-CN-YunxiaNeural", rate: "+10%", pitch: "+14Hz" },
  nag: { voice: "zh-CN-YunjianNeural", rate: "+4%", pitch: "-10Hz" },
  narrator: { voice: "zh-CN-XiaoxiaoNeural", rate: "-2%", pitch: "+0Hz" },
  fox_en: { voice: "en-US-AnaNeural", rate: "+4%", pitch: "+6Hz" },
  bee_en: { voice: "en-US-JennyNeural", rate: "+8%", pitch: "+10Hz" },
  nag_en: { voice: "en-US-GuyNeural", rate: "+4%", pitch: "-8Hz" },
  narrator_en: { voice: "en-US-AriaNeural", rate: "-2%", pitch: "+0Hz" },
  en: { voice: "en-US-EmmaNeural", rate: "-4%", pitch: "+0Hz" },
};

const VALID_PROVIDERS = new Set<TtsProviderName>([
  "local_open",
  "volcengine",
  "aliyun",
  "azure",
  "edge",
]);

export function resolveTtsProviderName(
  env: Record<string, string | undefined> = process.env,
): TtsProviderName {
  const raw = (env.TTS_PROVIDER ?? "edge").trim().toLowerCase() as TtsProviderName;
  return VALID_PROVIDERS.has(raw) ? raw : "edge";
}

export function getVoiceProfile(speaker: string): VoiceProfile {
  return VOICE_PROFILES[speaker] ?? VOICE_PROFILES.en;
}

export function computeTtsCacheHash(text: string, speaker: string): string {
  const profile = getVoiceProfile(speaker);
  return createHash("sha256")
    .update(`${profile.voice}|${profile.rate}|${profile.pitch}|${text}`)
    .digest("hex");
}

export function getTtsCacheMaxBytes(
  env: Record<string, string | undefined> = process.env,
): number {
  const rawMb = Number(env.TTS_CACHE_MAX_MB || 512);
  const safeMb = Number.isFinite(rawMb) && rawMb > 0 ? rawMb : 512;
  return Math.round(safeMb * 1024 * 1024);
}

/**
 * 优先解析已离线预生成在 public/audio/voices/ 下的静态语音文件，零网络延迟、零增量费用。
 */
export function resolveStaticVoiceFile(
  speaker: string,
  text: string,
  publicDir = path.join(process.cwd(), "public"),
  manifest: Record<string, string> = VOICE_MANIFEST,
): string | null {
  const rel = manifest[`${speaker}:${text.trim()}`];
  if (!rel) return null;
  const voicesRoot = path.resolve(publicDir, "audio", "voices");
  const candidate = path.resolve(publicDir, rel.replace(/^\/+/, ""));
  if (!candidate.startsWith(voicesRoot + path.sep)) return null;
  if (!existsSync(candidate)) return null;
  try {
    const st = statSync(candidate);
    return st.isFile() && st.size > 128 ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * 为 .cache/tts 执行磁盘容量上限清理：超限时按 mtime 从旧到新清理至 85% 水位。
 */
export async function pruneTtsCacheDir(
  cacheDir: string,
  maxBytes: number,
): Promise<{ removedFiles: number; totalBytesAfter: number }> {
  if (!existsSync(cacheDir) || maxBytes <= 0) {
    return { removedFiles: 0, totalBytesAfter: 0 };
  }

  const entries = await readdir(cacheDir, { withFileTypes: true }).catch(() => []);
  const files: { fullPath: string; size: number; mtimeMs: number }[] = [];
  let totalBytes = 0;

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".mp3")) continue;
    const fullPath = path.join(cacheDir, entry.name);
    const info = await stat(fullPath).catch(() => null);
    if (!info) continue;
    totalBytes += info.size;
    files.push({ fullPath, size: info.size, mtimeMs: info.mtimeMs });
  }

  if (totalBytes <= maxBytes) {
    return { removedFiles: 0, totalBytesAfter: totalBytes };
  }

  const targetBytes = Math.floor(maxBytes * 0.85);
  files.sort((a, b) => a.mtimeMs - b.mtimeMs);

  let removedFiles = 0;
  for (const file of files) {
    if (totalBytes <= targetBytes) break;
    await unlink(file.fullPath).catch(() => {});
    totalBytes = Math.max(0, totalBytes - file.size);
    removedFiles += 1;
  }

  return { removedFiles, totalBytesAfter: totalBytes };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function writeAtomicAudioFile(outPath: string, buf: Buffer): Promise<Buffer> {
  if (buf.length < 128) {
    throw new Error("Synthesized MP3 is empty");
  }
  await mkdir(path.dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp.mp3`;
  try {
    await writeFile(tmpPath, buf);
    await rename(tmpPath, outPath).catch(async () => {
      await unlink(tmpPath).catch(() => {});
    });
    return buf;
  } catch (err) {
    await unlink(tmpPath).catch(() => {});
    throw err;
  }
}

async function synthesizeViaLocalOpen(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  env: NodeJS.ProcessEnv,
): Promise<Buffer> {
  const endpoint = (env.TTS_LOCAL_OPEN_URL ?? "").trim();
  if (!endpoint) {
    throw new Error("TTS_LOCAL_OPEN_URL is not configured");
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const apiKey = (env.TTS_LOCAL_OPEN_API_KEY ?? "").trim();
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: env.TTS_LOCAL_OPEN_MODEL || "tts-1",
      input: text,
      voice: profile.voice,
      response_format: "mp3",
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    throw new Error(`local_open TTS HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return writeAtomicAudioFile(outPath, buf);
}

async function synthesizeViaAzure(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  env: NodeJS.ProcessEnv,
): Promise<Buffer> {
  const key = (env.AZURE_SPEECH_KEY ?? "").trim();
  const region = (env.AZURE_SPEECH_REGION ?? "").trim();
  if (!key || !region) {
    throw new Error("AZURE_SPEECH_KEY / AZURE_SPEECH_REGION not configured");
  }
  const lang = profile.voice.slice(0, 5);
  const ssml = `<speak version='1.0' xml:lang='${lang}'><voice xml:lang='${lang}' name='${profile.voice}'><prosody rate='${profile.rate}' pitch='${profile.pitch}'>${escapeXml(text)}</prosody></voice></speak>`;
  const res = await fetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      },
      body: ssml,
      signal: AbortSignal.timeout(12_000),
    },
  );
  if (!res.ok) {
    throw new Error(`azure TTS HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return writeAtomicAudioFile(outPath, buf);
}

async function synthesizeViaVolcengine(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  env: NodeJS.ProcessEnv,
): Promise<Buffer> {
  const appid = (env.VOLCENGINE_TTS_APP_ID ?? "").trim();
  const token = (env.VOLCENGINE_TTS_ACCESS_TOKEN ?? "").trim();
  if (!appid || !token) {
    throw new Error("VOLCENGINE_TTS_APP_ID / VOLCENGINE_TTS_ACCESS_TOKEN not configured");
  }
  const voiceType =
    (profile.voice.startsWith("zh-")
      ? env.VOLCENGINE_TTS_VOICE_ZH
      : env.VOLCENGINE_TTS_VOICE_EN) || "BV001_streaming";
  const res = await fetch("https://openspeech.bytedance.com/api/v1/tts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer;${token}`,
    },
    body: JSON.stringify({
      app: {
        appid,
        token,
        cluster: env.VOLCENGINE_TTS_CLUSTER || "volcano_tts",
      },
      user: { uid: "yuchong" },
      audio: {
        voice_type: voiceType,
        encoding: "mp3",
        speed_ratio: 1.0,
      },
      request: {
        reqid: randomUUID(),
        text,
        operation: "query",
      },
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    throw new Error(`volcengine TTS HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: string; message?: string; code?: number };
  if (!json.data) {
    throw new Error(`volcengine TTS failed: ${json.message || json.code || "empty"}`);
  }
  const buf = Buffer.from(json.data, "base64");
  return writeAtomicAudioFile(outPath, buf);
}

async function synthesizeViaAliyun(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  env: NodeJS.ProcessEnv,
): Promise<Buffer> {
  const appkey = (env.ALIYUN_TTS_APP_KEY ?? "").trim();
  const token = (env.ALIYUN_TTS_TOKEN ?? "").trim();
  if (!appkey || !token) {
    throw new Error("ALIYUN_TTS_APP_KEY / ALIYUN_TTS_TOKEN not configured");
  }
  const endpoint = (
    env.ALIYUN_TTS_ENDPOINT ||
    "https://nls-gateway-cn-shanghai.aliyuncs.com/stream/v1/tts"
  ).trim();
  const voice =
    (profile.voice.startsWith("zh-")
      ? env.ALIYUN_TTS_VOICE_ZH
      : env.ALIYUN_TTS_VOICE_EN) || "xiaoyun";
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-NLS-Token": token,
    },
    body: JSON.stringify({
      appkey,
      text,
      format: "mp3",
      sample_rate: 24000,
      voice,
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    throw new Error(`aliyun TTS HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return writeAtomicAudioFile(outPath, buf);
}

async function runEdgeTtsOnce(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  pythonBin: string,
): Promise<Buffer> {
  await mkdir(path.dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp.mp3`;

  try {
    await execFileAsync(
      pythonBin,
      [
        "-m",
        "edge_tts",
        "--voice",
        profile.voice,
        `--rate=${profile.rate}`,
        `--pitch=${profile.pitch}`,
        "--text",
        text,
        "--write-media",
        tmpPath,
      ],
      { timeout: 15000, windowsHide: true },
    );

    const buf = await readFile(tmpPath);
    if (buf.length < 128) {
      throw new Error("Synthesized MP3 is empty");
    }
    await rename(tmpPath, outPath).catch(async () => {
      await unlink(tmpPath).catch(() => {});
    });
    return buf;
  } catch (err) {
    await unlink(tmpPath).catch(() => {});
    throw err;
  }
}

async function synthesizeViaEdge(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  speaker: string,
  env: NodeJS.ProcessEnv,
): Promise<Buffer> {
  const pythonBin = env.TTS_PYTHON_BIN || "python";
  return withRetry(() => runEdgeTtsOnce(text, profile, outPath, pythonBin), {
    maxRetries: 2,
    delayMs: 350,
    onRetry: (attempt, err) => {
      console.warn("[ttsProvider] retrying edge_tts synthesis", {
        speaker,
        voice: profile.voice,
        textLength: text.length,
        attempt,
        error: formatTtsErrorSummary(err),
      });
    },
  });
}

export async function synthesizeSpeech(
  text: string,
  speaker: string,
  outPath: string,
  opts: { env?: NodeJS.ProcessEnv } = {},
): Promise<{ buffer: Buffer; provider: TtsProviderName }> {
  const env = opts.env ?? process.env;
  const provider = resolveTtsProviderName(env);
  const profile = getVoiceProfile(speaker);

  if (provider === "edge") {
    const buffer = await synthesizeViaEdge(text, profile, outPath, speaker, env);
    return { buffer, provider: "edge" };
  }

  try {
    let buffer: Buffer;
    if (provider === "local_open") {
      buffer = await synthesizeViaLocalOpen(text, profile, outPath, env);
    } else if (provider === "azure") {
      buffer = await synthesizeViaAzure(text, profile, outPath, env);
    } else if (provider === "volcengine") {
      buffer = await synthesizeViaVolcengine(text, profile, outPath, env);
    } else {
      buffer = await synthesizeViaAliyun(text, profile, outPath, env);
    }
    return { buffer, provider };
  } catch (err) {
    if (env.TTS_FALLBACK_TO_EDGE === "0") {
      throw err;
    }
    console.warn("[ttsProvider] primary provider failed, falling back to edge", {
      provider,
      speaker,
      error: formatTtsErrorSummary(err),
    });
    const buffer = await synthesizeViaEdge(text, profile, outPath, speaker, env);
    return { buffer, provider: "edge" };
  }
}
