import { WORD_QUESTION_TYPES, type WordQuestionType } from "./constants";

export type WordOption = {
  id?: string;
  text: string;
  meaning: string;
  phonetic?: string | null;
  example?: string | null;
};

export type WordQuestion = {
  wordId: string;
  type: WordQuestionType;
  prompt: string;
  phonetic?: string | null;
  options: string[]; // 选项文本（看意选词/听音辨词是单词，看词选义是释义）
  answer: number; // 正确选项索引
  word: { text: string; meaning: string; phonetic?: string | null; example?: string | null };
  speak?: string; // 听音辨词需要朗读的文本
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickType(force?: WordQuestionType): WordQuestionType {
  if (force) return force;
  return WORD_QUESTION_TYPES[Math.floor(Math.random() * WORD_QUESTION_TYPES.length)].key;
}

/**
 * 为一组单词生成题目。distractorPool 提供干扰项来源（同课程其它单词的 text/meaning）。
 */
export function buildWordQuestions(
  words: WordOption[],
  opts: { type?: WordQuestionType; distractorPool?: WordOption[] } = {},
): WordQuestion[] {
  const pool = opts.distractorPool && opts.distractorPool.length > 0 ? opts.distractorPool : words;

  return words.map((w) => {
    const type = pickType(opts.type);
    // 干扰项：从 pool 中挑 3 个不等于当前词的
    const others = shuffle(pool.filter((p) => p.text !== w.text)).slice(0, 3);

    let options: string[] = [];
    let prompt = "";
    let speak: string | undefined;

    if (type === "choose_meaning") {
      prompt = w.text;
      options = shuffle([w.meaning, ...others.map((o) => o.meaning)]);
    } else if (type === "choose_word") {
      prompt = w.meaning;
      options = shuffle([w.text, ...others.map((o) => o.text)]);
    } else {
      // listen 听音辨词
      prompt = "听发音，选出你听到的单词";
      speak = w.text;
      options = shuffle([w.text, ...others.map((o) => o.text)]);
    }

    const answer = options.indexOf(
      type === "choose_meaning" ? w.meaning : w.text,
    );

    return {
      wordId: w.id ?? "",
      type,
      prompt,
      phonetic: w.phonetic ?? null,
      options,
      answer,
      word: {
        text: w.text,
        meaning: w.meaning,
        phonetic: w.phonetic ?? null,
        example: w.example ?? null,
      },
      speak,
    };
  });
}

// 扩展类型：带 id 的单词（来自 DB）
export type DbWord = {
  id: string;
  text: string;
  meaning: string;
  phonetic?: string | null;
  example?: string | null;
};

export function buildWordQuestionsFromDb(
  words: DbWord[],
  opts: { type?: WordQuestionType; distractorPool?: DbWord[] } = {},
): WordQuestion[] {
  const pool = (opts.distractorPool && opts.distractorPool.length > 0 ? opts.distractorPool : words).map(
    (w) => ({ id: w.id, text: w.text, meaning: w.meaning, phonetic: w.phonetic, example: w.example }),
  );
  return buildWordQuestions(
    words.map((w) => ({ id: w.id, text: w.text, meaning: w.meaning, phonetic: w.phonetic, example: w.example })),
    { type: opts.type, distractorPool: pool },
  );
}
