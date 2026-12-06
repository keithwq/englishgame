"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AgeModePref } from "@/game/campaign";
import CourseSwitcherModal, { type SwitchableCourse } from "@/components/game/CourseSwitcherModal";
import { CrownIcon, SparkleIcon } from "@/components/game/GameIcons";

const AGE_MODES: { key: AgeModePref; label: string; desc: string }[] = [
  { key: "auto", label: "自动匹配", desc: "小学→启蒙童话 · KET/初中→少年吐槽 · 高中→青春进阶" },
  { key: "fairytale", label: "启蒙童话", desc: "温和节奏 + 萤火糖果桥专属关，专注双语听读" },
  { key: "campus", label: "少年吐槽", desc: "标准节奏 + 午夜钟楼与谜语回廊专属关" },
  { key: "youth", label: "青春进阶", desc: "高难拼词节奏 + 暗码推演与礼堂裁决专属关" },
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
  const [saving, setSaving] = useState(false);

  async function changeAgeMode(next: AgeModePref) {
    setSelectedMode(next);
    setSaving(true);
    await fetch("/api/profile/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ageMode: next }),
    });
    setSaving(false);
    router.refresh();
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
              onClick={() => changeAgeMode(m.key)}
              className={`rounded-2xl border-2 p-2.5 text-left transition ${
                selectedMode === m.key
                  ? "border-[#F3B352] bg-[#FFF6E5]"
                  : "border-[#EADAC0] bg-white hover:bg-[#FAF3E8]"
              }`}
            >
              <div className="text-xs font-black text-[#2C221E]">{m.label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#7A685E]">{m.desc}</div>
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
