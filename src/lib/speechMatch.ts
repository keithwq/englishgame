function normalizeEnglish(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prevDiag = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const saved = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prevDiag;
      } else {
        dp[j] = 1 + Math.min(prevDiag, dp[j], dp[j - 1]);
      }
      prevDiag = saved;
    }
  }
  return dp[n];
}

const PHONETIC_EQUIVALENTS: Record<string, string[]> = {
  comet: ["comment", "commit", "comit"],
  breeze: ["breathe", "breez", "breezy", "breaths"],
  brook: ["brooke", "broke", "book", "bruk"],
  meadow: ["medal", "metal", "medo", "madow"],
  lantern: ["lanton", "landon", "lanten", "latern"],
  willow: ["willo", "wellow", "willa", "billow"],
  honey: ["hunny", "hony", "huney"],
  star: ["starr", "start", "starry"],
  moon: ["moone", "mood"],
  sparkle: ["spark", "sparkel", "sparkles", "sparkling"],
  whisper: ["wisper", "whispers", "whispered"],
  courage: ["curage", "carage", "encourage"],
  starlight: ["starlite", "starlights"],
  serenity: ["sereniti", "serene"],
  harmony: ["harmoni", "harmonies"],
};

function toPhoneticSkeleton(word: string): string {
  let s = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return "";
  s = s
    .replace(/ph/g, "f")
    .replace(/ck|q|c/g, "k")
    .replace(/z/g, "s")
    .replace(/th/g, "s")
    .replace(/ee|ea|ie|y/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/gh/g, "");
  if (s.length > 3 && s.endsWith("e")) {
    s = s.slice(0, -1);
  }
  return s.replace(/(.)\1+/g, "$1");
}

function isPluralVariation(target: string, candidate: string): boolean {
  if (!target || !candidate) return false;
  return (
    candidate === `${target}s` ||
    candidate === `${target}es` ||
    target === `${candidate}s` ||
    target === `${candidate}es`
  );
}

export type SpokenWordMatchResult = {
  matched: boolean;
  bestHeard: string;
  score: number;
};

export function matchSpokenWord(
  targetWord: string,
  transcripts: string[],
): SpokenWordMatchResult {
  const normTarget = normalizeEnglish(targetWord).replace(/\s+/g, "");
  if (!normTarget) {
    return { matched: false, bestHeard: "", score: 0 };
  }

  let bestHeard = "";
  let bestScore = 0;

  const targetEquivalents = PHONETIC_EQUIVALENTS[normTarget] ?? [];
  const pTarget = toPhoneticSkeleton(normTarget);

  for (const rawTranscript of transcripts) {
    const clean = normalizeEnglish(rawTranscript);
    if (!clean) continue;
    if (!bestHeard) bestHeard = rawTranscript.trim();

    const tokens = clean.split(" ");
    const joined = tokens.join("");

    if (tokens.includes(normTarget) || joined === normTarget) {
      return { matched: true, bestHeard: rawTranscript.trim(), score: 100 };
    }

    if (
      tokens.some((tok) => isPluralVariation(normTarget, tok)) ||
      isPluralVariation(normTarget, joined)
    ) {
      return { matched: true, bestHeard: rawTranscript.trim(), score: 94 };
    }

    if (
      targetEquivalents.some((eq) => tokens.includes(eq) || joined === eq)
    ) {
      return { matched: true, bestHeard: rawTranscript.trim(), score: 90 };
    }

    const candidates = Array.from(new Set([...tokens, joined]));
    for (const cand of candidates) {
      if (!cand) continue;

      if (normTarget.length >= 4 && cand.length >= 3 && pTarget) {
        const pCand = toPhoneticSkeleton(cand);
        if (pCand && pCand === pTarget) {
          return { matched: true, bestHeard: rawTranscript.trim(), score: 88 };
        }
        if (pCand && pTarget[0] === pCand[0]) {
          const pDist = levenshtein(pTarget, pCand);
          const pMaxLen = Math.max(pTarget.length, pCand.length);
          const pSim = pMaxLen > 0 ? 1 - pDist / pMaxLen : 0;
          if (
            (pTarget.length <= 5 && pDist <= 1) ||
            (pTarget.length >= 6 && pSim >= 0.75)
          ) {
            return { matched: true, bestHeard: rawTranscript.trim(), score: 82 };
          }
        }
      }

      const dist = levenshtein(normTarget, cand);
      const maxLen = Math.max(normTarget.length, cand.length);
      const similarity = maxLen > 0 ? 1 - dist / maxLen : 0;
      const score = Math.max(0, Math.min(100, Math.round(similarity * 100)));

      if (score > bestScore) {
        bestScore = score;
        bestHeard = rawTranscript.trim();
      }

      const shortMatch =
        normTarget.length <= 4 && dist <= 1 && normTarget[0] === cand[0];
      const longMatch = normTarget.length >= 5 && similarity >= 0.70;
      if (shortMatch || longMatch) {
        return { matched: true, bestHeard: rawTranscript.trim(), score: Math.max(75, score) };
      }
    }
  }

  return {
    matched: false,
    bestHeard,
    score: bestScore,
  };
}
