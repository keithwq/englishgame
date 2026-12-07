"use client";

import { useEffect, useState } from "react";
import { speak } from "@/lib/tts";
import { dedupeWordsByText } from "@/lib/wordDedupe";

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
  const requestKey = `${filter}:${courseId ?? ""}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    fetch(`/api/words?filter=${filter}${courseId ? `&courseId=${courseId}` : ""}`)
      .then((r) => r.json())
      .then((j) => {
        if (!active) return;
        setWords(dedupeWordsByText(j.data?.words ?? []));
        setLoadedKey(requestKey);
      })
      .catch(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [filter, courseId, requestKey]);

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

  if (loading) return <div className="py-10 text-center text-xs font-bold text-[#7A685E]">加载中…</div>;
  if (words.length === 0)
    return (
      <div className="py-10 text-center text-[#7A685E]">
        <div className="text-4xl">📭</div>
        <p className="mt-2 text-xs font-bold">
          {filter === "favorite" ? "还没有收藏的单词" : filter === "wrong" ? "太棒了，没有待收服的词！" : "暂无单词"}
        </p>
      </div>
    );

  return (
    <ul className="divide-y divide-[#EFE3D0] overflow-hidden rounded-2xl border border-[#EADAC0] bg-white">
      {words.map((w) => (
        <li key={w.id} className="flex items-start gap-3 p-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-black text-[#2C221E]">{w.text}</span>
              {w.phonetic && <span className="text-xs font-medium text-[#8B766A]">{w.phonetic}</span>}
              <button onClick={() => speak(w.text)} className="text-base" aria-label="朗读">🔊</button>
              {w.progress?.everWrong && (
                <span className="rounded-lg bg-[#FEECE9] px-1.5 py-0.5 text-[10px] font-extrabold text-[#C23B2B]">
                  待收服
                </span>
              )}
            </div>
            <div className="text-xs font-bold text-[#5B493F]">{w.meaning}</div>
            {w.example && <div className="mt-0.5 text-xs text-[#8B766A]">例：{w.example}</div>}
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
