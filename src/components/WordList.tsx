"use client";

import { useEffect, useState } from "react";
import { speak } from "@/lib/tts";

type W = {
  id: string;
  text: string;
  meaning: string;
  phonetic: string | null;
  example: string | null;
  progress: { reps: number; isFavorite: boolean; wrongCount: number; everWrong: boolean; state: number } | null;
};

export default function WordList({
  filter,
  courseId,
}: {
  filter: "all" | "wrong" | "favorite";
  courseId?: string;
}) {
  const [words, setWords] = useState<W[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/words?filter=${filter}${courseId ? `&courseId=${courseId}` : ""}`)
      .then((r) => r.json())
      .then((j) => {
        setWords(j.data?.words ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [filter, courseId]);

  async function toggleFav(id: string, current?: boolean) {
    await fetch(`/api/words/${id}/favorite`, { method: "POST" });
    setWords((ws) =>
      ws.map((w) =>
        w.id === id
          ? {
              ...w,
              progress: {
                reps: w.progress?.reps ?? 0,
                isFavorite: !current,
                wrongCount: w.progress?.wrongCount ?? 0,
                everWrong: w.progress?.everWrong ?? false,
                state: w.progress?.state ?? 0,
              },
            }
          : w,
      ),
    );
  }

  if (loading) return <div className="py-10 text-center text-ink-soft">加载中…</div>;
  if (words.length === 0)
    return (
      <div className="py-12 text-center text-ink-soft">
        <div className="text-4xl">📭</div>
        <p className="mt-2">
          {filter === "favorite" ? "还没有收藏的单词" : filter === "wrong" ? "还没有错题，继续保持！" : "暂无单词"}
        </p>
      </div>
    );

  return (
    <ul className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      {words.map((w) => (
        <li key={w.id} className="flex items-start gap-3 p-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink">{w.text}</span>
              {w.phonetic && <span className="text-xs text-ink-soft">/{w.phonetic}/</span>}
              <button onClick={() => speak(w.text)} className="text-base" aria-label="朗读">🔊</button>
              {w.progress?.everWrong && <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-600">错题</span>}
            </div>
            <div className="text-sm text-ink-soft">{w.meaning}</div>
            {w.example && <div className="mt-0.5 text-xs text-ink-soft/70">例：{w.example}</div>}
          </div>
          <button
            onClick={() => toggleFav(w.id, w.progress?.isFavorite)}
            className={`text-xl ${w.progress?.isFavorite ? "" : "grayscale opacity-40"}`}
            aria-label="收藏"
          >
            {w.progress?.isFavorite ? "⭐" : "☆"}
          </button>
        </li>
      ))}
    </ul>
  );
}
