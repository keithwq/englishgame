import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { transcribeAudioFile } from "@/lib/asrWorker";
import { asrLimiter, rateLimitResponse } from "@/lib/rateLimit";
import { matchSpokenWord } from "@/lib/speechMatch";

export const runtime = "nodejs";

const ASR_TMP_DIR = path.join(process.cwd(), ".cache", "asr-tmp");
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const ALLOWED_EXTS = new Set([".wav", ".webm", ".ogg", ".m4a", ".mp3"]);

function resolveSafeExt(filename: string, mimeType: string): string {
  const ext = path.extname(filename || "").toLowerCase();
  if (ALLOWED_EXTS.has(ext)) return ext;
  const mime = (mimeType || "").toLowerCase();
  if (mime.includes("webm")) return ".webm";
  if (mime.includes("ogg")) return ".ogg";
  if (mime.includes("mp4") || mime.includes("m4a")) return ".m4a";
  if (mime.includes("mpeg") || mime.includes("mp3")) return ".mp3";
  return ".wav";
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const rl = asrLimiter.check(`user:${user.id}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "语音评测过于频繁，请稍后再试");
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return fail("无效的语音上传请求");
  }

  const audioField = formData.get("audio");
  const targetWordRaw = formData.get("targetWord");
  const targetWord = typeof targetWordRaw === "string" ? targetWordRaw.trim() : "";

  if (!targetWord || targetWord.length > 40) {
    return fail("目标单词参数无效");
  }

  if (!(audioField instanceof File) || audioField.size === 0) {
    return fail("未收到有效录音文件");
  }

  if (audioField.size > MAX_AUDIO_BYTES) {
    return fail("录音文件过大");
  }

  const ext = resolveSafeExt(audioField.name, audioField.type);
  const tmpName = `asr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}${ext}`;
  const tmpPath = path.join(ASR_TMP_DIR, tmpName);

  try {
    await mkdir(ASR_TMP_DIR, { recursive: true });
    const arrayBuffer = await audioField.arrayBuffer();
    await writeFile(tmpPath, Buffer.from(arrayBuffer));

    const result = await transcribeAudioFile(tmpPath);
    const match = matchSpokenWord(targetWord, result.text ? [result.text] : []);

    return ok({
      text: result.text,
      matched: match.matched,
      bestHeard: match.bestHeard,
      score: match.score,
      tooQuiet: result.tooQuiet,
    });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : "本地离线语音识别服务暂不可用",
      500,
    );
  } finally {
    await unlink(tmpPath).catch(() => {});
  }
}
