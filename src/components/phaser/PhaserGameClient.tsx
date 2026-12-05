"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type * as Phaser from "phaser";
import {
  BLIND_BOX_POOLS,
  COSMETICS,
  type BlindBoxPoolKey,
  type CosmeticDef,
  type CosmeticSlot,
  type EquippedCosmetics,
} from "@/game/content/cosmetics";
import {
  getBeeStoryBeats,
  getChapter1Cutscene,
  getQuestObjective,
  type BeeStoryBeat,
  type CutsceneId,
  type NagWave,
  type StoryDialogueLine,
  type StoryStage,
} from "@/game/phaserData";
import { GameBridge, type ActiveSceneKey } from "@/game/phaser/eventBus";
import { withBasePath } from "@/lib/basePath";
import { createPhaserGame } from "@/game/phaser/createGame";
import {
  pickCharacterLine,
  speakCharacterLine,
  speakEnglishThenReaction,
} from "@/lib/characterAudio";
import { getGameSettings, saveGameSettings, type GameSettings } from "@/lib/gameSettings";
import { isSfxMuted, playSfx, type SfxName } from "@/lib/sfx";
import { prefetchVoice, speak, speakStoryQueue, stopSpeaking } from "@/lib/tts";
import type { SwitchableCourse } from "@/components/camp/CourseSwitcherModal";
import { CoinIcon, SparkleIcon, StarIcon } from "@/components/game/GameIcons";
import TitleScreenOverlay, { SystemSettingsModal } from "./TitleScreenOverlay";

const DRAWER_SLOTS: { key: CosmeticSlot; label: string }[] = [
  { key: "head", label: "头饰" },
  { key: "aura", label: "粒子光环" },
  { key: "hand", label: "星杖特效" },
];

function shortLevelLabel(code: string): string {
  if (code === "primary") return "小学";
  if (code === "ket") return "KET";
  if (code === "middle") return "中考";
  if (code === "high") return "高考";
  return code.toUpperCase().slice(0, 4);
}

