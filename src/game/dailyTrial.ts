import {
  buildSpellTiles,
  computeSpellHoles,
  deterministicOrder,
  isNoPressureCourse,
  type AgeTier,
  type BeeBeatMode,
  type BeeChallengeType,
  type BeeStoryBeat,
} from "./campaign";
import { orderWords, type ProgressLite } from "./scheduler";

export const DAILY_TRIAL_NODE_KEY = "daily_trial";
export type TrialFocusMode = "mixed" | "paraphrase" | "dictation";

export function isHighExamTier(ageTier: AgeTier): boolean {
  return ageTier === "youth" || ageTier === "global";
}

const HIGH_EXAM_PARAPHRASE_BANK: Record<string, { prompt: string; tag: string }> = {
  mitigate: {
    prompt: "make something harmful, unpleasant, or severe less intense",
    tag: "同义替换 · Paraphrase",
  },
  discrepancy: {
    prompt: "an unexpected difference between two figures, facts, or accounts",
    tag: "同义替换 · Paraphrase",
  },
  substantial: {
    prompt: "large in amount, value, or importance; considerable",
    tag: "同义替换 · Paraphrase",
  },
  evidence: {
    prompt: "facts or signs that prove a claim or hypothesis is true",
    tag: "同义替换 · Paraphrase",
  },
  consensus: {
    prompt: "general agreement reached among a group of people",
    tag: "同义替换 · Paraphrase",
  },
  resilient: {
    prompt: "able to recover quickly from difficulties or shocks",
    tag: "同义替换 · Paraphrase",
  },
  alleviate: {
    prompt: "reduce pain, pressure, or difficulty; ease the burden",
    tag: "同义替换 · Paraphrase",
  },
  scrutiny: {
    prompt: "careful, critical observation or close examination",
    tag: "同义替换 · Paraphrase",
  },
  plausible: {
    prompt: "seeming reasonable, believable, or probable",
    tag: "同义替换 · Paraphrase",
  },
  volatile: {
    prompt: "liable to change rapidly and unpredictably",
    tag: "同义替换 · Paraphrase",
  },
  coherent: {
    prompt: "logical, consistent, and clearly connected as a whole",
    tag: "同义替换 · Paraphrase",
  },
  ambiguous: {
    prompt: "open to more than one interpretation; unclear in meaning",
    tag: "同义替换 · Paraphrase",
  },
  inevitable: {
    prompt: "certain to happen; impossible to avoid or prevent",
    tag: "同义替换 · Paraphrase",
  },
  advocate: {
    prompt: "publicly recommend or support a policy or course of action",
    tag: "同义替换 · Paraphrase",
  },
  allocate: {
    prompt: "distribute resources or duties for a specific purpose",
    tag: "同义替换 · Paraphrase",
  },
  contradict: {
    prompt: "assert the opposite of a statement; conflict with prior facts",
    tag: "同义替换 · Paraphrase",
  },
  diminish: {
    prompt: "become or make smaller, weaker, or less important",
    tag: "同义替换 · Paraphrase",
  },
  enhance: {
    prompt: "improve the quality, value, or effectiveness of something",
    tag: "同义替换 · Paraphrase",
  },
  facilitate: {
    prompt: "make an action or process easier to carry out",
    tag: "同义替换 · Paraphrase",
  },
  fluctuate: {
    prompt: "rise and fall irregularly in number, level, or amount",
    tag: "同义替换 · Paraphrase",
  },
  hypothesis: {
    prompt: "a proposed explanation made as a starting point for investigation",
    tag: "同义替换 · Paraphrase",
  },
  implement: {
    prompt: "put a decision, plan, or agreement into practical effect",
    tag: "同义替换 · Paraphrase",
  },
  incentive: {
    prompt: "a factor or reward that motivates someone to take action",
    tag: "同义替换 · Paraphrase",
  },
  justify: {
    prompt: "show or prove a claim or decision to be right and reasonable",
    tag: "同义替换 · Paraphrase",
  },
  perceive: {
    prompt: "become aware of or interpret something in a particular way",
    tag: "同义替换 · Paraphrase",
  },
  preliminary: {
    prompt: "coming before a main event or action as preparation",
    tag: "同义替换 · Paraphrase",
  },
  prohibit: {
    prompt: "formally forbid something by law, rule, or authority",
    tag: "同义替换 · Paraphrase",
  },
  reinforce: {
    prompt: "strengthen an existing idea, structure, or tendency",
    tag: "同义替换 · Paraphrase",
  },
  reluctant: {
    prompt: "unwilling and hesitant to do something",
    tag: "同义替换 · Paraphrase",
  },
  sufficient: {
    prompt: "enough to meet the needs of a situation; adequate",
    tag: "同义替换 · Paraphrase",
  },
  sustain: {
    prompt: "maintain or support something over an extended period",
    tag: "同义替换 · Paraphrase",
  },
  verify: {
    prompt: "check or demonstrate that something is true and accurate",
    tag: "同义替换 · Paraphrase",
  },
  viable: {
    prompt: "capable of working successfully; feasible in practice",
    tag: "同义替换 · Paraphrase",
  },
  abandon: {
    prompt: "give up completely or stop supporting a plan",
    tag: "同义替换 · Paraphrase",
  },
  accelerate: {
    prompt: "increase in speed, rate, or pace of development",
    tag: "同义替换 · Paraphrase",
  },
  adequate: {
    prompt: "satisfactory or acceptable in quality or quantity",
    tag: "同义替换 · Paraphrase",
  },
  comprehensive: {
    prompt: "including or dealing with all or nearly all elements",
    tag: "同义替换 · Paraphrase",
  },
  crucial: {
    prompt: "of decisive importance to the success or failure of something",
    tag: "同义替换 · Paraphrase",
  },
  eliminate: {
    prompt: "completely remove or get rid of an unwanted factor",
    tag: "同义替换 · Paraphrase",
  },
  equivalent: {
    prompt: "equal in value, amount, function, or meaning",
    tag: "同义替换 · Paraphrase",
  },
  explicit: {
    prompt: "stated clearly and in detail, leaving no room for doubt",
    tag: "同义替换 · Paraphrase",
  },
  fundamental: {
    prompt: "forming a necessary base or core; of central importance",
    tag: "同义替换 · Paraphrase",
  },
  inevitably: {
    prompt: "as is certain to happen; unavoidably",
    tag: "同义替换 · Paraphrase",
  },
  interpret: {
    prompt: "explain or understand the meaning of information or data",
    tag: "同义替换 · Paraphrase",
  },
  relevant: {
    prompt: "closely connected or appropriate to the matter being discussed",
    tag: "同义替换 · Paraphrase",
  },
  significant: {
    prompt: "sufficiently great or important to be worthy of attention",
    tag: "同义替换 · Paraphrase",
  },
  transparent: {
    prompt: "easy to perceive or verify; open and free from deceit",
    tag: "同义替换 · Paraphrase",
  },
  widespread: {
    prompt: "found or distributed over a large area or number of people",
    tag: "同义替换 · Paraphrase",
  },
};

