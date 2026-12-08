import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { CAMPAIGN_STAGES } from "@/game/campaign";
import { computeTtsCacheHash, synthesizeSpeech } from "@/lib/ttsProvider";
import { VOICE_MANIFEST } from "@/lib/voiceManifest";

const ROOT = process.cwd();
const VOICES_REL_DIR = ["audio", "voices"].join("/");
const OUT_DIR = path.join(ROOT, "public", "audio", "voices");
const MANIFEST_PATH = path.join(ROOT, "src", "lib", "voiceManifest.ts");

function loadDotEnvIfNeeded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.join(ROOT, ".env");
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

type CliOpts = {
  course: string;
  limit: number;
  includeCampaign: boolean;
  concurrency: number;
  dryRun: boolean;
};

function parseCliArgs(argv: string[]): CliOpts {
  let course = "primary";
  let limit = 200;
  let includeCampaign = false;
  let concurrency = 2;
  let dryRun = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--course" && argv[i + 1]) {
      course = argv[i + 1].trim();
      i += 1;
    } else if (arg === "--limit" && argv[i + 1]) {
      limit = Number(argv[i + 1]);
      i += 1;
    } else if (arg === "--include-campaign") {
      includeCampaign = true;
    } else if (arg === "--concurrency" && argv[i + 1]) {
      concurrency = Math.max(1, Math.min(6, Math.floor(Number(argv[i + 1]) || 2)));
      i += 1;
    } else if (arg === "--dry-run") {
      dryRun = true;
    }
  }

  return {
    course,
    limit: Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : 200,
    includeCampaign,
    concurrency,
    dryRun,
  };
}

function collectCampaignClips(): { speaker: string; text: string }[] {
  const clips: { speaker: string; text: string }[] = [];
  for (const stage of CAMPAIGN_STAGES) {
    if (stage.beats) {
      for (const beat of stage.beats) {
        if (beat.beeBubble) clips.push({ speaker: stage.enemySpeaker, text: beat.beeBubble });
        if (beat.beeBubbleEn) clips.push({ speaker: `${stage.enemySpeaker}_en`, text: beat.beeBubbleEn });
        for (const lvl of Object.values(beat.levels)) {
          if (lvl?.targetWord) clips.push({ speaker: "en", text: lvl.targetWord });
        }
      }
    }
    if (stage.bossWaves) {
      for (const waves of Object.values(stage.bossWaves)) {
        for (const w of waves) {
          if (w.correctWord) clips.push({ speaker: "en", text: w.correctWord });
        }
      }
    }
    if (stage.rebuttalRounds) {
      for (const r of stage.rebuttalRounds) {
        if (r.targetWord) clips.push({ speaker: "en", text: r.targetWord });
      }
    }
  }
  return clips;
}

async function main() {
  loadDotEnvIfNeeded();
  const opts = parseCliArgs(process.argv.slice(2));
  const prisma = new PrismaClient();

  try {
    const items: { speaker: string; text: string }[] = [];

    if (opts.course !== "none") {
      const courseWhere = opts.course === "all" ? {} : { code: opts.course };
      const courses = await prisma.course.findMany({
        where: courseWhere,
        orderBy: { sortOrder: "asc" },
        select: { id: true, code: true },
      });

      for (const c of courses) {
        const words = await prisma.word.findMany({
          where: { courseId: c.id },
          orderBy: { frequency: "asc" },
          ...(opts.limit > 0 ? { take: opts.limit } : {}),
          select: { text: true },
        });
        for (const w of words) {
          const clean = w.text.trim();
          if (clean && clean.length <= 240) {
            items.push({ speaker: "en", text: clean });
          }
        }
      }
    }

    if (opts.includeCampaign) {
      items.push(...collectCampaignClips());
    }

    const dedupMap = new Map<string, { speaker: string; text: string }>();
    for (const item of items) {
      const clean = item.text.trim();
      if (!clean) continue;
      const key = `${item.speaker}:${clean}`;
      if (!dedupMap.has(key)) {
        dedupMap.set(key, { speaker: item.speaker, text: clean });
      }
    }

    const pendingItems: {
      key: string;
      speaker: string;
      text: string;
      filename: string;
      outFile: string;
      publicUrl: string;
    }[] = [];

    const nextManifest: Record<string, string> = { ...VOICE_MANIFEST };
    let alreadyPresent = 0;

    for (const [key, item] of dedupMap) {
      const existingUrl = nextManifest[key];
      if (existingUrl) {
        const existingFile = path.join(ROOT, "public", existingUrl.replace(/^\/+/, ""));
        if (existsSync(existingFile) && statSync(existingFile).size > 128) {
          alreadyPresent += 1;
          continue;
        }
      }
      const digest = computeTtsCacheHash(item.text, item.speaker).slice(0, 12);
      const filename = `${item.speaker}_${digest}.mp3`;
      const outFile = path.join(OUT_DIR, filename);
      const publicUrl = `/${VOICES_REL_DIR}/${filename}`;
      if (existsSync(outFile) && statSync(outFile).size > 128) {
        nextManifest[key] = publicUrl;
        alreadyPresent += 1;
        continue;
      }
      pendingItems.push({ ...item, key, filename, outFile, publicUrl });
    }

    if (opts.dryRun) {
      console.log(
        JSON.stringify({
          ok: true,
          dryRun: true,
          course: opts.course,
          limit: opts.limit,
          includeCampaign: opts.includeCampaign,
          totalCandidates: dedupMap.size,
          alreadyPresent,
          toGenerate: pendingItems.length,
          sample: pendingItems.slice(0, 5).map((p) => p.key),
        }),
      );
      return;
    }

    mkdirSync(OUT_DIR, { recursive: true });
    let generated = 0;
    let failed = 0;
    let cursor = 0;

    async function worker() {
      while (cursor < pendingItems.length) {
        const idx = cursor;
        cursor += 1;
        const job = pendingItems[idx];
        try {
          await synthesizeSpeech(job.text, job.speaker, job.outFile);
          if (existsSync(job.outFile) && statSync(job.outFile).size > 128) {
            nextManifest[job.key] = job.publicUrl;
            generated += 1;
          } else {
            failed += 1;
          }
        } catch (err) {
          failed += 1;
          console.warn(
            `[pregenerate-tts] failed ${job.key}: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }

    await Promise.all(
      Array.from({ length: opts.concurrency }, () => worker()),
    );

    if (generated > 0) {
      const content = [
        "// 自动生成的 Edge Neural TTS 预置语音映射（由 scripts/generate-voices.py 与 scripts/pregenerate-tts.ts 维护）",
        `export const VOICE_MANIFEST: Record<string, string> = ${JSON.stringify(nextManifest, null, 2)};`,
        "",
      ].join("\n");
      writeFileSync(MANIFEST_PATH, content, "utf8");
    }

    console.log(
      JSON.stringify({
        ok: failed === 0,
        course: opts.course,
        totalCandidates: dedupMap.size,
        alreadyPresent,
        generated,
        failed,
        manifestCount: Object.keys(nextManifest).length,
      }),
    );

    if (failed > 0 && generated === 0) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

void main();
