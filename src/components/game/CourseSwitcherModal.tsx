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
  triggerLabel = "切换冒险词阶",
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
            ? "inline-flex items-center gap-1 rounded-xl bg-[#FFF2D6] px-2.5 py-1 text-xs font-black text-[#B86814] transition active:scale-95"
            : "kid-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-black"
        }
      >
        <span>{triggerLabel}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-xs sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="kid-card w-full max-w-md space-y-3 rounded-[28px] p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-game-display text-lg font-black text-[#2C221E]">切换冒险词阶</h2>
                <p className="text-xs font-medium text-[#7A685E]">
                  语灵、装扮与金币永久保留
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E]"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-[#FEECE9] px-3 py-2 text-xs font-bold text-[#C23B2B]">
                {error}
              </div>
            )}

            {!isVip && (
              <Link
                href="/pricing"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-[#F3B352] bg-[#FFF6E5] px-3.5 py-2 text-xs font-black text-[#9A5B13] transition hover:bg-[#FFEFCE]"
              >
                <span>👑 凭邀请码免费领 VIP，解锁全部 11 门课程</span>
                <span>去激活 →</span>
              </Link>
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
                    className={`rounded-2xl border-2 p-3.5 transition ${
                      isActive
                        ? "border-[#F3B352] bg-[#FFF6E5]"
                        : "border-[#EADAC0] bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-[#2C221E]">{meta.badge}</span>
                          <span className="text-xs font-bold text-[#B86814]">
                            {meta.recommendedFor}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-[#7A685E]">{meta.tagline}</p>
                      </div>

                      {isActive ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EAF6EE] px-2.5 py-1 text-xs font-black text-[#1E7A48]">
                          <CheckIcon className="h-3 w-3" />
                          当前
                        </span>
                      ) : accessible ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => switchCourse(c.id)}
                          className="kid-btn-primary shrink-0 px-3 py-1.5 text-xs font-black disabled:opacity-50"
                        >
                          {busy ? "切换中…" : "切换"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || coins < COURSE_UNLOCK_COST}
                          onClick={() => unlockCourse(c.id)}
                          className="kid-btn-secondary inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-xs font-extrabold disabled:opacity-45"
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

            <div className="flex items-center justify-between border-t border-[#EFE3D0] pt-3">
              <span className="flex items-center gap-1 text-xs font-extrabold text-[#B86814]">
                <CoinIcon className="h-3.5 w-3.5" />
                当前金币：{coins}
              </span>
              <Link
                href="/onboarding?mode=placement"
                onClick={() => setOpen(false)}
                className="kid-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black"
              >
                <SparkleIcon className="h-3.5 w-3.5" />
                <span>重新挑难度</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
