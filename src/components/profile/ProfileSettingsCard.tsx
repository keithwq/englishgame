"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AgeModePref } from "@/game/content/adventure";
import CourseSwitcherModal, { type SwitchableCourse } from "@/components/camp/CourseSwitcherModal";
import { CrownIcon, SparkleIcon } from "@/components/game/GameIcons";

const AGE_MODES: { key: AgeModePref; label: string; desc: string }[] = [
  { key: "auto", label: "自动匹配", desc: "小学→童话绘本 · KET/初中→生活吐槽 · 高中→推理" },
  { key: "fairytale", label: "启蒙低幼", desc: "温暖童话森林 + 双语有声绘本" },
  { key: "campus", label: "少年吐槽", desc: "家庭校园轻吐槽 + 非暴力生活 BOSS" },
  { key: "youth", label: "青春进阶", desc: "海滨学院悬疑推理与辩论交锋" },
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
    <div className="space-y-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black text-slate-900">冒险配置与教材管理</h2>
          <p className="text-[11px] text-slate-500">
            当前教材：<strong>{activeCourseBadge}</strong> ·{" "}
            {isVip ? "VIP 冒险家（全语灵/全教材畅玩）" : "免费冒险者（首套教材全免）"}
          </p>
        </div>
        {isVip && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black text-amber-800">
            <CrownIcon className="h-3 w-3" />
            VIP
          </span>
        )}
      </div>

      {/* 年龄风格切换 */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-600">
          <span>剧情与地图年龄风格</span>
          {saving && <span className="text-orange-500">保存中…</span>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {AGE_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => changeAgeMode(m.key)}
              className={`rounded-2xl p-2.5 text-left transition ${
                selectedMode === m.key
                  ? "bg-orange-50 ring-2 ring-orange-500"
                  : "bg-slate-50 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="text-xs font-black text-slate-900">{m.label}</div>
              <div className="mt-0.5 text-[10px] leading-snug text-slate-500">{m.desc}</div>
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
            triggerLabel="切换 / 解锁其他教材"
          />
        )}
        <Link
          href="/onboarding?mode=placement"
          className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1.5 text-xs font-black text-sky-700"
        >
          <SparkleIcon className="h-3.5 w-3.5" />
          <span>重测水平 / 定级</span>
        </Link>
      </div>
    </div>
  );
}