function inferPosEnglishLabel(meaning: string): string {
  const m = meaning.trim();
  if (/^(v\.|vt\.|vi\.)/i.test(m)) return "verb expression";
  if (/^adj\./i.test(m)) return "adjective modifier";
  if (/^adv\./i.test(m)) return "adverbial expression";
  if (/^n\./i.test(m)) return "noun concept";
  if (/^(prep\.|conj\.)/i.test(m)) return "linking expression";
  return "academic term";
}

function buildParaphrasePrompt(item: TrialWordSeed): { prompt: string; tag: string } {
  const cleanWord = item.word.trim();
  const key = cleanWord.toLowerCase();
  const curated = HIGH_EXAM_PARAPHRASE_BANK[key];
  if (curated) return curated;

  if (item.example) {
    const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const masked = item.example.replace(new RegExp(`\\b${escaped}\\b`, "gi"), "_____").trim();
    if (masked.includes("_____") && !masked.toLowerCase().includes(key)) {
      return {
        prompt: `Complete the collocation: "${masked}"`,
        tag: "固定搭配 · Collocation",
      };
    }
  }

  const posEn = inferPosEnglishLabel(item.meaning);
  const firstLetter = cleanWord[0]?.toUpperCase() ?? "A";
  return {
    prompt: `Select the precise ${posEn} (${cleanWord.length} letters, starts with "${firstLetter}") matching the context`,
    tag: "语境辨析 · Paraphrase",
  };
}

export type TrialWordCandidate = {
  id: string;
  text: string;
  meaning: string;
  phonetic: string | null;
  example?: string | null;
  frequency?: number;
};

export type TrialProgressEntry = ProgressLite & {
  everWrong?: boolean;
};

