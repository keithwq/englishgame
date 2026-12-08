"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_EQUIPPED_COSMETICS,
  PET_CATALOG,
  STARTER_SPECIES_KEYS,
  type PetSpeciesKey,
} from "@/game/content/cosmetics";
import { AGE_TIER_META, resolveAgeTier } from "@/game/campaign";
import {
  PLACEMENT_QUESTIONS,
  adventureMetaFor,
  placementStageTitle,
  recommendCourseCode,
  type CourseCodeKey,
} from "@/game/placement";
import { speakDialogue } from "@/lib/characterAudio";
import { getGameSettings, saveGameSettings, type VoiceLanguage } from "@/lib/gameSettings";
import { playSfx } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/tts";
import { withBasePath } from "@/lib/basePath";
import {
  DEFAULT_ENGLISH_NAME_BY_SPECIES,
  ENGLISH_PET_NAME_ERROR,
  PET_ENGLISH_NAME_PRESETS,
  defaultEnglishPetName,
  isValidEnglishPetName,
  normalizeEnglishPetName,
} from "@/lib/petName";
import PetAvatar from "@/components/game/PetAvatar";
import { SwordIcon } from "@/components/game/GameIcons";

const PROLOGUE_SLIDES = [
  {
    era: "序幕 I · 星语编年史",
    title: "四大分龄英语冒险世界",
    enTitle: "Four Worlds Across Every Stage",
    text: "从启蒙童话、初中校园循环，到高中悬疑法庭与雅思跨国峰会，每段年龄都有专属独立剧本。",
    enText: "From fairytale woods and campus time loops to courtroom mysteries and global summits—every learner gets a dedicated story.",
    accent: "from-[#FFF3DA] to-[#FDE7BE]",
    art: "/game-art/bg-camp-night.png",
    emblem: "🦊",
  },
  {
    era: "序幕 II · 真实语境交锋",
    title: "识词、拼词与逻辑反驳对决",
    enTitle: "Vocab, Spelling & Logical Rebuttals",
    text: "在故事场景中唤醒词灵，用高频弹幕与高阶逻辑反驳战击破难点词，越战越稳。",
    enText: "Master words through story scenes, fast-paced barrage duels, and high-level logical rebuttal battles.",
    accent: "from-[#FFE8E2] to-[#FFF1D6]",
    art: "/game-art/v9/spirit-tribunal.svg",
    emblem: "⚡",
  },
  {
    era: "序幕 III · 契约时刻",
    title: "唤醒你的第一只语灵",
    enTitle: "Awaken Your First Lexipet",
    text: "选一只契合的语灵伙伴并挑对教材课程，立刻开启专属于你的英文冒险主线！",
    enText: "Choose a Lexipet partner and your target course to begin your tailored English campaign!",
    accent: "from-[#EAF4FF] to-[#FFF2D6]",
    art: "/game-art/v9/pet-fox.png",
    emblem: "🦊",
  },
] as const;

type CourseOption = {
  id: string;
  code: string;
  title: string;
  description: string;
};

const PASSIVE_LABEL: Record<string, string> = {
  fox: "每战 +1 次洞察",
  dragon: "开局 1 层护盾",
  cat: "敌方蓄力减速",
};

const CHRONICLE_TRACK_META: Record<CourseCodeKey, { title: string; band: string; hint: string }> = {
  toddler: { title: "🧸 童话启蒙", band: "3-6岁", hint: "温和童话 · 萤火糖果桥" },
  primary: { title: "🌙 绘本奇遇", band: "小学启蒙", hint: "启蒙童话 · 迷雾草甸" },
  transition: { title: "🌉 衔接校园", band: "小升初", hint: "校园循环 · 午夜钟楼" },
  middle: { title: "🗝️ 校园循环", band: "初中中考", hint: "宵禁潜行 · 毒舌监考官" },
  high: { title: "🔮 悬案推理", band: "高中高考", hint: "现场取证 · 控辩反驳战" },
  ket: { title: "⚔️ 学园怪谈", band: "剑桥 KET", hint: "早八钟楼 · 谜语回廊" },
  pet: { title: "🛡️ 校园闯关", band: "剑桥 PET", hint: "B1 进阶 · 毒舌监考官" },
  fce: { title: "👑 控辩推理", band: "剑桥 FCE", hint: "B2 推理 · 法庭反驳战" },
  oxford: { title: "📚 绘本漫游", band: "牛津树", hint: "童话故事 · 萤火糖果桥" },
  nce: { title: "📖 经典校园", band: "新概念", hint: "实用句型 · 校园时间线" },
  ielts: { title: "✈️ 环球实战", band: "雅思核心", hint: "机场答辩 · 跨国谈判桌" },
};

