"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COURSE_UNLOCK_COST } from "@/game/content/cosmetics";
import { adventureMetaFor } from "@/game/placement";
import { CheckIcon, CoinIcon, LockIcon, SparkleIcon } from "@/components/game/GameIcons";

export type SwitchableCourse = {
  id: string;
  code: string;
  title: string;
  unlocked: boolean;
};

export default function CourseSwitcherModal({
  courses,
  activeCourseId,
  coins,
  isVip,
  triggerLabel = "切换教材",
  compact = false,
}: {
  courses: SwitchableCourse[];
  activeCourseId: string;
  coins: number;
  isVip: boolean;
  triggerLabel?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function switchCourse(courseId: string) {
    setBusyId(courseId);
    setError("");
    const res = await fetch("/api/courses/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId }),
    });
    const json = await res.json();
    setBusyId(null);
    if (!res.ok || !json.ok) {
      setError(json.error || "切换失败");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  async function unlockCourse(courseId: string) {
    setBusyId(courseId);
    setError("");
    const res = await fetch("/api/courses/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId }),
    });
    const json = await res.json();
    setBusyId(null);
    if (!res.ok || !json.ok) {
      setError(json.error || "解锁失败");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className={
          compact
            ? "inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-800 ring-1 ring-amber-300/80 transition active:scale-95"
            : "inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1.5 text-xs font-black text-white shadow-sm transition active:scale-95"
        }
      >
        <span>{triggerLabel}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-4 backdrop-blur-xs sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md space-y-3 rounded-3xl bg-[#fffdf8] p-5 text-slate-800 shadow-2xl ring-1 ring-black/10">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">切换 / 解锁学习教材</h2>
                <p className="text-[11px] text-slate-500">
                  语灵、装扮与金币永久保留，同一地图自动注入对应等级词句
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600"
              >
                关闭
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-0.5">
              {courses.map((c) => {
                const meta = adventureMetaFor(c.code);
                const isActive = c.id === activeCourseId;
                const accessible = c.unlocked || isVip;
                const busy = busyId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`rounded-2xl p-3.5 ring-1 transition ${
                      isActive
                        ? "bg-amber-50 ring-orange-400"
                        : "bg-white ring-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black text-slate-900">{meta.badge}</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {meta.recommendedFor}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-slate-500">{meta.tagline}</p>
                      </div>

                      {isActive ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-black text-white">
                          <CheckIcon className="h-3 w-3" />
                          当前装载
                        </span>
                      ) : accessible ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => switchCourse(c.id)}
                          className="shrink-0 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-black text-white active:scale-95 disabled:opacity-50"
                        >
                          {busy ? "切换中…" : "切换此等级"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || coins < COURSE_UNLOCK_COST}
                          onClick={() => unlockCourse(c.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-800 ring-1 ring-amber-300 active:scale-95 disabled:opacity-45"
                        >
                          <LockIcon className="h-3 w-3" />
                          <CoinIcon className="h-3.5 w-3.5" />
                          <span>{busy ? "解锁中…" : `${COURSE_UNLOCK_COST} 解锁`}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="flex items-center gap-1 text-xs font-extrabold text-amber-700">
                <CoinIcon className="h-3.5 w-3.5" />
                当前金币：{coins}
              </span>
              <Link
                href="/onboarding?mode=placement"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-100 px-3 py-1.5 text-xs font-black text-sky-700"
              >
                <SparkleIcon className="h-3.5 w-3.5" />
                <span>重新趣味定级</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
