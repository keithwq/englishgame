export type WordProgressLike = {
  reps: number;
  isFavorite: boolean;
  wrongCount: number;
  everWrong: boolean;
  state: number;
  due?: Date | string;
};

export type DedupeWordEntry = {
  id: string;
  text: string;
  meaning: string;
  phonetic: string | null;
  example?: string | null;
  progress?: WordProgressLike | null;
};

export type InscribedWordEntry = {
  word: string;
  meaning: string;
  phonetic: string | null;
  everWrong: boolean;
};

function progressScore(entry: DedupeWordEntry): number {
  let score = 0;
  if (entry.progress) {
    score += 10;
    score += Math.min(100, entry.progress.reps * 2);
    if (entry.progress.isFavorite) score += 20;
    if (entry.progress.everWrong) score += 10;
  }
  if (entry.phonetic) score += 2;
  if (entry.example) score += 1;
  return score;
}

export function dedupeWordsByText<T extends DedupeWordEntry>(words: T[]): T[] {
  const indexByKey = new Map<string, number>();
  const result: T[] = [];

  for (const item of words) {
    const key = item.text.trim().toLowerCase();
    if (!key) continue;
    const existingIdx = indexByKey.get(key);
    if (existingIdx === undefined) {
      indexByKey.set(key, result.length);
      result.push(item);
      continue;
    }
    const prev = result[existingIdx];
    if (progressScore(item) > progressScore(prev)) {
      result[existingIdx] = item;
    }
  }

  return result;
}

export function dedupeInscribedWords<T extends InscribedWordEntry>(items: T[]): T[] {
  const indexByKey = new Map<string, number>();
  const result: T[] = [];

  for (const item of items) {
    const key = item.word.trim().toLowerCase();
    if (!key) continue;
    const existingIdx = indexByKey.get(key);
    if (existingIdx === undefined) {
      indexByKey.set(key, result.length);
      result.push({ ...item });
      continue;
    }
    const prev = result[existingIdx];
    result[existingIdx] = {
      ...prev,
      meaning: prev.meaning || item.meaning,
      phonetic: prev.phonetic ?? item.phonetic,
      everWrong: prev.everWrong || item.everWrong,
    };
  }

  return result;
}
