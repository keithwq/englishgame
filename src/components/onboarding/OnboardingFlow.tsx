"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  COSMETICS,
  PET_CATALOG,
  STARTER_COSMETIC_KEYS,
  STARTER_SPECIES_KEYS,
  type EquippedCosmetics,
  type PetSpeciesKey,
} from "@/game/content/cosmetics";
import { PLACEMENT_QUESTIONS, adventureMetaFor, recommendCourseCode } from "@/game/placement";
import { playSfx } from "@/lib/sfx";
import { withBasePath } from "@/lib/basePath";
import PetAvatar from "@/components/game/PetAvatar";
import { CheckIcon, SparkleIcon, SwordIcon } from "@/components/game/GameIcons";

type CourseOption = {
  id: string;
  code: string;
  title: string;
  description: string;
};

export default function OnboardingFlow({
  courses,
  initialSpecies = "fox",
  initialPetName = "小语",
  initialMode = "full",
}: {
  courses: CourseOption[];
  initialSpecies?: string;
  initialPetName?: string;
  initialMode?: "full" | "placement";
}) {
  const router = useRouter();
  const starterPets = PET_CATALOG.filter((p) => STARTER_SPECIES_KEYS.includes(p.key));
  const defaultSpecies: PetSpeciesKey = STARTER_SPECIES_KEYS.includes(initialSpecies as PetSpeciesKey)
    ? (initialSpecies as PetSpeciesKey)
    : "fox";

  const [step, setStep] = useState<1 | 2 | 3>(initialMode === "placement" ? 3 : 1);
  const [species, setSpecies] = useState<PetSpeciesKey>(defaultSpecies);
  const [petName, setPetName] = useState(initialPetName || "小语");

  // Step 2: 亲手拆新手盲盒 + 试穿装扮
  const [boxShaking, setBoxShaking] = useState(false);
  const [boxOpened, setBoxOpened] = useState(false);
  const [equipped, setEquipped] = useState<EquippedCosmetics>({
    head: null,
    aura: null,
    hand: "hand_wood_wand",
    neck: "neck_red_scarf",
  });

  // Step 3: 选等级或趣味定级
  const [quizActive, setQuizActive] = useState(initialMode === "placement");
  const [quizIdx, setQuizIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(PLACEMENT_QUESTIONS.length).fill(-1));
  const [selectedCode, setSelectedCode] = useState<string>(
    courses.find((c) => c.code === "ket")?.code ?? courses[0]?.code ?? "ket",
  );
  const [recommendation, setRecommendation] = useState<ReturnType<typeof recommendCourseCode> | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const activePet = starterPets.find((p) => p.key === species) ?? starterPets[0];
  const matchedCourse = courses.find((c) => c.code === selectedCode) ?? courses[0];
  const matchedMeta = adventureMetaFor(matchedCourse?.code ?? selectedCode);
  const starterItems = COSMETICS.filter((c) =>
    (STARTER_COSMETIC_KEYS as readonly string[]).includes(c.key),
  );

  function openStarterBox() {
    if (boxShaking || boxOpened) return;
    playSfx("pop");
    setBoxShaking(true);
    window.setTimeout(() => {
      setBoxShaking(false);
      setBoxOpened(true);
      playSfx("victory");
      setEquipped({
        head: "head_straw_hat",
        aura: "aura_campfire",
        hand: "hand_wood_wand",
        neck: "neck_red_scarf",
      });
    }, 650);
  }

  function answerQuestion(optIdx: number) {
    const next = [...answers];
    next[quizIdx] = optIdx;
    setAnswers(next);
    if (quizIdx + 1 < PLACEMENT_QUESTIONS.length) {
      setQuizIdx(quizIdx + 1);
    } else {
      const rec = recommendCourseCode(next);
      setRecommendation(rec);
      if (courses.some((c) => c.code === rec.courseCode)) {
        setSelectedCode(rec.courseCode);
      }
      setQuizActive(false);
    }
  }

  async function completeOnboarding() {
    if (!matchedCourse) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          species: initialMode === "placement" ? undefined : species,
          petName: initialMode === "placement" ? undefined : petName.trim() || activePet.name,
          courseCode: matchedCourse.code,
          equippedHead: equipped.head ?? null,
          equippedAura: equipped.aura ?? null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "保存失败");
        setSubmitting(false);
        return;
      }
      router.push("/camp");
      router.refresh();
    } catch {
      setError("网络错误，请重试");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#14102d] px-4 py-6 pt-safe pb-safe text-white">
      {/* 手绘营地全屏底图 */}
      <img
        src={withBasePath("/game-art/bg-camp-night.png")}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-70"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#130f2f]/80 via-[#1a1444]/65 to-[#120d2b]/95" />

      {/* 顶部进度 */}
      <div className="relative z-10">
        <div className="flex items-center justify-between text-xs font-extrabold text-amber-200">
          <span>{initialMode === "placement" ? "✨ 重新匹配冒险难度" : "🌟 语灵契约仪式"}</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 tabular-nums">
            {step}/3
          </span>
        </div>
        <div className="mt-2 flex gap-1.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full transition ${
                n <= step ? "bg-gradient-to-r from-amber-300 to-orange-400" : "bg-white/15"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step 1: 选语灵伙伴（突出手绘炽尾灵狐，其余诚实预告） */}
      {step === 1 && (
        <div className="relative z-10 my-auto space-y-4 py-3">
          <div className="text-center">
            <h1 className="text-2xl font-black text-white">唤醒你的冒险伙伴</h1>
            <p className="mt-1 text-xs text-white/70">免费 3 选 1 初始语灵 · 推荐手绘精绘「炽尾灵狐」</p>
          </div>

          <div className="rounded-3xl border border-amber-300/30 bg-[#1c1646]/80 p-5 text-center backdrop-blur-md">
            <div className="mx-auto h-36 w-36 actor-bob-slow">
              <PetAvatar species={species} cosmetics={equipped} />
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-black text-amber-200">
              <span>{activePet.name}</span>
              <span className="text-white/40">·</span>
              <span className="text-emerald-300">{activePet.trait}</span>
            </div>
            <p className="mt-2 text-xs text-white/75">{activePet.desc}</p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {starterPets.map((p) => {
              const selected = p.key === species;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setSpecies(p.key);
                    if (starterPets.some((sp) => sp.name === petName) || petName === "小语") {
                      setPetName(p.name);
                    }
                  }}
                  className={`flex flex-col items-center rounded-2xl p-2.5 text-center transition active:scale-95 ${
                    selected
                      ? "bg-amber-400/25 ring-2 ring-amber-300"
                      : "bg-white/8 ring-1 ring-white/12"
                  }`}
                >
                  {p.key === "fox" ? (
                    <img src={withBasePath("/game-art/pet-fox.png")} alt={p.name} className="h-12 w-12 object-contain" />
                  ) : (
                    <span className="grid h-12 w-12 place-items-center text-3xl">{p.emoji}</span>
                  )}
                  <span className="mt-1 text-[11px] font-black text-white">{p.name}</span>
                  {p.key === "fox" && (
                    <span className="mt-0.5 rounded-full bg-emerald-400/25 px-1.5 text-[9px] font-bold text-emerald-200">
                      手绘精装
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-white/75">为语灵取名</span>
            <input
              type="text"
              maxLength={12}
              value={petName}
              onChange={(e) => setPetName(e.target.value)}
              placeholder={activePet.name}
              className="w-full rounded-2xl border border-white/20 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none focus:border-amber-300"
            />
          </label>
        </div>
      )}

      {/* Step 2: 亲手拆新手盲盒 + 实时试穿装扮 */}
      {step === 2 && (
        <div className="relative z-10 my-auto space-y-4 py-3">
          <div className="text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-black text-amber-200">
              <SparkleIcon className="h-3.5 w-3.5" />
              <span>新手福利 · 亲手拆装扮盲盒</span>
            </span>
            <h1 className="mt-2 text-2xl font-black text-white">
              {boxOpened ? "为语灵戴上冒险装扮！" : "点击摇晃拆开免费礼盒"}
            </h1>
          </div>

          <div className="rounded-3xl border border-amber-300/30 bg-[#1c1646]/80 p-5 text-center backdrop-blur-md">
            {!boxOpened ? (
              <div className="py-4">
                <button
                  type="button"
                  onClick={openStarterBox}
                  className={`mx-auto grid h-36 w-36 place-items-center rounded-3xl bg-gradient-to-br from-amber-300/30 to-orange-500/30 text-7xl ring-2 ring-amber-300/60 transition active:scale-95 ${
                    boxShaking ? "animate-shake" : "animate-float"
                  }`}
                >
                  🎁
                </button>
                <p className="mt-4 text-xs font-bold text-amber-200">
                  {boxShaking ? "✨ 礼盒正在发光打开…" : "轻点礼盒，领取全套 4 件新手装扮！"}
                </p>
              </div>
            ) : (
              <div>
                <div className="mx-auto h-36 w-36 actor-bob-slow">
                  <PetAvatar species={species} cosmetics={equipped} />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-left">
                  {starterItems.map((item) => {
                    const isEq = equipped[item.slot] === item.key;
                    const toggleable = item.slot === "head" || item.slot === "aura";
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={!toggleable}
                        onClick={() => {
                          playSfx("pop");
                          setEquipped((prev) => ({
                            ...prev,
                            [item.slot]: prev[item.slot] === item.key ? null : item.key,
                          }));
                        }}
                        className={`flex items-center gap-2 rounded-2xl p-2.5 text-xs transition ${
                          isEq
                            ? "bg-amber-400/20 ring-1 ring-amber-300"
                            : "bg-white/8 ring-1 ring-white/10"
                        }`}
                      >
                        <span className="text-xl">{item.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-black text-white">{item.name}</div>
                          <div className="text-[10px] text-amber-200">
                            {toggleable ? (isEq ? "已穿戴 · 点摘下" : "点试穿") : "已拥有"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: 选学习等级或 1 分钟定级 */}
      {step === 3 && (
        <div className="relative z-10 my-auto space-y-3 py-3">
          {!quizActive ? (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-black text-white">选择注入游戏的英语等级</h1>
                <p className="mt-1 text-xs text-white/70">
                  {recommendation
                    ? `推荐等级：${recommendation.levelLabel}`
                    : "同一款游戏可随时切换年级与考级词库（首套全免）"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setQuizIdx(0);
                  setAnswers(Array(PLACEMENT_QUESTIONS.length).fill(-1));
                  setQuizActive(true);
                }}
                className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-sky-500/40 to-indigo-500/40 p-3.5 text-left ring-1 ring-sky-300/50 backdrop-blur-md active:scale-98"
              >
                <div>
                  <div className="text-sm font-black text-amber-200">✨ 1 分钟趣味定级测试</div>
                  <div className="text-[11px] text-white/80">不知道选哪个？答 6 题自动匹配</div>
                </div>
                <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-[#2a1506]">
                  测一测
                </span>
              </button>

              <div className="space-y-2">
                {courses.map((c) => {
                  const meta = adventureMetaFor(c.code);
                  const active = selectedCode === c.code;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setRecommendation(null);
                        setSelectedCode(c.code);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl p-3 text-left transition ${
                        active
                          ? "bg-amber-400/20 ring-2 ring-amber-300"
                          : "bg-white/8 ring-1 ring-white/12"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-black text-white">{meta.badge}</div>
                        <div className="text-[11px] text-white/65">{meta.recommendedFor}</div>
                      </div>
                      {active && <CheckIcon className="h-5 w-5 text-amber-300" />}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-3 rounded-3xl border border-white/15 bg-[#1c1646]/90 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span>定级谜题 · {PLACEMENT_QUESTIONS[quizIdx].hint}</span>
                <span>{quizIdx + 1}/{PLACEMENT_QUESTIONS.length}</span>
              </div>
              <h2 className="text-base font-black text-white">
                {PLACEMENT_QUESTIONS[quizIdx].prompt}
              </h2>
              <div className="space-y-2">
                {PLACEMENT_QUESTIONS[quizIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => answerQuestion(idx)}
                    className="w-full rounded-2xl bg-white/10 px-4 py-3 text-left text-sm font-bold text-white ring-1 ring-white/15 hover:bg-amber-400/25"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setQuizActive(false)}
                className="w-full text-center text-xs font-bold text-white/55"
              >
                返回直接选等级
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-500/25 px-3 py-2 text-center text-xs font-bold text-rose-200">
              {error}
            </div>
          )}
        </div>
      )}

      {/* 底部按钮 */}
      <div className="relative z-10 flex gap-3 pt-2">
        {step > 1 && !quizActive && !(initialMode === "placement" && step === 3) && (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="rounded-2xl bg-white/10 px-5 py-3.5 text-sm font-bold text-white/85"
          >
            上一步
          </button>
        )}

        {step === 1 && (
          <button
            type="button"
            onClick={() => setStep(2)}
            className="game-btn-gold flex flex-1 items-center justify-center py-3.5 text-base font-black text-white"
          >
            下一步：领新手装扮盲盒 →
          </button>
        )}

        {step === 2 && (
          <button
            type="button"
            disabled={!boxOpened}
            onClick={() => setStep(3)}
            className="game-btn-gold flex flex-1 items-center justify-center py-3.5 text-base font-black text-white disabled:opacity-45"
          >
            {boxOpened ? "穿戴完毕，选等级出发 →" : "请先点击拆开免费礼盒"}
          </button>
        )}

        {step === 3 && !quizActive && (
          <button
            type="button"
            disabled={submitting}
            onClick={completeOnboarding}
            className="game-btn-gold flex flex-1 items-center justify-center gap-2 py-3.5 text-base font-black text-white disabled:opacity-60"
          >
            <SwordIcon className="h-5 w-5" />
            <span>{submitting ? "正在开启游戏世界…" : `进入「${matchedMeta.badge}」冒险！`}</span>
          </button>
        )}
      </div>
    </div>
  );
}
