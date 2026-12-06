"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AgeModePref } from "@/game/campaign";
import type { SwitchableCourse } from "@/components/game/CourseSwitcherModal";
import ProfileSettingsCard from "@/components/profile/ProfileSettingsCard";
import ProfileTabs from "@/components/ProfileTabs";
import { speak } from "@/lib/tts";

export type InscribedWordItem = {
  word: string;
  meaning: string;
  phonetic?: string | null;
  everWrong: boolean;
};

export default function ProfileChronicleClient({
  inscribedWords,
  weakWordCount,
  isGuest,
  ageMode,
  courses,
  activeCourseId,
  activeCourseBadge,
  coins,
  isVip,
  children,
}: {
  inscribedWords: InscribedWordItem[];
  weakWordCount: number;
  isGuest: boolean;
  ageMode: AgeModePref;
  courses: SwitchableCourse[];
  activeCourseId: string;
  activeCourseBadge: string;
  coins: number;
  isVip: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();

  return (
    <div className="space-y-4">
      {/* 本章留下的星语词印 */}
      <div className="kid-card rounded-[24px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-game-display text-base font-black text-[#2C221E]">
              📜 本章收集的星语
            </h2>
            <p className="text-xs font-medium text-[#7A685E]">
              {inscribedWords.length > 0
                ? "点击单词卡片听发音"
                : "你还没有在这一章收集到星语"}
            </p>
          </div>
          {weakWordCount > 0 && (
            <Link
              href="/play?enter=revenge"
              className="shrink-0 rounded-xl bg-[#FEECE9] px-3 py-1.5 text-xs font-black text-[#C23B2B] active:scale-95"
            >
              🔥 去挑战 ({weakWordCount})
            </Link>
          )}
        </div>

        {inscribedWords.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {inscribedWords.map((item) => (
              <button
                key={item.word}
                type="button"
                onClick={() => speak(item.word, "en-US")}
                className={`inline-flex items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                  item.everWrong
                    ? "border-[#F5C5BC] bg-[#FFF0ED] text-[#C23B2B]"
                    : "border-[#EADAC0] bg-white text-[#2C221E]"
                }`}
              >
                <span>🔊</span>
                <span className="font-black">{item.word}</span>
                <span className="text-[#7A685E]">
                  · {item.meaning.split(/[；;]/)[0]?.trim() || item.meaning}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl bg-[#F7EFE2] p-3.5 text-center">
            <p className="text-xs font-medium leading-relaxed text-[#7A685E]">
              在庭院拾取星光词印、或安抚护蜜小嗡后，收集到的单词就会亮在这里。
            </p>
            <Link
              href="/play?enter=play"
              className="kid-btn-primary mt-3 inline-block px-4 py-2 text-xs font-black"
            >
              去星光庭院 →
            </Link>
          </div>
        )}
      </div>

      {children}

      {/* 收起的家长与进阶设置 */}
      <details className="kid-card group rounded-[24px] p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-black text-[#2C221E] select-none">
          <span>⚙ 家长与进阶设置</span>
          <span className="text-xs font-bold text-[#B86814] transition group-open:rotate-180">
            ▾
          </span>
        </summary>
        <div className="mt-3 space-y-4 border-t border-[#EFE3D0] pt-3">
          <ProfileSettingsCard
            ageMode={ageMode}
            courses={courses}
            activeCourseId={activeCourseId}
            activeCourseBadge={activeCourseBadge}
            coins={coins}
            isVip={isVip}
          />
          <ProfileTabs hideLogout />
        </div>
      </details>

      <button
        type="button"
        onClick={async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          router.push("/");
          router.refresh();
        }}
        className="w-full rounded-2xl bg-[#FEECE9] py-3 text-sm font-bold text-[#C23B2B] active:scale-95"
      >
        {isGuest ? "退出当前试玩存档" : "退出登录"}
      </button>
    </div>
  );
}