export type TrialWordSeed = {
  word: string;
  meaning: string;
  phonetic?: string;
  example?: string;
  isReview: boolean;
};

const FALLBACK_TRIAL_DISTRACTORS = [
  "forest",
  "lantern",
  "meadow",
  "courage",
  "compass",
  "harvest",
  "whisper",
  "crystal",
  "anchor",
  "glimpse",
];

function trialCandidateScore(
  w: TrialWordCandidate,
  progById: Map<string, TrialProgressEntry>,
  nowMs: number,
): number {
  const p = progById.get(w.id);
  let score = 0;
  if (p) {
    score += 100;
    if (p.due.getTime() <= nowMs) score += 200;
    if (p.everWrong) score += 150;
    score += Math.min(50, p.wrongCount * 10);
  }
  if (w.phonetic) score += 2;
  if (w.example) score += 1;
  return score;
}

/**
 * 从全量课程词库中挑选试炼单词（严格无 250-300 词上限）：
 * 1. 按小写词形去重；
 * 2. FSRS 到期词与 `everWrong` 弱词最先出列；
 * 3. 其余词库通过 `seed` 在全词库范围跨区间轮换采样。
 */
export function selectTrialWordSeeds(
  words: TrialWordCandidate[],
  progress: TrialProgressEntry[],
  opts: { now?: Date; limit?: number; seed?: number } = {},
): TrialWordSeed[] {
  const now = opts.now ?? new Date();
  const nowMs = now.getTime();
  const limit = Math.max(1, Math.min(12, opts.limit ?? 6));
  const seed = Math.abs(Math.floor(opts.seed ?? Date.now()));

  const progById = new Map(progress.map((p) => [p.wordId, p]));
  const dedupedByKey = new Map<string, TrialWordCandidate>();

  for (const w of words) {
    const clean = w.text.trim();
    const key = clean.toLowerCase();
    if (!clean) continue;
    const prev = dedupedByKey.get(key);
    if (!prev || trialCandidateScore(w, progById, nowMs) > trialCandidateScore(prev, progById, nowMs)) {
      dedupedByKey.set(key, { ...w, text: clean });
    }
  }

  const ordered = orderWords(Array.from(dedupedByKey.values()), progress, now);
  const priority: TrialWordCandidate[] = [];
  const rest: TrialWordCandidate[] = [];

  for (const w of ordered) {
    const p = progById.get(w.id);
    if (p && (p.due.getTime() <= nowMs || p.everWrong)) {
      priority.push(w);
    } else {
      rest.push(w);
    }
  }

  const picked: TrialWordSeed[] = [];
  const usedKeys = new Set<string>();

  for (const w of priority) {
    if (picked.length >= limit) break;
    const key = w.text.toLowerCase();
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    picked.push({
      word: w.text,
      meaning: w.meaning?.trim() || w.text,
      phonetic: w.phonetic ?? undefined,
      example: w.example ?? undefined,
      isReview: true,
    });
  }

  if (picked.length < limit && rest.length > 0) {
    const offset = (seed * 17) % rest.length;
    const stride = rest.length > limit * 3 ? Math.max(7, Math.floor(rest.length / 23) | 1) : 1;
    let cursor = offset;
    let scanned = 0;
    while (picked.length < limit && scanned < rest.length) {
      const cand = rest[cursor % rest.length];
      const key = cand.text.toLowerCase();
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        const p = progById.get(cand.id);
        picked.push({
          word: cand.text,
          meaning: cand.meaning?.trim() || cand.text,
          phonetic: cand.phonetic ?? undefined,
          example: cand.example ?? undefined,
          isReview: Boolean(p),
        });
      }
      cursor += stride;
      scanned += 1;
      if (scanned < rest.length && cursor % rest.length === offset) {
        cursor += 1;
      }
    }
  }

  return picked;
}