export default function PhaserGameClient({
  courseId,
  courseCode,
  switchableCourses,
  petName,
  petLevel,
  initialCoins,
  initialPity,
  initialEquipped,
  initialOwnedCosmetics,
  isVip,
  initialStoryStage,
  ageMode = "campus",
  initialPetSpecies = "fox",
  initialUnlockedSpecies = ["fox"],
}: {
  courseId: string;
  courseCode: string;
  switchableCourses: SwitchableCourse[];
  petName: string;
  petLevel: number;
  initialCoins: number;
  initialPity: number;
  initialEquipped: EquippedCosmetics;
  initialOwnedCosmetics: string[];
  isVip: boolean;
  initialStoryStage: StoryStage;
  ageMode?: string;
  initialPetSpecies?: string;
  initialUnlockedSpecies?: string[];
}) {
  const router = useRouter();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<GameBridge | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const stopTtsRef = useRef<(() => void) | null>(null);
  const chapterTimerRef = useRef<number | null>(null);
  const storyStageRef = useRef<StoryStage>(initialStoryStage);
  const pendingCutsceneRef = useRef<CutsceneId | null>(null);

  const [screenMode, setScreenMode] = useState<"title" | "chapter_card" | "playing">("title");
  const [sceneKey, setSceneKey] = useState<ActiveSceneKey>("world");
  const [storyStage, setStoryStage] = useState<StoryStage>(initialStoryStage);
  const [settings, setSettings] = useState<GameSettings>(() => getGameSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [currentCourseId, setCurrentCourseId] = useState(courseId);
  const [currentCourseCode, setCurrentCourseCode] = useState(courseCode);
  const [courses, setCourses] = useState<SwitchableCourse[]>(switchableCourses);
  const [currentAgeMode, setCurrentAgeMode] = useState(ageMode);
  const [petSpecies, setPetSpecies] = useState(initialPetSpecies);
  const [unlockedSpecies, setUnlockedSpecies] = useState<string[]>(initialUnlockedSpecies);

  const [activeCutscene, setActiveCutscene] = useState<{
    id: CutsceneId;
    lines: StoryDialogueLine[];
    index: number;
  } | null>(null);

  const [coins, setCoins] = useState(initialCoins);
  const [pity, setPity] = useState(initialPity);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(initialEquipped);
  const [owned, setOwned] = useState<string[]>(initialOwnedCosmetics);

  const [beeState, setBeeState] = useState<{
    beatIndex: number;
    total: number;
    beat: BeeStoryBeat;
    hint?: { word: string; phonetic: string; meaning: string } | null;
  } | null>(null);

  const [nagState, setNagState] = useState<{
    waveIndex: number;
    total: number;
    wave: NagWave;
    patiencePct: number;
    hearts: number;
    maxHearts: number;
  } | null>(null);

  const [resultModal, setResultModal] = useState<{
    kind: "bee" | "nag";
    cleared: boolean;
    stars: number;
    coinsEarned: number;
    wrongWords: { word: string; meaning: string }[];
  } | null>(null);
  const [ttsMode, setTtsMode] = useState<"bilingual" | "en">("bilingual");
  const [playingStory, setPlayingStory] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);

  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [wardrobeTab, setWardrobeTab] = useState<"equip" | "blindbox">("equip");
  const [slotFilter, setSlotFilter] = useState<CosmeticSlot>("head");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [boxReveal, setBoxReveal] = useState<{
    item: CosmeticDef;
    isDuplicate: boolean;
    refundCoins: number;
    pityTriggered: boolean;
  } | null>(null);

  const ownedSet = useMemo(() => new Set(owned), [owned]);
  const storyBeats = useMemo(
    () => getBeeStoryBeats(currentCourseCode, petName),
    [currentCourseCode, petName],
  );
  const questObjective = useMemo(() => getQuestObjective(storyStage), [storyStage]);

  function openCutscene(id: CutsceneId) {
    const lines = getChapter1Cutscene(id, petName, currentAgeMode);
    if (lines.length === 0) return;
    setActiveCutscene({ id, lines, index: 0 });
    bridgeRef.current?.toPhaser.emit("cutscene-active", { active: true });
    const first = lines[0];
    if (first.cameraFocus) {
      bridgeRef.current?.toPhaser.emit("focus-camera", { target: first.cameraFocus });
    }
    if (first.sfx) {
      playSfx(first.sfx as SfxName);
    }
    speakCharacterLine(first.speaker, first.text);
  }

  function advanceCutscene() {
    if (!activeCutscene) return;
    const nextIndex = activeCutscene.index + 1;
    if (nextIndex < activeCutscene.lines.length) {
      const nextLine = activeCutscene.lines[nextIndex];
      setActiveCutscene({ ...activeCutscene, index: nextIndex });
      if (nextLine.cameraFocus) {
        bridgeRef.current?.toPhaser.emit("focus-camera", { target: nextLine.cameraFocus });
      }
      if (nextLine.sfx) {
        playSfx(nextLine.sfx as SfxName);
      }
      speakCharacterLine(nextLine.speaker, nextLine.text);
      return;
    }

    const finishedId = activeCutscene.id;
    stopSpeaking();
    setActiveCutscene(null);
    bridgeRef.current?.toPhaser.emit("cutscene-active", { active: false });

    if (finishedId === "bee_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "bee",
        courseCode: currentCourseCode,
        petName,
      });
    } else if (finishedId === "nag_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "nag",
        courseCode: currentCourseCode,
        petName,
      });
    }
  }

  function skipCutscene() {
    if (!activeCutscene) return;
    const finishedId = activeCutscene.id;
    stopSpeaking();
    setActiveCutscene(null);
    bridgeRef.current?.toPhaser.emit("cutscene-active", { active: false });
    if (finishedId === "bee_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "bee",
        courseCode: currentCourseCode,
        petName,
      });
    } else if (finishedId === "nag_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "nag",
        courseCode: currentCourseCode,
        petName,
      });
    }
  }

  function updateSettings(partial: Partial<GameSettings>) {
    const next = saveGameSettings(partial);
    setSettings(next);
    if (partial.voiceEnabled === false) {
      stopSpeaking();
    }
    if (partial.animLevel) {
      bridgeRef.current?.toPhaser.emit("update-settings", { animLevel: partial.animLevel });
    }
  }

  function toggleQuickAudio() {
    const isOn = settings.sfxEnabled || settings.voiceEnabled;
    updateSettings({ sfxEnabled: !isOn, voiceEnabled: !isOn });
    if (!isOn) playSfx("pop");
  }

  async function updateAgeMode(nextMode: string) {
    setCurrentAgeMode(nextMode);
    try {
      await fetch("/api/profile/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ageMode: nextMode }),
      });
      router.refresh();
    } catch {
      /* ignore */
    }
  }

  function enterPlayFromChapterCard(stageToEnter: StoryStage, cutsceneToOpen: CutsceneId | null) {
    if (chapterTimerRef.current) {
      window.clearTimeout(chapterTimerRef.current);
      chapterTimerRef.current = null;
    }
    setScreenMode("playing");
    bridgeRef.current?.toPhaser.emit("set-story-stage", { stage: stageToEnter });
    bridgeRef.current?.toPhaser.emit("set-title-mode", { active: false });

    if (cutsceneToOpen) {
      window.setTimeout(() => openCutscene(cutsceneToOpen), 240);
    } else {
      const greet = pickCharacterLine("fox", "greet");
      if (greet) speakCharacterLine("fox", greet, { interrupt: false });
    }
  }

  function launchGameTransition(stageToEnter: StoryStage, cutsceneToOpen: CutsceneId | null, voiceText: string) {
    playSfx("gameStart");
    speakCharacterLine("fox", voiceText);
    setScreenMode("chapter_card");
    pendingCutsceneRef.current = cutsceneToOpen;

    if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
    chapterTimerRef.current = window.setTimeout(() => {
      const cut = pendingCutsceneRef.current;
      pendingCutsceneRef.current = null;
      enterPlayFromChapterCard(stageToEnter, cut);
    }, 1350);
  }

  function handleContinueGame() {
    const stageNow = storyStageRef.current;
    const cut: CutsceneId | null =
      stageNow === "act1_intro" ? "intro" : stageNow === "act2_ambush" ? "nag_ambush" : null;
    launchGameTransition(stageNow, cut, "准备好出发了吗？星光冒险继续！");
  }

  function handleStartNewGame() {
    storyStageRef.current = "act1_intro";
    setStoryStage("act1_intro");
    launchGameTransition("act1_intro", "intro", "全新的星光旅程，出发吧！");
  }

  function handleReturnToTitle() {
    if (chapterTimerRef.current) {
      window.clearTimeout(chapterTimerRef.current);
      chapterTimerRef.current = null;
    }
    stopStoryPlayback();
    stopSpeaking();
    setActiveCutscene(null);
    setResultModal(null);
    setBeeState(null);
    setNagState(null);
    setWardrobeOpen(false);
    setSettingsOpen(false);
    setScreenMode("title");
    bridgeRef.current?.toPhaser.emit("cutscene-active", { active: false });
    if (sceneKey !== "world") {
      bridgeRef.current?.toPhaser.emit("return-to-map");
    }
    bridgeRef.current?.toPhaser.emit("set-title-mode", { active: true });
    playSfx("pop");
  }

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  }

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const initialSettings = getGameSettings();
    const bridge = new GameBridge();
    bridgeRef.current = bridge;

    const unsubs = [
      bridge.toReact.on("scene-ready", ({ scene }) => {
        setSceneKey(scene);
        if (scene === "world") {
          setBeeState(null);
          setNagState(null);
          setResultModal(null);

          const stageNow = storyStageRef.current;
          bridge.toPhaser.emit("set-story-stage", { stage: stageNow });

          if (pendingCutsceneRef.current) {
            const nextCut = pendingCutsceneRef.current;
            pendingCutsceneRef.current = null;
            window.setTimeout(() => {
              if (nextCut === "epilogue") {
                bridge.toPhaser.emit("play-celebration");
              }
              openCutscene(nextCut);
            }, 380);
          }
        }
      }),
      bridge.toReact.on("open-wardrobe", () => {
        setWardrobeOpen(true);
      }),
      bridge.toReact.on("trigger-cutscene", ({ id }) => {
        openCutscene(id);
      }),
      bridge.toReact.on("encounter-beat", (payload) => {
        setBeeState(payload);
        prefetchVoice("en", payload.beat.en);
      }),
      bridge.toReact.on("nag-wave", (payload) => {
        setNagState(payload);
        prefetchVoice("en", payload.wave.correctWord);
      }),
      bridge.toReact.on("play-sfx", ({ name }) => {
        playSfx(name);
      }),
      bridge.toReact.on("speak-text", ({ text, lang }) => {
        if (!isSfxMuted()) speak(text, lang ?? "en-US");
      }),
      bridge.toReact.on("character-voice", ({ speaker, mood, text, enPrefix }) => {
        const line = text ?? (mood ? pickCharacterLine(speaker, mood) : "");
        if (enPrefix) {
          speakEnglishThenReaction(enPrefix, speaker, line);
        } else if (line) {
          speakCharacterLine(speaker, line);
        }
      }),
      bridge.toReact.on("battle-result", async (res) => {
        const nodeKey = res.kind === "bee" ? "ft_bee_story" : "cp_boss_teacher";
        let coinsEarned = res.cleared ? (res.kind === "bee" ? 25 : 50) : 0;
        try {
          const r = await fetch("/api/adventure/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nodeKey,
              courseCode: gameRef.current?.registry.get("courseCode") ?? currentCourseCode,
              score: res.score,
              stars: res.stars,
              cleared: res.cleared,
            }),
          });
          const j = await r.json();
          if (j.ok) {
            coinsEarned = j.data.coinsEarned ?? coinsEarned;
            if (typeof j.data.totalCoins === "number") setCoins(j.data.totalCoins);
          }
        } catch {
          /* ignore */
        }

        if (res.cleared) {
          if (res.kind === "bee" && storyStageRef.current === "act1_intro") {
            storyStageRef.current = "act2_ambush";
            setStoryStage("act2_ambush");
            pendingCutsceneRef.current = "nag_ambush";
          } else if (res.kind === "nag" && storyStageRef.current !== "chapter1_done") {
            storyStageRef.current = "chapter1_done";
            setStoryStage("chapter1_done");
            pendingCutsceneRef.current = "epilogue";
          }
        }

        setResultModal({
          kind: res.kind,
          cleared: res.cleared,
          stars: res.stars,
          coinsEarned,
          wrongWords: res.wrongWords,
        });
        if (res.kind === "bee" && res.cleared) {
          startStoryPlayback("bilingual");
        }
        router.refresh();
      }),
    ];

    const game = createPhaserGame({
      parent: el,
      bridge,
      cosmetics: initialEquipped,
      courseCode: currentCourseCode,
      petName,
      storyStage: initialStoryStage,
      startInTitle: true,
      animLevel: initialSettings.animLevel,
    });
    gameRef.current = game;

    return () => {
      if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
      unsubs.forEach((fn) => fn());
      stopTtsRef.current?.();
      stopSpeaking();
      bridge.destroy();
      game.destroy(true);
      gameRef.current = null;
      bridgeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    gameRef.current?.registry.set("courseCode", currentCourseCode);
  }, [currentCourseCode]);

  function startStoryPlayback(mode: "bilingual" | "en") {
    stopTtsRef.current?.();
    setPlayingStory(true);
    stopTtsRef.current = speakStoryQueue(
      storyBeats.map((b) => ({ en: b.en, zh: b.zh })),
      {
        mode,
        onLineChange: (idx) => setActiveLineIdx(idx),
        onEnd: () => {
          setPlayingStory(false);
          setActiveLineIdx(-1);
        },
      },
    );
  }

  function stopStoryPlayback() {
    stopTtsRef.current?.();
    stopTtsRef.current = null;
    setPlayingStory(false);
    setActiveLineIdx(-1);
  }

  async function equipCosmetic(slot: CosmeticSlot, key: string | null) {
    const optimistic = { ...equipped, [slot]: key };
    setEquipped(optimistic);
    bridgeRef.current?.toPhaser.emit("update-cosmetics", { cosmetics: optimistic });
    if (key) {
      playSfx("foxHappy");
      speakCharacterLine("fox", pickCharacterLine("fox", "dress"));
    } else {
      playSfx("pop");
    }

    const res = await fetch("/api/cosmetics/equip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot, cosmeticKey: key }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setEquipped(json.data.equipped);
      router.refresh();
    }
  }

  async function buyCosmetic(item: CosmeticDef) {
    setBusy(true);
    const res = await fetch("/api/cosmetics/buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cosmeticKey: item.key, equipNow: true }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok || !json.ok) {
      showToast(json.error || "金币不足");
      return;
    }
    setOwned((prev) => Array.from(new Set([...prev, item.key])));
    setEquipped(json.data.equipped);
    setCoins(json.data.coins);
    bridgeRef.current?.toPhaser.emit("update-cosmetics", { cosmetics: json.data.equipped });
    playSfx("coin");
    showToast(`✨ 已穿戴「${item.name}」`);
    router.refresh();
  }

  async function rollBox(poolKey: BlindBoxPoolKey) {
    setBusy(true);
    const [res] = await Promise.all([
      fetch("/api/cosmetics/blindbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poolKey }),
      }),
      new Promise((r) => setTimeout(r, 550)),
    ]);
    const json = await res.json();
    setBusy(false);
    if (!res.ok || !json.ok) {
      showToast(json.error || "开启失败");
      return;
    }
    const data = json.data;
    setCoins(data.coins);
    setPity(data.blindBoxPity);
    if (!data.isDuplicate) {
      setOwned((prev) => Array.from(new Set([...prev, data.item.key])));
    }
    playSfx("victory");
    setBoxReveal({
      item: data.item,
      isDuplicate: data.isDuplicate,
      refundCoins: data.refundCoins,
      pityTriggered: data.pityTriggered,
    });
    router.refresh();
  }

  function returnToWorld() {
    stopStoryPlayback();
    setResultModal(null);
    setBeeState(null);
    setNagState(null);
    bridgeRef.current?.toPhaser.emit("return-to-map");
  }

  const slotItems = COSMETICS.filter((c) => c.slot === slotFilter);
  const actSubtitle =
    storyStage === "act1_intro"
      ? "第 1 幕 · 月夜花园的护蜜守卫"
      : storyStage === "act2_ambush"
        ? "第 2 幕 · 石桥前的唠叨伏击"
        : "自由探索 · 星光城堡庭院";

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#14102d] select-none">
      {/* 1. 全出血 60fps Phaser 游戏画布（标题页时自动做电影感慢速画卷巡游） */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* 1.5 光荣《三国志》风标题过渡页（首页默认展示，零重叠、零杂乱） */}
      {screenMode === "title" && (
        <TitleScreenOverlay
          storyStage={storyStage}
          petName={petName}
          petLevel={petLevel}
          petSpecies={petSpecies}
          unlockedSpecies={unlockedSpecies}
          coins={coins}
          isVip={isVip}
          courses={courses}
          activeCourseId={currentCourseId}
          activeCourseCode={currentCourseCode}
          settings={settings}
          ageMode={currentAgeMode}
          onContinue={handleContinueGame}
          onStartNew={handleStartNewGame}
          onCourseChanged={(nextId, nextCode, nextCoins) => {
            setCurrentCourseId(nextId);
            setCurrentCourseCode(nextCode);
            setCourses((prev) =>
              prev.map((c) => (c.id === nextId ? { ...c, unlocked: true } : c)),
            );
            if (typeof nextCoins === "number") setCoins(nextCoins);
            router.refresh();
          }}
          onPetChanged={(species, unlocked, nextCoins) => {
            setPetSpecies(species);
            setUnlockedSpecies(unlocked);
            setCoins(nextCoins);
            router.refresh();
          }}
          onOpenWardrobe={() => setWardrobeOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleAudio={toggleQuickAudio}
        />
      )}

      {/* 1.8 章节片头卡（点击可提前跳过，增强 RPG 仪式感） */}
      {screenMode === "chapter_card" && (
        <div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#08071a]/95 px-6 text-center text-white"
          onClick={() => {
            const cut = pendingCutsceneRef.current;
            pendingCutsceneRef.current = null;
            enterPlayFromChapterCard(storyStageRef.current, cut);
          }}
        >
          <div className="mx-auto flex w-56 items-center gap-3 text-[11px] font-bold tracking-[0.35em] text-amber-300/75">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/60" />
            <span>CHAPTER I</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/60" />
          </div>
          <h2 className="mt-3 bg-gradient-to-b from-amber-100 to-amber-400 bg-clip-text font-serif text-3xl font-black tracking-[0.14em] text-transparent">
            第一章 · 失窃的星语书页
          </h2>
          <p className="mt-2.5 text-xs font-bold tracking-wider text-amber-100/75">{actSubtitle}</p>
          <span className="mt-8 text-[10px] tracking-widest text-white/40">轻触屏幕立即进入</span>
        </div>
      )}

      {/* 2. 实机顶部极简绝对单行 HUD（z-40 保证剧情对白遮罩之上也能随时一键回首页） */}
      {screenMode === "playing" && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex h-12 items-center justify-between gap-2 px-3 pt-2 pt-safe">
          <div className="pointer-events-auto flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-slate-950/72 px-3 text-xs font-black text-white ring-1 ring-amber-300/35 backdrop-blur-md">
            <span className="text-amber-100">🦊 Lv.{petLevel}</span>
            <span className="text-white/25">|</span>
            <span className="flex items-center gap-1 text-amber-300 tabular-nums">
              <CoinIcon className="h-3.5 w-3.5" />
              {coins}
            </span>
            <span className="text-white/25">|</span>
            <span className="rounded-full bg-amber-300/20 px-2 py-0.5 text-[10px] font-black text-amber-200">
              {shortLevelLabel(currentCourseCode)}
            </span>
          </div>

          <div className="pointer-events-auto flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={toggleQuickAudio}
              className="grid h-9 w-9 place-items-center rounded-full bg-slate-950/72 text-sm text-amber-200 ring-1 ring-white/20 backdrop-blur-md active:scale-95"
              title="声音开关"
            >
              {settings.sfxEnabled || settings.voiceEnabled ? "🔊" : "🔇"}
            </button>
            {sceneKey !== "world" && (
              <button
                type="button"
                onClick={returnToWorld}
                className="h-9 rounded-full bg-slate-950/72 px-3 text-xs font-black text-white/90 ring-1 ring-white/25 backdrop-blur-md active:scale-95"
              >
                ← 庭院
              </button>
            )}
            <button
              type="button"
              onClick={handleReturnToTitle}
              className="h-9 rounded-full bg-slate-950/78 px-3 text-xs font-black text-amber-100 ring-1 ring-amber-300/35 backdrop-blur-md active:scale-95"
            >
              🏠 首页
            </button>
          </div>
        </div>
      )}

      {/* 2.5 主线任务指引条（安全间距 top-[58px]，与顶部 48px 绝对零重叠） */}
      {screenMode === "playing" && sceneKey === "world" && !activeCutscene && !wardrobeOpen && (
        <div className="pointer-events-none absolute inset-x-0 top-[58px] z-20 flex justify-center px-3">
          <div className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-full bg-slate-950/68 px-3 py-1.5 text-white ring-1 ring-amber-300/28 backdrop-blur-md shadow-lg">
            <button
              type="button"
              onClick={() => {
                playSfx("pop");
                if (questObjective.target) {
                  bridgeRef.current?.toPhaser.emit("walk-to-target", { target: questObjective.target });
                } else {
                  openCutscene("intro");
                }
              }}
              className="flex min-w-0 items-center gap-2 text-left active:scale-[0.98]"
            >
              <span className="shrink-0 text-[10px] font-black text-amber-300">
                {questObjective.chapterLabel}
              </span>
              <span className="truncate text-xs font-bold text-amber-50">{questObjective.title}</span>
              {questObjective.target && (
                <span className="shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-[#2a1506]">
                  前往 →
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx("pop");
                openCutscene(storyStage === "act2_ambush" ? "nag_ambush" : "intro");
              }}
              className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-sky-200"
              title="重温剧情"
            >
              🎬
            </button>
          </div>
        </div>
      )}

      {/* 2.8 RPG 剧情对白演出条 */}
      {screenMode === "playing" && sceneKey === "world" && activeCutscene && (
        <div
          className="absolute inset-0 z-30 flex items-end justify-center bg-gradient-to-t from-slate-950/75 via-transparent to-transparent p-3 pb-6 pb-safe"
          onClick={advanceCutscene}
        >
          {(() => {
            const line = activeCutscene.lines[activeCutscene.index];
            const accent =
              line.speaker === "fox"
                ? "border-amber-300/60 bg-amber-400 text-[#2a1506]"
                : line.speaker === "bee"
                  ? "border-yellow-300/60 bg-yellow-300 text-amber-950"
                  : line.speaker === "nag"
                    ? "border-rose-400/60 bg-rose-500 text-white"
                    : "border-sky-300/50 bg-sky-400 text-slate-950";
            return (
              <div
                className="animate-pop w-full max-w-md rounded-3xl border border-amber-300/35 bg-[#151133]/92 p-4 text-white shadow-2xl backdrop-blur-md"
                onClick={(e) => {
                  e.stopPropagation();
                  advanceCutscene();
                }}
              >
                <div className="flex items-start gap-3">
                  {line.portrait ? (
                    <img
                      src={withBasePath(line.portrait)}
                      alt={line.name}
                      className="h-14 w-14 shrink-0 rounded-2xl bg-white/10 object-contain p-1 ring-1 ring-amber-300/40"
                    />
                  ) : (
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sky-400/20 text-2xl ring-1 ring-sky-300/40">
                      📖
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black ${accent}`}>
                        {line.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          skipCutscene();
                        }}
                        className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white/70 hover:bg-white/20"
                      >
                        跳过
                      </button>
                    </div>
                    <p className="mt-2 text-sm font-bold leading-relaxed text-amber-50">{line.text}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-amber-300/85">
                      <span>
                        剧情 {activeCutscene.index + 1}/{activeCutscene.lines.length}
                      </span>
                      <span className="animate-pulse font-black">点击继续 ▸</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 3. 大世界底部极简 3 项悬浮坞 */}
      {screenMode === "playing" && sceneKey === "world" && !wardrobeOpen && !activeCutscene && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4 pb-safe">
          <div className="pointer-events-auto flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-black text-white ring-1 ring-white/20 backdrop-blur-md shadow-xl">
            <button
              type="button"
              onClick={() => {
                playSfx("pop");
                setWardrobeOpen(true);
              }}
              className="rounded-full bg-amber-400/20 px-3 py-1 text-amber-200 hover:bg-amber-400/30"
            >
              🎁 换装盲盒
            </button>
            <Link href="/codex" className="rounded-full px-3 py-1 text-white/85 hover:text-white">
              📖 图鉴
            </Link>
            <button
              type="button"
              onClick={() => {
                playSfx("pop");
                setSettingsOpen(true);
              }}
              className="rounded-full px-3 py-1 text-white/85 hover:text-white"
            >
              ⚙ 设置
            </button>
          </div>
        </div>
      )}

      {/* 4. 玩法甲板①：小蜜蜂情景互动底部操作甲板 */}
      {screenMode === "playing" && sceneKey === "bee" && beeState && !resultModal && (
        <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-4 pb-safe">
          <div className="rounded-3xl border border-amber-300/25 bg-[#191438]/88 p-4 text-white shadow-[0_-12px_36px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {Array.from({ length: beeState.total }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-6 rounded-full transition ${
                      idx < beeState.beatIndex
                        ? "bg-emerald-400"
                        : idx === beeState.beatIndex
                          ? "bg-amber-400"
                          : "bg-white/15"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => speak(beeState.beat.en, "en-US")}
                className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-bold text-sky-200 active:scale-95"
              >
                🔊 听台词
              </button>
            </div>

            <div className="mt-2.5 text-center">
              <p className="text-base font-black leading-snug text-white">
                {beeState.beat.en.replace(
                  new RegExp(`\\b${beeState.beat.targetWord}\\b`, "i"),
                  "_____",
                )}
              </p>
              <p className="mt-0.5 text-xs text-amber-200/90">{beeState.beat.zh}</p>
            </div>

            {beeState.hint && (
              <div className="mt-2 rounded-xl bg-amber-400/20 px-3 py-1.5 text-center text-xs font-bold text-amber-100 ring-1 ring-amber-300/40">
                💡 {beeState.hint.word} {beeState.hint.phonetic} · {beeState.hint.meaning}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {beeState.beat.orbs.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => bridgeRef.current?.toPhaser.emit("launch-orb", { word })}
                  className="game-btn-gold py-3 text-sm font-black tracking-wide text-white"
                >
                  ✨ {word}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. 玩法甲板②：反向唠叨弹幕物理战操作甲板 */}
      {screenMode === "playing" && sceneKey === "nag" && nagState && !resultModal && (
        <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-4 pb-safe">
          <div className="rounded-3xl border border-rose-300/30 bg-[#1c1338]/90 p-4 text-white shadow-[0_-12px_36px_rgba(0,0,0,0.5)] backdrop-blur-md">
            <div className="flex items-center justify-between text-xs font-black">
              <div className="flex items-center gap-1">
                {Array.from({ length: nagState.maxHearts }).map((_, i) => (
                  <span key={i} className={i < nagState.hearts ? "" : "opacity-25 grayscale"}>
                    ❤️
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-rose-200">对方耐心 {nagState.patiencePct}%</span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all"
                    style={{ width: `${nagState.patiencePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-2.5 text-center">
              <span className="rounded-full bg-rose-500/25 px-3 py-1 text-xs font-black text-rose-100">
                发射「{nagState.wave.meaningHint}」击碎来袭气泡！
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {nagState.wave.options.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => bridgeRef.current?.toPhaser.emit("fire-counter", { word })}
                  className="rounded-2xl bg-gradient-to-b from-sky-400 to-indigo-600 py-3 text-sm font-black text-white shadow-[0_4px_0_#1e1b4b] transition active:translate-y-0.5 active:scale-95"
                >
                  ⚡ {word}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. 画布内实时换装 & 金币盲盒抽屉（标题页与游戏中均可呼出） */}
      {wardrobeOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setWardrobeOpen(false)}
        >
          <div
            className="animate-pop max-h-[70vh] w-full overflow-y-auto rounded-t-3xl border-t border-amber-300/35 bg-[#1b1540]/95 p-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5 rounded-xl bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setWardrobeTab("equip")}
                  className={`rounded-lg px-3 py-1 text-xs font-black ${
                    wardrobeTab === "equip" ? "bg-amber-400 text-[#2a1506]" : "text-white/75"
                  }`}
                >
                  👕 实时换装
                </button>
                <button
                  type="button"
                  onClick={() => setWardrobeTab("blindbox")}
                  className={`rounded-lg px-3 py-1 text-xs font-black ${
                    wardrobeTab === "blindbox" ? "bg-amber-400 text-[#2a1506]" : "text-white/75"
                  }`}
                >
                  🎁 金币盲盒
                </button>
              </div>
              <button
                type="button"
                onClick={() => setWardrobeOpen(false)}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80"
              >
                收起
              </button>
            </div>

            {toast && (
              <div className="mt-2 rounded-xl bg-amber-400/20 px-3 py-1.5 text-center text-xs font-bold text-amber-200">
                {toast}
              </div>
            )}

            {wardrobeTab === "equip" ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex gap-2">
                  {DRAWER_SLOTS.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setSlotFilter(s.key)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        slotFilter === s.key
                          ? "bg-sky-400/25 text-sky-200 ring-1 ring-sky-300/50"
                          : "bg-white/8 text-white/65"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {slotItems.map((item) => {
                    const isOwned = ownedSet.has(item.key);
                    const isEq = equipped[item.slot] === item.key;
                    return (
                      <div
                        key={item.key}
                        className={`flex items-center justify-between gap-2 rounded-2xl bg-white/8 p-2.5 ring-1 ${
                          isEq ? "ring-amber-300" : "ring-white/10"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-lg">{item.icon}</div>
                          <div className="truncate text-xs font-black">{item.name}</div>
                        </div>
                        {isOwned ? (
                          <button
                            type="button"
                            onClick={() => equipCosmetic(item.slot, isEq ? null : item.key)}
                            className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
                              isEq ? "bg-amber-400 text-[#2a1506]" : "bg-emerald-500/30 text-emerald-200"
                            }`}
                          >
                            {isEq ? "已戴" : "穿戴"}
                          </button>
                        ) : item.price > 0 ? (
                          <button
                            type="button"
                            disabled={busy || coins < item.price}
                            onClick={() => buyCosmetic(item)}
                            className="shrink-0 rounded-xl bg-amber-400/20 px-2.5 py-1.5 text-[11px] font-black text-amber-200 disabled:opacity-45"
                          >
                            🪙 {item.price}
                          </button>
                        ) : (
                          <span className="text-[10px] text-white/50">盲盒限定</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-amber-200">
                  <span>小保底进度：每 5 抽必得未拥有稀有/隐藏款</span>
                  <span>{pity}/5</span>
                </div>
                {(Object.values(BLIND_BOX_POOLS) as (typeof BLIND_BOX_POOLS)[BlindBoxPoolKey][]).map(
                  (pool) => (
                    <div
                      key={pool.key}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white/8 p-3 ring-1 ring-white/12"
                    >
                      <div>
                        <div className="text-sm font-black">
                          {pool.key === "adventure" ? "🎁 " : "🌟 "}
                          {pool.name}
                        </div>
                        <div className="text-[11px] text-white/65">{pool.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || coins < pool.cost}
                        onClick={() => rollBox(pool.key)}
                        className="game-btn-gold shrink-0 px-3.5 py-2 text-xs font-black text-white disabled:opacity-45"
                      >
                        {busy ? "开箱中…" : `🪙 ${pool.cost} 开盒`}
                      </button>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. 盲盒揭晓弹窗 */}
      {boxReveal && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setBoxReveal(null)}
        >
          <div
            className="animate-pop w-full max-w-xs rounded-3xl border border-amber-300/40 bg-[#1e1747] p-5 text-center text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-black text-amber-300">
              {boxReveal.pityTriggered ? "✨ 小保底闪光降临！" : "🎁 盲盒揭晓！"}
            </div>
            <div className="my-3 text-6xl animate-float">{boxReveal.item.icon}</div>
            <div className="text-xl font-black">{boxReveal.item.name}</div>
            <p className="mt-1 text-xs text-white/70">{boxReveal.item.desc}</p>
            {boxReveal.isDuplicate && (
              <div className="mt-2 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200">
                已有该款，自动折返 +{boxReveal.refundCoins} 金币！
              </div>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const target = boxReveal.item;
                  setBoxReveal(null);
                  await equipCosmetic(target.slot, target.key);
                }}
                className="game-btn-gold flex-1 py-2.5 text-xs font-black text-white"
              >
                穿到狐狸身上
              </button>
              <button
                type="button"
                onClick={() => setBoxReveal(null)}
                className="rounded-2xl bg-white/12 px-4 py-2.5 text-xs font-bold text-white/80"
              >
                收下
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. 结算弹窗 */}
      {resultModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="animate-pop max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-amber-300/35 bg-[#1b1540] p-5 text-white shadow-2xl">
            <div className="text-center">
              <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-black text-amber-200">
                <SparkleIcon className="h-3.5 w-3.5" />
                <span>
                  {resultModal.kind === "bee"
                    ? "和好成篇 · 解锁双语有声故事！"
                    : resultModal.cleared
                      ? "成功击退唠叨弹幕！"
                      : "再接再厉！"}
                </span>
              </div>

              {resultModal.cleared && (
                <div className="mt-3 flex justify-center gap-2">
                  {[1, 2, 3].map((n) => (
                    <StarIcon key={n} filled={n <= resultModal.stars} className="h-7 w-7" />
                  ))}
                </div>
              )}

              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-black text-amber-300">
                <CoinIcon className="h-4 w-4" />+{resultModal.coinsEarned} 金币
              </div>
            </div>

            {resultModal.kind === "bee" && resultModal.cleared && (
              <div className="mt-4 space-y-2 rounded-2xl bg-black/30 p-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTtsMode("bilingual");
                        if (playingStory) startStoryPlayback("bilingual");
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                        ttsMode === "bilingual" ? "bg-amber-400 text-[#2a1506]" : "bg-white/10 text-white/70"
                      }`}
                    >
                      中英逐句
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTtsMode("en");
                        if (playingStory) startStoryPlayback("en");
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                        ttsMode === "en" ? "bg-sky-400 text-slate-900" : "bg-white/10 text-white/70"
                      }`}
                    >
                      纯英文
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playingStory ? stopStoryPlayback() : startStoryPlayback(ttsMode)
                    }
                    className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-black text-white"
                  >
                    {playingStory ? "⏸ 暂停" : "🔊 朗读故事"}
                  </button>
                </div>

                {storyBeats.map((b, idx) => (
                  <div
                    key={b.beatIndex}
                    className={`rounded-xl p-2 text-xs transition ${
                      activeLineIdx === idx ? "bg-amber-400/20 ring-1 ring-amber-300" : "bg-white/5"
                    }`}
                  >
                    <div className="font-bold text-white">{b.en}</div>
                    <div className="text-white/65">{b.zh}</div>
                  </div>
                ))}
              </div>
            )}

            {resultModal.wrongWords.length > 0 && (
              <div className="mt-3 rounded-2xl bg-rose-500/15 p-3 ring-1 ring-rose-400/30">
                <div className="text-xs font-black text-rose-200">错词提示（点按听发音）：</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {resultModal.wrongWords.map((w) => (
                    <button
                      key={w.word}
                      type="button"
                      onClick={() => speak(w.word, "en-US")}
                      className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      🔊 {w.word} · {w.meaning}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  stopStoryPlayback();
                  const target = resultModal.kind;
                  setResultModal(null);
                  bridgeRef.current?.toPhaser.emit("start-scene", {
                    scene: target,
                    courseCode: currentCourseCode,
                    petName,
                  });
                }}
                className="rounded-2xl bg-white/12 px-4 py-3 text-xs font-black text-white"
              >
                再玩一次
              </button>
              <button
                type="button"
                onClick={returnToWorld}
                className="game-btn-gold flex-1 py-3 text-sm font-black text-white"
              >
                返回庭院继续剧情
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. 共用系统设置弹窗（音效、角色语音、画面动效、分龄风格） */}
      <SystemSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChangeSettings={updateSettings}
        ageMode={currentAgeMode}
        onChangeAgeMode={updateAgeMode}
        onReturnToTitle={screenMode === "playing" ? handleReturnToTitle : undefined}
      />
    </div>
  );
}
