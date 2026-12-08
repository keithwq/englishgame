import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { rateLimitResponse, ttsLimiter } from "@/lib/rateLimit";
import {
  computeTtsCacheHash,
  getTtsCacheMaxBytes,
  getVoiceProfile,
  pruneTtsCacheDir,
  resolveStaticVoiceFile,
  synthesizeSpeech,
} from "@/lib/ttsProvider";
import { formatTtsErrorSummary } from "@/lib/ttsRetry";

export const runtime = "nodejs";

const CACHE_DIR = path.join(process.cwd(), ".cache", "tts");
const inflight = new Map<string, Promise<Buffer>>();
let lastPruneAt = 0;

function scheduleCachePrune() {
  const now = Date.now();
  if (now - lastPruneAt < 60_000) return;
  lastPruneAt = now;
  void pruneTtsCacheDir(CACHE_DIR, getTtsCacheMaxBytes()).catch((err) => {
    console.warn("[api/tts] cache prune failed", {
      error: formatTtsErrorSummary(err),
    });
  });
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ ok: false, error: "请先登录" }, { status: 401 });
  }

  const rl = ttsLimiter.check(`user:${user.id}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "语音合成请求过于频繁，请稍后再试");
  }

  const { searchParams } = new URL(req.url);
  const rawText = (searchParams.get("text") ?? "").trim();
  const speaker = searchParams.get("speaker") ?? "en";
  const profile = getVoiceProfile(speaker);

  if (!rawText || rawText.length > 240) {
    return Response.json(
      { ok: false, error: "Invalid text length (1..240)" },
      { status: 400 },
    );
  }

  // 1. 优先命中离线预生成的静态音频（零延迟、零网络费用）
  const staticPath = resolveStaticVoiceFile(speaker, rawText);
  if (staticPath) {
    const staticBuf = await readFile(staticPath).catch(() => null);
    if (staticBuf && staticBuf.length > 128) {
      return new Response(new Uint8Array(staticBuf), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  }

  // 2. 命中磁盘缓存
  const key = computeTtsCacheHash(rawText, speaker);
  const cachePath = path.join(CACHE_DIR, `${key}.mp3`);

  try {
    const info = await stat(cachePath).catch(() => null);
    if (info && info.size > 128) {
      const cached = await readFile(cachePath);
      return new Response(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "private, max-age=31536000, immutable",
        },
      });
    }

    let pending = inflight.get(key);
    if (!pending) {
      pending = synthesizeSpeech(rawText, speaker, cachePath)
        .then((res) => {
          scheduleCachePrune();
          return res.buffer;
        })
        .finally(() => {
          inflight.delete(key);
        });
      inflight.set(key, pending);
    }

    const buf = await pending;
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=31536000, immutable",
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