function tierTrialPrompts(
  ageTier: AgeTier,
  petName: string,
  meaning: string,
  idx: number,
  isReview: boolean,
): { beeBubble: string; beeBubbleEn: string; cue: string; cueEn: string } {
  const shortMeaning = meaning.split(/[；;]/)[0]?.trim() || meaning;
  const tagZh = isReview ? "【复习加固】" : `【词灵试炼 ${idx + 1}】`;
  switch (ageTier) {
    case "fairytale":
      return {
        beeBubble: isReview ? `老朋友“${shortMeaning}”还记得吗？` : `这片星屑写着“${shortMeaning}”！`,
        beeBubbleEn: isReview
          ? `Do you remember this returning word from earlier?`
          : `Catch the starlight spark for "${shortMeaning}"!`,
        cue: `${tagZh}${petName}，点亮代表「${shortMeaning}」的星语符文！`,
        cueEn: `${petName}, illuminate the rune for "${shortMeaning}"!`,
      };
    case "campus":
      return {
        beeBubble: isReview ? `复习抽查：哪个词表示“${shortMeaning}”？` : `高频词卡：“${shortMeaning}”怎么说？`,
        beeBubbleEn: isReview
          ? `Quick review check—match the exact term!`
          : `Flashcard challenge: lock onto this meaning!`,
        cue: `${tagZh}${petName}，锁定对应「${shortMeaning}」的英文单词！`,
        cueEn: `${petName}, match the target term for "${shortMeaning}"!`,
      };
    case "youth":
      return {
        beeBubble: isReview ? `回溯卷宗：确认“${shortMeaning}”的词条！` : `新线索指向“${shortMeaning}”，请校验！`,
        beeBubbleEn: isReview
          ? `Re-examine the archive entry from your prior case!`
          : `Verify the dossier keyword matching this sense!`,
        cue: `${tagZh}${petName}，筛选对应「${shortMeaning}」的精准用词！`,
        cueEn: `${petName}, select the dossier word for "${shortMeaning}"!`,
      };
    case "global":
      return {
        beeBubble: isReview ? `复盘关键表达：“${shortMeaning}”！` : `语境推演：匹配“${shortMeaning}”！`,
        beeBubbleEn: isReview
          ? `Reinforce this high-value expression in your repertoire!`
          : `Context drill: pinpoint the expression for "${shortMeaning}"!`,
        cue: `${tagZh}${petName}，选出或拼出「${shortMeaning}」！`,
        cueEn: `${petName}, produce the exact term for "${shortMeaning}"!`,
      };
  }
}

export function buildDailyTrialBeats(params: {
  courseCode: string;
  ageTier: AgeTier;
  petName: string;
  seeds: TrialWordSeed[];
  distractorPool: string[];
  seed?: number;
  focusMode?: TrialFocusMode;
}): BeeStoryBeat[] {
  const { courseCode, ageTier, petName, seeds, distractorPool } = params;
  const seed = Math.abs(Math.floor(params.seed ?? 1));
  const noPressure = isNoPressureCourse(courseCode);
  const highExam = !noPressure && isHighExamTier(ageTier);
  const focusMode: TrialFocusMode = params.focusMode ?? "mixed";
  const pool = [...distractorPool, ...FALLBACK_TRIAL_DISTRACTORS];
  const castMinCount = Math.min(2, Math.floor(seeds.length / 2));

  return seeds.map((item, idx) => {
    const cleanWord = item.word.trim();
    const key = cleanWord.toLowerCase();
    const canSpell = /^[A-Za-z]{3,14}$/.test(cleanWord);
    let mode: BeeBeatMode;
    if (noPressure) {
      mode = "cast";
    } else if (highExam && focusMode === "paraphrase") {
      mode = "cast";
    } else if (highExam && focusMode === "dictation") {
      mode = canSpell ? "spell" : "cast";
    } else {
      mode = canSpell && idx >= castMinCount ? "spell" : "cast";
    }

    let challengeType: BeeChallengeType = "standard";
    if (highExam) {
      challengeType = mode === "spell" ? "dictation" : "paraphrase";
    }

    const distractors: string[] = [];
    for (let i = 0; i < pool.length && distractors.length < 3; i++) {
      const raw = pool[(idx * 5 + seed + i * 3) % pool.length]?.trim();
      if (!raw) continue;
      if (
        raw.toLowerCase() !== key &&
        !distractors.some((d) => d.toLowerCase() === raw.toLowerCase())
      ) {
        distractors.push(raw);
      }
    }
    for (const fb of FALLBACK_TRIAL_DISTRACTORS) {
      if (distractors.length >= 3) break;
      if (
        fb.toLowerCase() !== key &&
        !distractors.some((d) => d.toLowerCase() === fb.toLowerCase())
      ) {
        distractors.push(fb);
      }
    }

    const spellHoles = mode === "spell" ? computeSpellHoles(cleanWord) : [];
    const spellTiles =
      mode === "spell"
        ? buildSpellTiles(cleanWord, spellHoles, seed + idx * 7 + courseCode.length)
        : [];
    const prompts = tierTrialPrompts(ageTier, petName, item.meaning, idx, item.isReview);
    const paraphraseInfo =
      challengeType === "paraphrase" ? buildParaphrasePrompt(item) : undefined;
    const sentenceEn =
      item.example && item.example.toLowerCase().includes(key)
        ? item.example
        : `Remember "${cleanWord}" (${item.meaning.split(/[；;]/)[0]?.trim() || item.meaning}).`;
    const sentenceZh = `「${cleanWord}」表示：${item.meaning}`;

    let beeBubble = prompts.beeBubble;
    let beeBubbleEn = prompts.beeBubbleEn;
    if (challengeType === "dictation") {
      beeBubble = "听英音直拼：仔细聆听读音并拼出目标词！";
      beeBubbleEn = "Dictation drill: listen carefully and spell the exact word!";
    } else if (challengeType === "paraphrase") {
      beeBubble = "同义替换校验：找出精准匹配的学术表达！";
      beeBubbleEn = "Paraphrase match: pinpoint the exact equivalent term!";
    }

    let chargeMs = 12000;
    if (ageTier === "fairytale") {
      chargeMs = 13500;
    } else if (challengeType === "dictation") {
      chargeMs = 15000;
    }

    return {
      beatIndex: idx,
      mode,
      challengeType,
      paraphrasePrompt: paraphraseInfo?.prompt,
      collocationTag: paraphraseInfo?.tag,
      beeBubble,
      beeBubbleEn,
      cue:
        challengeType === "dictation"
          ? `【听音直拼】${item.meaning.split(/[；;]/)[0]?.trim() || item.meaning}`
          : prompts.cue,
      cueEn:
        challengeType === "dictation"
          ? `Listen to the British pronunciation and spell the word.`
          : paraphraseInfo?.prompt ?? prompts.cueEn,
      chargeMs,
      en: sentenceEn,
      zh: sentenceZh,
      targetWord: cleanWord,
      phonetic: item.phonetic ?? "",
      meaning: item.meaning,
      orbs: deterministicOrder([cleanWord, ...distractors], seed + idx * 3, (s) => s),
      spellHoles,
      spellTiles,
    };
  });
}