type CourseTabKey = "school" | "exam" | "textbook";

const COURSE_TABS: { key: CourseTabKey; label: string; codes: CourseCodeKey[] }[] = [
  { key: "school", label: "校内分龄", codes: ["toddler", "primary", "transition", "middle", "high"] },
  { key: "exam", label: "国际考级", codes: ["ket", "pet", "fce", "ielts"] },
  { key: "textbook", label: "经典教材", codes: ["oxford", "nce"] },
];

function courseTabForCode(code: string): CourseTabKey {
  const found = COURSE_TABS.find((t) => t.codes.includes(code as CourseCodeKey));
  return found?.key ?? "exam";
}

export default function OnboardingFlow({
  courses,
  initialSpecies = "fox",
  initialPetName,
  initialPlayerName = "星语旅人",
  initialMode = "full",
}: {
  courses: CourseOption[];
  initialSpecies?: string;
  initialPetName?: string;
  initialPlayerName?: string;
  initialMode?: "full" | "placement";
}) {
  const starterPets = PET_CATALOG.filter((p) => STARTER_SPECIES_KEYS.includes(p.key));
  const defaultSpecies: PetSpeciesKey = STARTER_SPECIES_KEYS.includes(initialSpecies as PetSpeciesKey)
    ? (initialSpecies as PetSpeciesKey)
    : "fox";

  const [step, setStep] = useState<"prologue" | "setup">(
    initialMode === "full" ? "prologue" : "setup",
  );
  const [slideIdx, setSlideIdx] = useState(0);
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>(() => getGameSettings().voiceLang);
  const [species, setSpecies] = useState<PetSpeciesKey>(defaultSpecies);
  const [petName, setPetName] = useState(() =>
    initialPetName && isValidEnglishPetName(initialPetName)
      ? normalizeEnglishPetName(initialPetName)
      : defaultEnglishPetName(defaultSpecies),
  );
  const [playerName, setPlayerName] = useState(initialPlayerName || "星语旅人");

  useEffect(() => {
    if (step !== "prologue") return;
    const slide = PROLOGUE_SLIDES[slideIdx];
    if (!slide) return;
    const timer = window.setTimeout(() => {
      speakDialogue("narrator", { zh: slide.text, en: slide.enText }, { langOverride: voiceLang });
    }, 90);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [step, slideIdx, voiceLang]);

  function changePrologueVoiceLang(nextLang: VoiceLanguage) {
    playSfx("pop");
    saveGameSettings({ voiceLang: nextLang, voiceEnabled: true });
    setVoiceLang(nextLang);
  }

  function enterSetupStep() {
    stopSpeaking();
    playSfx("pop");
    setStep("setup");
  }

  function advancePrologue() {
    playSfx("pop");
    if (slideIdx + 1 < PROLOGUE_SLIDES.length) {
      setSlideIdx((prev) => prev + 1);
    } else {
      enterSetupStep();
    }
  }

  const defaultSelectedCode =
    courses.find((c) => c.code === "ket")?.code ?? courses[0]?.code ?? "ket";
  const [quizActive, setQuizActive] = useState(initialMode === "placement");
  const [quizIdx, setQuizIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(PLACEMENT_QUESTIONS.length).fill(-1));
  const [selectedCode, setSelectedCode] = useState<string>(defaultSelectedCode);
  const [courseTab, setCourseTab] = useState<CourseTabKey>(() => courseTabForCode(defaultSelectedCode));
  const [recommendation, setRecommendation] = useState<ReturnType<typeof recommendCourseCode> | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const activePet = starterPets.find((p) => p.key === species) ?? starterPets[0];
  const matchedCourse = courses.find((c) => c.code === selectedCode) ?? courses[0];
  const matchedCode = (matchedCourse?.code ?? selectedCode) as CourseCodeKey;
  const matchedMeta = adventureMetaFor(matchedCode);
  const matchedTrack = CHRONICLE_TRACK_META[matchedCode];
  const matchedTier = resolveAgeTier(matchedCode, "auto");
  const matchedTierProfile = AGE_TIER_META[matchedTier];
  const activeTabDef = COURSE_TABS.find((t) => t.key === courseTab) ?? COURSE_TABS[0];
  const visibleCourses = courses.filter((c) => activeTabDef.codes.includes(c.code as CourseCodeKey));
  const displayCourses = visibleCourses.length > 0 ? visibleCourses : courses;

  async function quickStartToddler() {
    if (submitting) return;
    const toddlerCourse =
      courses.find((c) => c.code === "toddler") ??
      courses.find((c) => c.code === "primary") ??
      courses[0];
    if (!toddlerCourse) return;
    setSubmitting(true);
    setError("");
    playSfx("gameStart");
    stopSpeaking();
    const resetTimer = window.setTimeout(() => {
      setSubmitting(false);
    }, 8000);
    try {
      const res = await fetch(withBasePath("/api/onboarding"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          species: "fox",
          petName: "Lumi",
          playerName: playerName.trim() || "星语旅人",
          courseCode: toddlerCourse.code,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        window.clearTimeout(resetTimer);
        setError(json.error || "开启启蒙模式失败");
        setSubmitting(false);
        return;
      }
      window.location.assign(withBasePath("/play?enter=new_chapter"));
    } catch {
      window.clearTimeout(resetTimer);
      setError("网络错误，请重试");
      setSubmitting(false);
    }
  }

  if (step === "prologue") {
    const slide = PROLOGUE_SLIDES[slideIdx];
    const isLast = slideIdx + 1 >= PROLOGUE_SLIDES.length;
    return (
      <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#070618] px-5 py-6 pt-safe pb-safe text-white select-none">
        <img
          src={withBasePath("/game-art/bg-camp-night.png")}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070618]/90 via-[#100c28]/65 to-[#070618]/96" />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="shrink-0 whitespace-nowrap rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/92 px-3 py-1 text-[11px] font-extrabold text-[#B86814] shadow-xs tabular-nums">
            前情提要 {slideIdx + 1}/{PROLOGUE_SLIDES.length}
          </span>
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => {
                const order: VoiceLanguage[] = ["zh", "en", "bilingual"];
                const next = order[(order.indexOf(voiceLang) + 1) % order.length];
                changePrologueVoiceLang(next);
              }}
              aria-label="切换旁白配音语言（中文 / 英文 / 中英双语）"
              title="切换旁白配音语言（中文 / 英文 / 中英双语）"
              className="h-8 shrink-0 whitespace-nowrap rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/92 px-2.5 text-[11px] font-black text-[#5B493F] shadow-xs active:scale-95"
            >
              {voiceLang === "en" ? "英文配音" : voiceLang === "bilingual" ? "双语配音" : "中文配音"}
            </button>
            <button
              type="button"
              onClick={() =>
                speakDialogue(
                  "narrator",
                  { zh: slide.text, en: slide.enText },
                  { langOverride: voiceLang },
                )
              }
              className="h-8 shrink-0 whitespace-nowrap rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/92 px-3 text-[11px] font-extrabold text-[#1E5B94] shadow-xs active:scale-95"
            >
              🔊 朗读
            </button>
            <button
              type="button"
              onClick={enterSetupStep}
              className="h-8 shrink-0 whitespace-nowrap rounded-full bg-white/15 px-3 text-[11px] font-bold text-white/85 backdrop-blur-xs hover:bg-white/25"
            >
              跳过
            </button>
          </div>
        </div>

        <div
          onClick={advancePrologue}
          className="relative z-10 my-auto flex cursor-pointer flex-col items-center text-center"
        >
          <div
            className={`relative mb-5 flex h-44 w-44 items-center justify-center rounded-full border-2 border-[#F0DFC4] bg-gradient-to-br ${slide.accent} p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)]`}
          >
            {slide.art === "/game-art/bg-camp-night.png" ? (
              <div className="relative flex flex-col items-center">
                <div className="h-24 w-24 animate-float">
                  <PetAvatar species="fox" cosmetics={DEFAULT_EQUIPPED_COSMETICS} />
                </div>
                <span className="mt-1 text-xs font-black tracking-wider text-[#B86814]">
                  星语编年史
                </span>
              </div>
            ) : (
              <img
                src={withBasePath(slide.art)}
                alt={slide.title}
                className="relative h-32 w-32 animate-float object-contain drop-shadow-[0_10px_18px_rgba(44,34,30,0.22)]"
              />
            )}
          </div>

          <div className="text-xs font-extrabold tracking-widest text-amber-200/90">
            {slide.era}
          </div>
          <h1 className="font-game-display mt-2 text-2xl leading-snug font-black tracking-wide text-[#FFF3D6] drop-shadow-sm">
            {voiceLang === "en" ? slide.enTitle : slide.title}
          </h1>

          <div className="kid-card mt-4 w-full max-w-sm rounded-[28px] p-5">
            {voiceLang === "en" ? (
              <>
                <p className="text-[15px] font-bold leading-relaxed text-[#2C221E]">
                  {slide.enText}
                </p>
                <p className="mt-2 text-xs font-medium text-[#7A685E]">
                  {slide.text}
                </p>
              </>
            ) : voiceLang === "bilingual" ? (
              <>
                <p className="text-[15px] font-bold leading-relaxed text-[#2C221E]">
                  {slide.enText}
                </p>
                <p className="mt-2 text-xs font-bold leading-relaxed text-[#6E5D54]">
                  {slide.text}
                </p>
              </>
            ) : (
              <p className="text-[15px] font-bold leading-relaxed text-[#2C221E]">
                {slide.text}
              </p>
            )}
            <div className="mt-4 flex items-center justify-center gap-2">
              {PROLOGUE_SLIDES.map((s, idx) => (
                <span
                  key={s.era}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIdx ? "w-6 bg-[#F59E0B]" : "w-1.5 bg-[#E5D8C5]"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-sm space-y-2">
          <button
            type="button"
            onClick={advancePrologue}
            className="kid-btn-primary w-full py-3.5 text-base font-black tracking-wide"
          >
            {isLast ? "✦ 唤醒语灵 · 立档启程 →" : "继续 ▸"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={quickStartToddler}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#F0DFC4]/70 bg-[#FFFBF2]/92 px-3 py-2.5 text-xs font-black text-[#1E7A48] shadow-sm transition hover:bg-[#FFFBF2] active:scale-[0.99] disabled:opacity-60"
          >
            <span>🧸</span>
            <span>
              {submitting
                ? "正在开启 3–6 岁童话启蒙…"
                : "我是 3–6 岁启蒙宝宝 · 跳过介绍直接用 Lumi 开玩"}
            </span>
          </button>
          {error && (
            <div className="rounded-xl bg-[#FEECE9] px-3 py-1.5 text-center text-xs font-extrabold text-[#C23B2B]">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  function answerQuestion(optIdx: number) {
    playSfx("pop");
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
        setCourseTab(courseTabForCode(rec.courseCode));
      }
      setQuizActive(false);
    }
  }

  async function completeOnboarding() {
    if (!matchedCourse || submitting) return;
    if (initialMode !== "placement" && !isValidEnglishPetName(petName)) {
      setError(ENGLISH_PET_NAME_ERROR);
      return;
    }
    setSubmitting(true);
    setError("");
    playSfx("gameStart");
    stopSpeaking();
    const resetTimer = window.setTimeout(() => {
      setSubmitting(false);
    }, 8000);
    try {
      const normalizedPetName =
        initialMode === "placement" ? undefined : normalizeEnglishPetName(petName);
      const res = await fetch(withBasePath("/api/onboarding"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          species: initialMode === "placement" ? undefined : species,
          petName: normalizedPetName,
          playerName: initialMode === "placement" ? undefined : playerName.trim() || "星语旅人",
          courseCode: matchedCourse.code,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        window.clearTimeout(resetTimer);
        setError(json.error || "保存失败");
        setSubmitting(false);
        return;
      }
      const targetUrl = withBasePath(
        initialMode === "placement" ? "/play?enter=play" : "/play?enter=new_chapter",
      );
      window.location.assign(targetUrl);
    } catch {
      window.clearTimeout(resetTimer);
      setError("网络错误，请重试");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#0a081c] px-4 py-4 pt-safe pb-safe text-white">
      <img
        src={withBasePath("/game-art/bg-camp-night.png")}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-55"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070618]/88 via-[#120e2b]/72 to-[#070618]/96" />

      <div className="relative z-10 text-center">
        {initialMode === "full" && (
          <button
            type="button"
            onClick={() => {
              playSfx("pop");
              setSlideIdx(0);
              setStep("prologue");
            }}
            className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold text-amber-100 hover:bg-white/25"
          >
            ← 重看前情提要
          </button>
        )}
        <h1 className="font-game-display mt-1.5 text-2xl font-black tracking-wide text-[#FFF3D6]">
          {quizActive
            ? "挑个最合拍的难度"
            : initialMode === "placement"
              ? "重选冒险难度"
              : "选择你的语灵伙伴"}
        </h1>
        <p className="mt-0.5 text-xs font-bold text-amber-100/80">
          {quizActive
            ? "几个轻松小问题，帮你的语灵挑对节奏"
            : initialMode === "placement"
              ? "切换新的冒险节奏，回到星光庭院"
              : "起一个喜欢的英文名，一起踏上星光之旅"}
        </p>
      </div>

      <div className="relative z-10 my-auto space-y-2.5 py-2.5">
        {quizActive ? (
          <div className="kid-card space-y-3 rounded-[28px] p-5">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#B86814]">
              <span>
                {placementStageTitle(PLACEMENT_QUESTIONS[quizIdx].tier)} ·{" "}
                {PLACEMENT_QUESTIONS[quizIdx].hint}
              </span>
              <span>{quizIdx + 1}/{PLACEMENT_QUESTIONS.length}</span>
            </div>
            <h2 className="text-base font-black text-[#2C221E]">
              {PLACEMENT_QUESTIONS[quizIdx].prompt}
            </h2>
            <div className="space-y-2.5">
              {PLACEMENT_QUESTIONS[quizIdx].options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => answerQuestion(idx)}
                  className="kid-option-btn w-full px-4 py-3 text-left text-sm font-extrabold"
                >
                  {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setQuizActive(false)}
              className="w-full text-center text-xs font-bold text-[#8B766A] hover:text-[#2C221E]"
            >
              返回直接选篇章
            </button>
          </div>
        ) : (
          <div className="kid-card mx-auto w-full max-w-md space-y-3 rounded-[28px] p-4">
            {initialMode !== "placement" && (
              <>
                {/* 顶部只留立绘 + 性格简介，不再把特性与下卡重复显示 */}
                <div className="flex items-center gap-3.5 border-b border-[#EFE3D0] pb-3 text-left">
                  <div className="h-20 w-20 shrink-0 actor-bob-slow rounded-2xl border border-[#F0DFC4] bg-[#FFF5DF] p-1">
                    <PetAvatar species={species} cosmetics={DEFAULT_EQUIPPED_COSMETICS} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-game-display text-lg font-black text-[#2C221E]">
                      {activePet.name}
                    </div>
                    <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#7A685E]">
                      {activePet.desc}
                    </p>
                  </div>
                </div>

                {/* 3 只初始语灵统一走 <PetAvatar />，彻底消除图片与系统 Emoji 混搭 */}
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
                          const defaultNames = Object.values(DEFAULT_ENGLISH_NAME_BY_SPECIES);
                          if (defaultNames.includes(petName) || !isValidEnglishPetName(petName)) {
                            setPetName(defaultEnglishPetName(p.key));
                          }
                        }}
                        className={`flex flex-col items-center rounded-2xl border-2 p-2 text-center transition active:scale-95 ${
                          selected
                            ? "border-[#F3B352] bg-[#FFF2D6]"
                            : "border-[#EADAC0] bg-white hover:bg-[#FAF3E8]"
                        }`}
                      >
                        <div className="h-11 w-11">
                          <PetAvatar species={p.key} cosmetics={DEFAULT_EQUIPPED_COSMETICS} />
                        </div>
                        <span className="mt-1 text-xs font-black text-[#2C221E]">{p.name}</span>
                        <span className="text-[10px] font-extrabold text-[#1E7A48]">
                          {PASSIVE_LABEL[p.key] ?? p.trait}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-extrabold text-[#7A685E]">
                      旅人名号
                    </span>
                    <input
                      type="text"
                      maxLength={16}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="星语旅人"
                      className="w-full rounded-xl border-2 border-[#E2D2B8] bg-white px-3 py-2 text-xs font-bold text-[#2C221E] outline-none focus:border-[#F3B352]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-extrabold text-[#7A685E]">
                      语灵英文名
                    </span>
                    <input
                      type="text"
                      maxLength={16}
                      value={petName}
                      onChange={(e) => {
                        setError("");
                        setPetName(e.target.value);
                      }}
                      placeholder={`如 ${defaultEnglishPetName(species)} / Milo`}
                      className="w-full rounded-xl border-2 border-[#E2D2B8] bg-white px-3 py-2 text-xs font-extrabold text-[#2C221E] outline-none focus:border-[#F3B352]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#8B766A]">点选快取：</span>
                  {PET_ENGLISH_NAME_PRESETS.slice(0, 6).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        playSfx("pop");
                        setError("");
                        setPetName(preset);
                      }}
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold transition ${
                        normalizeEnglishPetName(petName) === preset
                          ? "bg-[#FFB84D] text-white"
                          : "bg-[#F3E9D8] text-[#5B493F] hover:bg-[#EADBC3]"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* 编年史难度与剧本档位选择 */}
            <div className="space-y-2.5 border-t border-[#EFE3D0] pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#2C221E]">
                  {recommendation ? `推荐剧本：${recommendation.levelLabel}` : "选择冒险难度与课程"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSfx("pop");
                  setQuizIdx(0);
                  setAnswers(Array(PLACEMENT_QUESTIONS.length).fill(-1));
                  setQuizActive(true);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#BFE0FA] bg-[#EAF4FF] px-3 py-2 text-left transition hover:bg-[#DCEEFF] active:scale-[0.99]"
              >
                <span className="text-xs font-extrabold text-[#1E5B94]">
                  {recommendation
                    ? `✨ 已为你推荐「${recommendation.levelLabel}」`
                    : "✨ 不确定选哪门？30 秒趣味测一测 · 帮我选难度"}
                </span>
                <span className="shrink-0 rounded-xl bg-white px-2 py-0.5 text-[11px] font-black text-[#1E5B94]">
                  {recommendation ? "重新测试" : "去测一下 →"}
                </span>
              </button>

              <div className="flex gap-1.5 rounded-xl bg-[#F3E9D8] p-1">
                {COURSE_TABS.map((tab) => {
                  const isTabActive = courseTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        playSfx("pop");
                        setCourseTab(tab.key);
                      }}
                      className={`flex-1 rounded-lg py-1.5 text-[11px] font-black transition ${
                        isTabActive
                          ? "bg-white text-[#2C221E] shadow-xs"
                          : "text-[#7A685E] hover:text-[#2C221E]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {displayCourses.map((c, idx) => {
                  const meta = adventureMetaFor(c.code);
                  const track = CHRONICLE_TRACK_META[c.code as CourseCodeKey];
                  const active = selectedCode === c.code;
                  const tier = resolveAgeTier(c.code, "auto");
                  const tierLabel = AGE_TIER_META[tier].name;
                  const spanLastOdd =
                    displayCourses.length % 2 === 1 && idx === displayCourses.length - 1
                      ? "col-span-2"
                      : "";
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        playSfx("pop");
                        setRecommendation(null);
                        setSelectedCode(c.code);
                      }}
                      className={`rounded-2xl border-2 px-2.5 py-2 text-left text-xs transition ${spanLastOdd} ${
                        active
                          ? "border-[#F3B352] bg-[#FFF2D6] font-black text-[#2C221E]"
                          : "border-[#EADAC0] bg-white font-bold text-[#5B493F] hover:bg-[#FAF3E8]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate">{track?.title ?? meta.badge}</span>
                        <span className="shrink-0 text-[10px] font-extrabold text-[#B86814]">
                          {track?.band ?? meta.badge}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px]">
                        <span className="truncate font-medium text-[#8B766A]">
                          {track?.hint ?? meta.recommendedFor}
                        </span>
                        <span className="shrink-0 rounded bg-[#F5ECD9] px-1 py-0.5 text-[9px] font-extrabold text-[#7A5B32]">
                          {tierLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-[#FAF3E8] px-3 py-1.5 text-[11px] font-bold text-[#6E5D54]">
                将开启：<span className="font-black text-[#B86814]">{matchedTierProfile.name}</span> ·{" "}
                {matchedTierProfile.chapterTitle}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mx-auto max-w-md rounded-xl bg-[#FEECE9] px-3 py-2 text-center text-xs font-extrabold text-[#C23B2B]">
            {error}
          </div>
        )}
      </div>

      {!quizActive && (
        <div className="relative z-10 mx-auto w-full max-w-md pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={completeOnboarding}
            className="kid-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-sm font-black disabled:opacity-60"
          >
            <SwordIcon className="h-5 w-5" />
            <span>
              {submitting
                ? "正在翻开第一章…"
                : initialMode === "placement"
                  ? `应用「${matchedTrack?.title ?? matchedMeta.badge}」返回庭院 →`
                  : `以「${matchedTrack?.title ?? matchedMeta.badge}」开启第一章 →`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
