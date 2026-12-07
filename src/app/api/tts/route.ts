import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { formatTtsErrorSummary, withRetry } from "@/lib/ttsRetry";

const execFileAsync = promisify(execFile);
const PYTHON_BIN = process.env.TTS_PYTHON_BIN || "python";

export const runtime = "nodejs";

type VoiceProfile = {
  voice: string;
  rate: string;
  pitch: string;
};

const VOICE_PROFILES: Record<string, VoiceProfile> = {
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

const CACHE_DIR = path.join(process.cwd(), ".cache", "tts");
const inflight = new Map<string, Promise<Buffer>>();

async function runEdgeTtsOnce(text: string, profile: VoiceProfile, outPath: string): Promise<Buffer> {
  await mkdir(CACHE_DIR, { recursive: true });
  const tmpPath = `${outPath}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp.mp3`;

  try {
    await execFileAsync(
      PYTHON_BIN,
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

async function synthesizeEdgeTts(
  text: string,
  profile: VoiceProfile,
  outPath: string,
  speaker: string,
): Promise<Buffer> {
  return withRetry(() => runEdgeTtsOnce(text, profile, outPath), {
    maxRetries: 1,
    delayMs: 300,
    onRetry: (attempt, err) => {
      console.warn("[api/tts] retrying synthesis", {
        speaker,
        voice: profile.voice,
        textLength: text.length,
        attempt,
        error: formatTtsErrorSummary(err),
      });
    },
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawText = (searchParams.get("text") ?? "").trim();
  const speaker = searchParams.get("speaker") ?? "en";
  const profile = VOICE_PROFILES[speaker] ?? VOICE_PROFILES.en;

  if (!rawText || rawText.length > 240) {
    return Response.json({ ok: false, error: "Invalid text length (1..240)" }, { status: 400 });
  }

  const key = createHash("sha256")
    .update(`${profile.voice}|${profile.rate}|${profile.pitch}|${rawText}`)
    .digest("hex");
  const cachePath = path.join(CACHE_DIR, `${key}.mp3`);

  try {
    const info = await stat(cachePath).catch(() => null);
    if (info && info.size > 128) {
      const cached = await readFile(cachePath);
      return new Response(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    let pending = inflight.get(key);
    if (!pending) {
      pending = synthesizeEdgeTts(rawText, profile, cachePath, speaker).finally(() => {
        inflight.delete(key);
      });
      inflight.set(key, pending);
    }

    const buf = await pending;
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("[api/tts] synthesis failed", {
      speaker,
      voice: profile.voice,
      textLength: rawText.length,
      error: formatTtsErrorSummary(err),
    });
    return Response.json(
      { ok: false, error: "TTS synthesis failed" },
      { status: 500 },
    );
  }
}