export function computeTrialSettlement(input: {
  cleared: boolean;
  clientStars: number;
  clientScore: number;
  wordResults?: { word: string; correct: boolean }[];
  hearts?: number;
  maxHearts?: number;
  mistakes?: number;
  totalBeats?: number;
}): {
  cleared: boolean;
  stars: number;
  score: number;
  effectiveMistakes: number;
  coinsEarned: number;
  xpEarned: number;
  petXpEarned: number;
} {
  const failedFromWords = input.wordResults
    ? input.wordResults.filter((w) => !w.correct).length
    : 0;
  const effectiveMistakes = Math.max(input.mistakes ?? 0, failedFromWords);

  if (!input.cleared) {
    return {
      cleared: false,
      stars: 0,
      score: Math.max(0, Math.min(60, Math.round(input.clientScore))),
      effectiveMistakes,
      coinsEarned: 0,
      xpEarned: 8,
      petXpEarned: 6,
    };
  }

  const expectedBeats = Math.max(1, input.totalBeats ?? 6);
  let maxAllowedStars = 3;
  if (typeof input.hearts === "number") {
    const maxHearts = input.maxHearts ?? 3;
    maxAllowedStars =
      input.hearts === maxHearts && effectiveMistakes === 0
        ? 3
        : input.hearts >= 2
          ? 2
          : 1;
  } else if (effectiveMistakes > 0) {
    maxAllowedStars = effectiveMistakes === 1 ? 2 : 1;
  }

  if (input.wordResults && input.wordResults.length > 0 && input.wordResults.length < expectedBeats) {
    maxAllowedStars = 1;
  }

  const stars = Math.max(1, Math.min(3, input.clientStars, maxAllowedStars));
  const score = Math.max(
    60,
    Math.min(100, Math.round(Math.min(input.clientScore, 100 - effectiveMistakes * 8))),
  );

  return {
    cleared: true,
    stars,
    score,
    effectiveMistakes,
    coinsEarned: 20 + stars * 6,
    xpEarned: 20 + stars * 6,
    petXpEarned: 18,
  };
}
