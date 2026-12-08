"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AgeModePref } from "@/game/campaign";
import { withBasePath } from "@/lib/basePath";
import { EYE_CARE_OPTIONS, type EyeCareLimitMinutes } from "@/lib/eyeCare";
import { getGameSettings, saveGameSettings } from "@/lib/gameSettings";
import CourseSwitcherModal, { type SwitchableCourse } from "@/components/game/CourseSwitcherModal";
import { CrownIcon, SparkleIcon } from "@/components/game/GameIcons";

const AGE_MODES: { key: AgeModePref; label: string; desc: string }[] = [
  { key: "auto", label: "自动匹配", desc: "按课程自动匹配：童话 / 校园 / 推理 / 环球实战" },
  { key: "fairytale", label: "启蒙童话", desc: "温和节奏 + 萤火糖果桥与失窃书页，专注双语听读" },
  { key: "campus", label: "初中校园", desc: "标准节奏 + 早八钟楼、宵禁潜行与毒舌监考官" },
  { key: "youth", label: "高中推理", desc: "高阶节奏 + 现场勘查、暗码推演与控辩反驳战" },
  { key: "global", label: "环球实战", desc: "雅思实战 + 国际机场、开题答辩与跨国谈判桌" },
];

export default function ProfileSettingsCard({
  ageMode,
  courses,
  activeCourseId,
  activeCourseBadge,
  coins,
  isVip,
}: {
  ageMode: AgeModePref;
  courses: SwitchableCourse[];
  activeCourseId: string;
  activeCourseBadge: string;
  coins: number;
  isVip: boolean;
}) {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState<AgeModePref>(ageMode);
  const [pendingMode, setPendingMode] = useState<AgeModePref | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [eyeCareMinutes, setEyeCareMinutes] = useState<EyeCareLimitMinutes>(
    () => getGameSettings().eyeCareMinutes,
  );

  function changeEyeCareLimit(minutes: EyeCareLimitMinutes) {
    const next = saveGameSettings({ eyeCareMinutes: minutes });
    setEyeCareMinutes(next.eyeCareMinutes);
  }

  const currentModeDef = AGE_MODES.find((m) => m.key === selectedMode) ?? AGE_MODES[0];
  const pendingModeDef = pendingMode ? AGE_MODES.find((m) => m.key === pendingMode) : null;

  async function confirmChangeAgeMode(next: AgeModePref) {
    const prevMode = selectedMode;
    setPendingMode(null);
    setErrorMsg("");
    setSelectedMode(next);
    setSaving(true);
    try {
      const res = await fetch(withBasePath("/api/profile/preferences"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ageMode: next }),
      });
      if (!res.ok) {
        setSelectedMode(prevMode);
        setErrorMsg("切换失败，请稍后重试");
        return;
      }
      router.refresh();
    } catch {
      setSelectedMode(prevMode);
      setErrorMsg("网络异常，剧情风格未保存");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#EADAC0] bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black text-[#2C221E]">冒险词阶与风格</h2>
          <p className="text-xs font-medium text-[#7A685E]">
            当前：<strong className="text-[#B86814]">{activeCourseBadge}</strong> ·{" "}
            {isVip ? "VIP 冒险家" : "免费冒险者"}
          </p>
        </div>
        {isVip && (
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#FFF2D6] px-2.5 py-1 text-[11px] font-black text-[#B86814]">
            <CrownIcon className="h-3 w-3" />
            VIP
          </span>
        )}
      </div>

      {/* 年龄风格切换 */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#7A685E]">
          <span>剧情风格</span>
          {saving && <span className="text-[#B86814]">保存中…</span>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {AGE_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              disabled={saving}
              onClick={() => {
                setErrorMsg("");
                if (m.key === selectedMode) {
                  setPendingMode(null);
                  return;
                }
                setPendingMode(m.key);
              }}
              className={`rounded-2xl border-2 p-2.5 text-left transition ${
                selectedMode === m.key
                  ? "border-[#F3B352] bg-[#FFF6E5]"
                  : pendingMode === m.key
                    ? "border-[#1E5B94] bg-[#F2F8FF]"
                    : "border-[#EADAC0] bg-white hover:bg-[#FAF3E8]"
              }`}
            >
              <div className="text-xs font-black text-[#2C221E]">{m.label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#7A685E]">{m.desc}</div>
            </button>
          ))}
        </div>

        {pendingMode && pendingModeDef && (
          <div
            data-age-mode-confirm="true"
            role="alertdialog"
            aria-label="确认切换剧情风格"
            className="mt-2.5 space-y-2 rounded-2xl border border-[#C3DFF7] bg-[#F2F8FF] p-3 text-xs"
          >
            <div className="font-black text-[#1E5B94]">
              确认将剧情风格从「{currentModeDef.label}」切换为「{pendingModeDef.label}」？
            </div>
            <p className="text-[11px] font-medium leading-relaxed text-[#4F6D8A]">
              仅切换主线剧本与视觉氛围，当前课程词库进度、金币与已收编语灵将完全保留。
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingMode(null)}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#5B493F]"
              >
                取消
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void confirmChangeAgeMode(pendingMode)}
                className="rounded-xl bg-[#1E5B94] px-3.5 py-1.5 text-xs font-black text-white active:scale-95 disabled:opacity-50"
              >
                确认切换
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-2 rounded-xl bg-[#FEECE9] px-3 py-1.5 text-xs font-bold text-[#C23B2B]">
            {errorMsg}
          </div>
        )}
      </div>

      {/* 家长每日护眼提醒时长 */}
      <div className="border-t border-[#EFE3D0] pt-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-black text-[#2C221E]">👀 每日护眼提醒</span>
          <span className="text-[11px] font-medium text-[#7A685E]">达标后于结算弹窗提示休息</span>
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F3E9D8] p-1">
          {EYE_CARE_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              type="button"
              data-profile-eyecare={String(opt.minutes)}
              onClick={() => changeEyeCareLimit(opt.minutes)}
              className={`rounded-lg py-1.5 text-xs font-black transition ${
                eyeCareMinutes === opt.minutes
                  ? "bg-[#2BB673] text-white"
                  : "text-[#5B493F]"
              }`}
            >
              {opt.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {activeCourseId && (
          <CourseSwitcherModal
            courses={courses}
            activeCourseId={activeCourseId}
            coins={coins}
            isVip={isVip}
            triggerLabel="切换冒险词阶"
          />
        )}
        <Link
          href="/onboarding?mode=placement"
          className="kid-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black"
        >
          <SparkleIcon className="h-3.5 w-3.5" />
          <span>重新挑难度</span>
        </Link>
      </div>
    </div>
  );
}
