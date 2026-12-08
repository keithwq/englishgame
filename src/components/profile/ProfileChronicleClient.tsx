"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AgeModePref } from "@/game/campaign";
import type { SwitchableCourse } from "@/components/game/CourseSwitcherModal";
import ProfileSettingsCard from "@/components/profile/ProfileSettingsCard";
import AccountSecurityCard from "@/components/profile/AccountSecurityCard";
import ProfileTabs from "@/components/ProfileTabs";
import type { WeeklyStudyReport } from "@/lib/studyReport";
import { speak } from "@/lib/tts";

export type InscribedWordItem = {
  word: string;
  meaning: string;
  phonetic?: string | null;
  everWrong: boolean;
};

export default function ProfileChronicleClient({
  weeklyReport,
  inscribedWords,
  weakWordCount,
  weakWords = [],
  isGuest,
  ageMode,
  courses,
  activeCourseId,
  activeCourseBadge,
  coins,
  isVip,
  children,
}: {
  weeklyReport?: WeeklyStudyReport;
  inscribedWords: InscribedWordItem[];
  weakWordCount: number;
  weakWords?: { word: string; meaning: string; phonetic?: string }[];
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
      {/* 家长极简学习周报卡 */}
      {weeklyReport && (
        <section
          data-parent-weekly-report="true"
          className="kid-card rounded-[24px] p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-game-display text-base font-black text-[#2C221E]">
                📊 本周学习简报
              </h2>
              <p className="text-[11px] font-medium text-[#7A685E]">
                近 7 天共练习 {weeklyReport.weekSessions} 场
                {weeklyReport.weekSessions > 0 ? ` · 综合正确率 ${weeklyReport.accuracyPct}%` : ""}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#EAF4FF] px-2.5 py-1 text-[11px] font-black text-[#1E5B94]">
              家长视角
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-[#EADAC0] bg-white px-2 py-2">
              <div className="text-base font-black text-[#2C221E] tabular-nums">
                {weeklyReport.todayMinutes} 分钟
              </div>
              <div className="text-[10px] font-bold text-[#7A685E]">今日学习</div>
            </div>
            <div className="rounded-2xl border border-[#EADAC0] bg-white px-2 py-2">
              <div className="text-base font-black text-[#1E5B94] tabular-nums">
                {weeklyReport.weekMinutes} 分钟
              </div>
              <div className="text-[10px] font-bold text-[#7A685E]">近 7 天累计</div>
            </div>
            <div className="rounded-2xl border border-[#EADAC0] bg-white px-2 py-2">
              <div className="text-base font-black text-[#1E7A48] tabular-nums">
                {weeklyReport.weeklyNewWords} / {weeklyReport.weeklyReviewedWords}
              </div>
              <div className="text-[10px] font-bold text-[#7A685E]">新学 / 巩固词</div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF3E8] px-3 py-2 text-xs">
            <span className="font-bold text-[#5B493F]">
              失误构成：
              <strong className="text-[#C23B2B]">
                选错/拼错 {weeklyReport.answerWrongCount} 次
              </strong>
              {" · "}
              <strong className="text-[#B86814]">
                读题超时 {weeklyReport.timeoutCount} 次
              </strong>
            </span>
            {weeklyReport.weeklyClearedWeakWords > 0 && (
              <span className="rounded-full bg-[#EAF6EE] px-2 py-0.5 text-[10px] font-black text-[#1E7A48]">
                本周消错 {weeklyReport.weeklyClearedWeakWords} 词
              </span>
            )}
          </div>

          <p className="mt-2 text-xs font-medium leading-relaxed text-[#6E5D54]">
            💡 {weeklyReport.parentTip}
          </p>
        </section>
      )}

      {/* 待收服词灵 / 薄弱词特训 */}
      {weakWordCount > 0 && (
        <div className="kid-card rounded-[24px] border-[#F5C5BC] bg-[#FFF8F6] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-game-display text-base font-black text-[#C23B2B]">
                🔥 待收服词灵 · 薄弱词特训（{weakWordCount}）
              </h2>
              <p className="text-xs font-medium text-[#7A685E]">
                在错词特训战中答对即可消错收服，闭环清除“待收服”标记
              </p>
            </div>
          </div>

          {weakWords.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {weakWords.map((w) => (
                <button
                  key={w.word}
                  type="button"
                  onClick={() => speak(w.word, "en-US")}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-[#F5C5BC] bg-white px-3 py-1.5 text-xs font-bold text-[#C23B2B] transition active:scale-95"
                >
                  <span>🔊</span>
                  <span className="font-black">{w.word}</span>
                  <span className="text-[#7A685E]">
                    · {w.meaning.split(/[；;]/)[0]?.trim() || w.meaning}
                  </span>
                </button>
              ))}
            </div>
          )}

          <Link
            href="/play?enter=revenge"
            className="kid-btn-primary mt-3 flex w-full items-center justify-center gap-2 py-2.5 text-xs font-black"
          >
            <span>⚔️ 立即特训这 {weakWordCount} 个弱词</span>
          </Link>
        </div>
      )}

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
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/play?enter=trial"
              className="shrink-0 rounded-xl bg-[#EAF4FF] px-2.5 py-1.5 text-xs font-black text-[#1E5B94] active:scale-95"
            >
              ✨ 每日词灵试炼
            </Link>
            {weakWordCount > 0 && (
              <Link
                href="/play?enter=revenge"
                className="shrink-0 rounded-xl bg-[#FEECE9] px-3 py-1.5 text-xs font-black text-[#C23B2B] active:scale-95"
              >
                🔥 去挑战 ({weakWordCount})
              </Link>
            )}
          </div>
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
              在地图探索词印或完成主线关卡后，收集到的单词就会亮在这里。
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
          <ProfileTabs hideLogout courseId={activeCourseId} weakWordCount={weakWordCount} />
        </div>
      </details>

      <AccountSecurityCard isGuest={isGuest} />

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
