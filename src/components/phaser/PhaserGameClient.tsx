"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type * as Phaser from "phaser";
import {
  BLIND_BOX_POOLS,
  COSMETICS,
  petSpeciesDef,
  type BlindBoxPoolKey,
  type CosmeticDef,
  type CosmeticSlot,
  type EquippedCosmetics,
} from "@/game/content/cosmetics";
import { shortLevelLabel } from "@/game/placement";
import {
  AGE_TIER_META,
  computeCampaignProgress,
  findCampaignStage,
  getStageStoryLines,
  getVictoryHeadline,
  resolveAgeTier,
  type BeeStoryBeat,
  type CampaignStageDef,
} from "@/game/campaign";
import { DAILY_TRIAL_NODE_KEY } from "@/game/dailyTrial";
import {
  CHAPTER_TWO_NODE_PREFIX,
  isChapterTwoTopicNode,
  type ChapterTwoTopicUnit,
} from "@/game/chapterTwo";
import {
  buildSubmittedSpellWord,
  findKeyboardSpellTile,
  getSpellSlotSizing,
  isTextInputTarget,
  reconcileSpellSelection,
} from "@/game/spellHint";
import {
  getAgeTierUiTheme,
  getChapter1Cutscene,
  getPetPassive,
  isBattleSceneActive,
  resolveStoryStage,
  shouldShowStoryLineZh,
  type CutsceneId,
  type NagWave,
  type StoryDialogueLine,
  type StoryStage,
  type WeakWordSeed,
} from "@/game/phaserData";
import {
  GameBridge,
  type ActiveSceneKey,
  type EncounterBeatPayload,
  type RebuttalRoundPayload,
  type RebuttalVerdictPayload,
} from "@/game/phaser/eventBus";
import { withBasePath } from "@/lib/basePath";
import {
  addEyeCareSnoozeMinutes,
  generateParentMathChallenge,
  getEyeCareSnoozedMinutes,
  shouldShowEyeCareReminder,
  verifyParentMathAnswer,
} from "@/lib/eyeCare";
import { isValidEnglishPetName } from "@/lib/petName";
import { createPhaserGame } from "@/game/phaser/createGame";
import {
  enSpeakerFor,
  pickCharacterLine,
  speakCharacterLine,
  speakDialogue,
  speakEnglishThenReaction,
  speakQuestionPrompt,
} from "@/lib/characterAudio";
import {
  extractCluePosHint,
  getGameSettings,
  saveGameSettings,
  shouldShowBattleClue,
  type GameSettings,
  type VoiceLanguage,
} from "@/lib/gameSettings";
import { isSfxMuted, playSfx, type SfxName } from "@/lib/sfx";
import { prefetchVoice, speak, speakStoryQueue, stopSpeaking } from "@/lib/tts";
import type { SwitchableCourse } from "@/components/game/CourseSwitcherModal";
import { CoinIcon, StarIcon } from "@/components/game/GameIcons";
import SafeArtImage from "@/components/game/SafeArtImage";
import TitleScreenOverlay, { SystemSettingsModal } from "./TitleScreenOverlay";
import WorldOverworldOverlay from "./WorldOverworldOverlay";
import ShardReadAloudModal, { type ShardResolveMethod } from "./ShardReadAloudModal";
import PetNameModal from "./PetNameModal";

const DRAWER_SLOTS: { key: CosmeticSlot; label: string }[] = [
  { key: "head", label: "头饰" },
  { key: "neck", label: "颈饰披风" },
  { key: "hand", label: "星杖特效" },
  { key: "aura", label: "粒子光环" },
];

function speciesEmoji(species: string): string {
  return petSpeciesDef(species).emoji;
}

type CapturedSpiritSummary = {
  key: string;
  name: string;
  emoji: string;
  trait: string;
  desc: string;
  artImage?: string;
};


function cleanNarrationPrefix(text: string): string {
  return text
    .replace(/^失窃书页\s*·\s*第\s*\d+\s*行[：:]\s*/, "")
    .replace(/^Lost Page,\s*Line\s*\d+[：:]\s*/i, "");
}

function todayShardStorageKey(): string {
  return `lexipet_collected_shards_${new Date().toISOString().slice(0, 10)}`;
}

function readCollectedShardWords(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(todayShardStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((w): w is string => typeof w === "string")
      : [];
  } catch {
    return [];
  }
}

function recordCollectedShardWord(word: string): string[] {
  const prev = readCollectedShardWords();
  const clean = word.trim().toLowerCase();
  if (!clean) return prev;
  const next = prev.includes(clean) ? prev : [...prev, clean];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(todayShardStorageKey(), JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  return next;
}

export default function PhaserGameClient({
  courseId,
  courseCode,
  courseTitle = "",
  initialTodayTrialCount = 0,
  initialTodayStudySeconds = 0,
  switchableCourses,
  userName = "星语旅人",
  petName: initialPetName,
  petLevel,
  initialCoins,
  initialStarlight = 0,
  initialPity,
  initialEquipped,
  initialOwnedCosmetics,
  isVip,
  initialStoryStage,
  ageMode = "campus",
  initialPetSpecies = "fox",
  initialUnlockedSpecies = ["fox"],
  startDirectly = false,
  enterMode,
  isGuest = false,
  initialWeakWords = [],
  initialSceneMode = "world",
  initialStageId = "ch1_bee_meadow",
  initialClearedStars = {},
  clearedStarsByCourse,
  initialRevengeMode = false,
  initialStartTrial = false,
}: {
  courseId: string;
  courseCode: string;
  courseTitle?: string;
  initialTodayTrialCount?: number;
  initialTodayStudySeconds?: number;
  switchableCourses: SwitchableCourse[];
  userName?: string;
  petName: string;
  petLevel: number;
  initialCoins: number;
  initialStarlight?: number;
  initialPity: number;
  initialEquipped: EquippedCosmetics;
  initialOwnedCosmetics: string[];
  isVip: boolean;
  initialStoryStage: StoryStage;
  ageMode?: string;
  initialPetSpecies?: string;
  initialUnlockedSpecies?: string[];
  startDirectly?: boolean;
  enterMode?: "title" | "play" | "new_chapter";
  isGuest?: boolean;
  initialWeakWords?: WeakWordSeed[];
  initialSceneMode?: ActiveSceneKey;
  initialStageId?: string;
  initialClearedStars?: Record<string, number>;
  clearedStarsByCourse?: Record<string, Record<string, number>>;
  initialRevengeMode?: boolean;
  initialStartTrial?: boolean;
}) {
  const resolvedEnterMode: "title" | "play" | "new_chapter" =
    enterMode ?? (startDirectly || initialSceneMode !== "world" ? "play" : "title");
  void isGuest;
  const router = useRouter();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<GameBridge | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const stopTtsRef = useRef<(() => void) | null>(null);
  const chapterTimerRef = useRef<number | null>(null);
  const storyStageRef = useRef<StoryStage>(initialStoryStage);
  const pendingCutsceneRef = useRef<CutsceneId | null>(null);
  const weakWordsRef = useRef<WeakWordSeed[]>(initialWeakWords);
  const courseCodeRef = useRef<string>(courseCode);
  const ageTierRef = useRef(resolveAgeTier(courseCode, ageMode));
  const activeStageIdRef = useRef<string>(initialStageId);
  const petSpeciesRef = useRef<string>(initialPetSpecies);
  const lastSpokenBeatKeyRef = useRef<string>("");
  const lastBeatIdentityRef = useRef<string>("");
  const lastSpokenWaveIdRef = useRef<string>("");
  const zoneTimerRef = useRef<number | null>(null);
  const mapUnlockToastShownRef = useRef(false);
  const trialLoadingRef = useRef(false);
  const initialTrialLaunchedRef = useRef(false);
  const launchDailyTrialRef = useRef<(() => Promise<void>) | null>(null);

  const [screenMode, setScreenMode] = useState<"title" | "chapter_card" | "playing">(
    resolvedEnterMode === "new_chapter"
      ? "chapter_card"
      : resolvedEnterMode === "play"
        ? "playing"
        : "title",
  );
  const [sceneKey, setSceneKey] = useState<ActiveSceneKey>(initialSceneMode);
  const [storyStage, setStoryStage] = useState<StoryStage>(initialStoryStage);
  const [clearedStarsMap, setClearedStarsMap] = useState<Record<string, Record<string, number>>>(
    () => clearedStarsByCourse ?? { [courseCode]: initialClearedStars },
  );
  const [activeStageId, setActiveStageId] = useState<string>(initialStageId);
  const [chapterDrawerOpen, setChapterDrawerOpen] = useState(false);
  const [overworldOpen, setOverworldOpen] = useState(false);
  const [zoneBanner, setZoneBanner] = useState("");
  const [weakWords, setWeakWords] = useState<WeakWordSeed[]>(initialWeakWords);
  const [settings, setSettings] = useState<GameSettings>(() => getGameSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);

  const [currentCourseId, setCurrentCourseId] = useState(courseId);
  const [currentCourseCode, setCurrentCourseCode] = useState(courseCode);
  const [todayTrialCount, setTodayTrialCount] = useState(initialTodayTrialCount);
  const [todayStudySeconds, setTodayStudySeconds] = useState(initialTodayStudySeconds);
  const [eyeCareSnoozedMinutes, setEyeCareSnoozedMinutes] = useState<number>(() =>
    getEyeCareSnoozedMinutes(),
  );
  const [eyeCareChallengeOpen, setEyeCareChallengeOpen] = useState(false);
  const [eyeCareChallenge, setEyeCareChallenge] = useState<{
    prompt: string;
    answer: number;
  } | null>(null);
  const [eyeCareAnswerInput, setEyeCareAnswerInput] = useState("");
  const [eyeCareChallengeError, setEyeCareChallengeError] = useState("");
  const clearedStars = useMemo(
    () => clearedStarsMap[currentCourseCode] ?? {},
    [clearedStarsMap, currentCourseCode],
  );
  const [courses, setCourses] = useState<SwitchableCourse[]>(switchableCourses);
  const activeCourseTitle = useMemo(
    () =>
      courses.find((c) => c.code === currentCourseCode)?.title ||
      courseTitle ||
      currentCourseCode.toUpperCase(),
    [courses, currentCourseCode, courseTitle],
  );
  const [currentAgeMode, setCurrentAgeMode] = useState(ageMode);
  const [petName, setPetName] = useState(initialPetName);
  const [currentPetLevel, setCurrentPetLevel] = useState(petLevel);
  const petNameRef = useRef(initialPetName);
  const [petNameModalOpen, setPetNameModalOpen] = useState(false);
  const [petNamePromptDismissed, setPetNamePromptDismissed] = useState(false);
  const [petSpecies, setPetSpecies] = useState(initialPetSpecies);
  const [unlockedSpecies, setUnlockedSpecies] = useState<string[]>(initialUnlockedSpecies);
  const [walkHintVisible, setWalkHintVisible] = useState(true);

  useEffect(() => {
    petNameRef.current = petName;
  }, [petName]);

  const [activeCutscene, setActiveCutscene] = useState<{
    id: CutsceneId;
    lines: StoryDialogueLine[];
    index: number;
  } | null>(null);

  const [coins, setCoins] = useState(initialCoins);
  const [starlight, setStarlight] = useState(initialStarlight);
  const [liveBattleCoins, setLiveBattleCoins] = useState(0);
  const [activeShardPrompt, setActiveShardPrompt] = useState<{
    shardId: string;
    word: string;
    meaning: string;
  } | null>(null);
  const [pity, setPity] = useState(initialPity);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(initialEquipped);
  const [owned, setOwned] = useState<string[]>(initialOwnedCosmetics);

  const [beeState, setBeeState] = useState<EncounterBeatPayload | null>(null);
  const [beeChargePct, setBeeChargePct] = useState(0);
  const [beeRemainingMs, setBeeRemainingMs] = useState(0);
  const [beeInGrace, setBeeInGrace] = useState(true);
  const [beeGracePct, setBeeGracePct] = useState(100);
  const [pickedTileIds, setPickedTileIds] = useState<number[]>([]);
  const [justInscribed, setJustInscribed] = useState<{
    beatIndex: number;
    total: number;
    en: string;
    zh: string;
    targetWord: string;
    meaning: string;
    phonetic: string;
  } | null>(null);
  const [showStoryReview, setShowStoryReview] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [trialStoryLines, setTrialStoryLines] = useState<
    { en: string; zh: string; targetWord: string; phonetic: string; meaning: string }[]
  >([]);
  const [chapter2Units, setChapter2Units] = useState<ChapterTwoTopicUnit[]>([]);
  const [chapter2LaunchingSlug, setChapter2LaunchingSlug] = useState<string | null>(null);

  const [nagState, setNagState] = useState<{
    waveIndex: number;
    total: number;
    wave: NagWave;
    patiencePct: number;
    hearts: number;
    maxHearts: number;
    shield?: number;
  } | null>(null);

  const [rebuttalState, setRebuttalState] = useState<RebuttalRoundPayload | null>(null);
  const [rebuttalTimePct, setRebuttalTimePct] = useState(100);
  const [rebuttalVerdict, setRebuttalVerdict] = useState<RebuttalVerdictPayload | null>(null);
  const [showClaimZh, setShowClaimZh] = useState(false);
  const [peekedClueKey, setPeekedClueKey] = useState<string | null>(null);

  const [resultModal, setResultModal] = useState<{
    kind: "bee" | "nag" | "rebuttal";
    stageId: string;
    cleared: boolean;
    stars: number;
    coinsEarned: number;
    xpEarned: number;
    leveledUp?: boolean;
    newLevel?: number;
    hearts?: number;
    maxHearts?: number;
    mistakes?: number;
    wrongCount?: number;
    timeoutCount?: number;
    hitsCount: number;
    totalBeats: number;
    wrongWords: { word: string; meaning: string; reason?: "wrong" | "timeout" }[];
    newlyCapturedSpirit?: CapturedSpiritSummary | null;
    capturedSpirit?: CapturedSpiritSummary | null;
  } | null>(null);
  const [deployingSpirit, setDeployingSpirit] = useState(false);
  const [ttsMode, setTtsMode] = useState<"bilingual" | "en">("bilingual");
  const [peekedStoryLines, setPeekedStoryLines] = useState<number[]>([]);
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
  const activeAgeTier = useMemo(
    () => resolveAgeTier(currentCourseCode, currentAgeMode),
    [currentCourseCode, currentAgeMode],
  );
  const ageProfile = AGE_TIER_META[activeAgeTier];
  const campaign = useMemo(
    () => computeCampaignProgress(activeAgeTier, clearedStars),
    [activeAgeTier, clearedStars],
  );
  const overworldUnlocked = campaign.clearedCount > 0;
  const activePetPassive = useMemo(() => getPetPassive(petSpecies), [petSpecies]);
  const spellWordLen = beeState?.beat.targetWord.length ?? 0;
  const spellSlotSizing = useMemo(() => getSpellSlotSizing(spellWordLen), [spellWordLen]);
  const compactSpellRow = spellWordLen >= 10;
  const resultStoryLines = useMemo(() => {
    if (!resultModal) return [];
    if (
      resultModal.stageId === DAILY_TRIAL_NODE_KEY ||
      isChapterTwoTopicNode(resultModal.stageId)
    ) {
      return trialStoryLines;
    }
    return getStageStoryLines(resultModal.stageId, currentCourseCode, petName);
  }, [resultModal, trialStoryLines, currentCourseCode, petName]);
  const spellSelection = useMemo(() => {
    if (!beeState || beeState.beat.mode !== "spell") {
      return {
        remainingHoles: [] as number[],
        autoFilledTileIds: [] as number[],
        sanitizedPickedTileIds: [] as number[],
      };
    }
    return reconcileSpellSelection({
      targetWord: beeState.beat.targetWord,
      spellHoles: beeState.beat.spellHoles,
      spellTiles: beeState.beat.spellTiles,
      autoFilledIndices: beeState.autoFilledIndices,
      pickedTileIds,
    });
  }, [beeState, pickedTileIds]);

  const needsEnglishPetName =
    screenMode === "playing" &&
    sceneKey === "world" &&
    !activeCutscene &&
    !petNamePromptDismissed &&
    !isValidEnglishPetName(petName);

  function openCutscene(id: CutsceneId) {
    const lines = getChapter1Cutscene(id, petNameRef.current, ageTierRef.current, petSpeciesRef.current);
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
    if (lines[1]) {
      prefetchVoice(lines[1].speaker, lines[1].text);
      prefetchVoice(enSpeakerFor(lines[1].speaker), lines[1].enText);
    }
    speakDialogue(first.speaker, { zh: first.text, en: first.enText });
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
      const lookahead = activeCutscene.lines[nextIndex + 1];
      if (lookahead) {
        prefetchVoice(lookahead.speaker, lookahead.text);
        prefetchVoice(enSpeakerFor(lookahead.speaker), lookahead.enText);
      }
      speakDialogue(nextLine.speaker, { zh: nextLine.text, en: nextLine.enText });
      return;
    }

    const finishedId = activeCutscene.id;
    stopSpeaking();
    setActiveCutscene(null);
    bridgeRef.current?.toPhaser.emit("cutscene-active", { active: false });

    if (finishedId === "bee_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "bee",
        stageId: activeStageIdRef.current,
        ageTier: ageTierRef.current,
        courseCode: courseCodeRef.current,
        petName,
        weakWords,
      });
    } else if (finishedId === "nag_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "nag",
        stageId: activeStageIdRef.current,
        ageTier: ageTierRef.current,
        courseCode: courseCodeRef.current,
        petName,
        weakWords,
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
        stageId: activeStageIdRef.current,
        ageTier: ageTierRef.current,
        courseCode: courseCodeRef.current,
        petName,
        weakWords,
      });
    } else if (finishedId === "nag_pre") {
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "nag",
        stageId: activeStageIdRef.current,
        ageTier: ageTierRef.current,
        courseCode: courseCodeRef.current,
        petName,
        weakWords,
      });
    }
  }

  function updateSettings(partial: Partial<GameSettings>) {
    const next = saveGameSettings(partial);
    setSettings(next);
    if (partial.voiceEnabled === false) {
      stopSpeaking();
    }
    if (partial.animLevel || partial.voiceLang) {
      bridgeRef.current?.toPhaser.emit("update-settings", {
        animLevel: partial.animLevel,
        voiceLang: partial.voiceLang,
      });
    }
  }

  function switchVoiceLanguage(nextLang: VoiceLanguage, replayCurrent = true) {
    playSfx("pop");
    updateSettings({ voiceLang: nextLang, voiceEnabled: true });
    if (!replayCurrent) return;

    if (activeCutscene) {
      const cur = activeCutscene.lines[activeCutscene.index];
      if (cur) {
        speakDialogue(cur.speaker, { zh: cur.text, en: cur.enText }, { langOverride: nextLang });
      }
      return;
    }

    if (sceneKey === "bee" && beeState && !justInscribed) {
      const stageSpeaker = findCampaignStage(activeStageIdRef.current)?.enemySpeaker ?? "bee";
      speakQuestionPrompt(
        {
          enemySpeaker: stageSpeaker,
          dialogueZh: beeState.beat.beeBubble,
          dialogueEn: beeState.beat.beeBubbleEn,
          narrationZh: beeState.beat.cue,
          narrationEn: beeState.beat.cueEn,
        },
        { langOverride: nextLang },
      );
      return;
    }

    if (sceneKey === "nag" && nagState) {
      speakDialogue(
        "nag",
        { zh: nagState.wave.nagBubble, en: nagState.wave.nagBubbleEn },
        { langOverride: nextLang },
      );
      return;
    }

    if (sceneKey === "rebuttal" && rebuttalState) {
      speakDialogue(
        "nag",
        {
          zh: rebuttalState.round.opponentBubble,
          en: rebuttalState.round.claimEn,
        },
        { langOverride: nextLang },
      );
      return;
    }

    speakDialogue(
      "fox",
      {
        zh: nextLang === "zh" ? "已切换为中文语音！" : "已开启中英双语语音！",
        en: "Switched to English voice!",
      },
      { langOverride: nextLang },
    );
  }

  function cycleVoiceLanguage() {
    const order: VoiceLanguage[] = ["zh", "en", "bilingual"];
    const nextLang = order[(order.indexOf(settings.voiceLang) + 1) % order.length];
    switchVoiceLanguage(nextLang, true);
    showToast(
      nextLang === "zh"
        ? "🔊 已切换为中文配音"
        : nextLang === "en"
          ? "🔊 Switched to English Voice"
          : "🔊 已开启中英双语配音",
    );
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
      const zhGreet = pickCharacterLine("fox", "greet", "zh");
      const enGreet = pickCharacterLine("fox", "greet", "en");
      if (zhGreet || enGreet) {
        speakDialogue("fox", { zh: zhGreet, en: enGreet }, { interrupt: false });
      }
    }
  }

  function launchGameTransition(stageToEnter: StoryStage, cutsceneToOpen: CutsceneId | null, voiceText: string, voiceEnText?: string) {
    playSfx("gameStart");
    speakDialogue("fox", { zh: voiceText, en: voiceEnText ?? "Ready to set off? Let the starlight adventure continue!" });
    setScreenMode("chapter_card");
    pendingCutsceneRef.current = cutsceneToOpen;

    if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
    chapterTimerRef.current = window.setTimeout(() => {
      const cut = pendingCutsceneRef.current;
      pendingCutsceneRef.current = null;
      enterPlayFromChapterCard(stageToEnter, cut);
    }, 1350);
  }

  function startStoryPlayback(
    mode: "bilingual" | "en",
    customLines?: { en: string; zh: string }[],
  ) {
    const queueLines = customLines ?? resultStoryLines;
    if (queueLines.length === 0) return;
    stopTtsRef.current?.();
    setPlayingStory(true);
    stopTtsRef.current = speakStoryQueue(
      queueLines.map((b) => ({ en: b.en, zh: b.zh })),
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

  function setBattlePaused(nextPaused: boolean) {
    setPauseOpen(nextPaused);
    bridgeRef.current?.toPhaser.emit("set-paused", { paused: nextPaused });
  }

  function handleContinueGame() {
    const stageNow = storyStageRef.current;
    const cut: CutsceneId | null =
      stageNow === "act1_intro" ? "intro" : stageNow === "act2_ambush" ? "nag_ambush" : null;
    launchGameTransition(stageNow, cut, "准备好出发了吗？星光冒险继续！");
  }

  function handleStartNewGame() {
    stopStoryPlayback();
    stopSpeaking();
    playSfx("gameStart");
    router.push("/onboarding?mode=new_game");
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
    setRebuttalState(null);
    setRebuttalVerdict(null);
    setJustInscribed(null);
    setLiveBattleCoins(0);
    setPickedTileIds([]);
    setBattlePaused(false);
    setActiveShardPrompt(null);
    setOverworldOpen(false);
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

  function showZoneBanner(label: string) {
    if (zoneTimerRef.current !== null) {
      window.clearTimeout(zoneTimerRef.current);
      zoneTimerRef.current = null;
    }
    setZoneBanner(label);
    zoneTimerRef.current = window.setTimeout(() => {
      setZoneBanner("");
      zoneTimerRef.current = null;
    }, 2200);
  }

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  }

  useEffect(() => {
    if (screenMode !== "playing" || sceneKey !== "world" || activeCutscene || !walkHintVisible) return;
    const timer = window.setTimeout(() => setWalkHintVisible(false), 6000);
    return () => window.clearTimeout(timer);
  }, [screenMode, sceneKey, activeCutscene, walkHintVisible]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const initialSettings = getGameSettings();
    const bridge = new GameBridge();
    bridgeRef.current = bridge;

    const unsubs = [
      bridge.toReact.on("scene-ready", ({ scene }) => {
        setSceneKey(scene);
        setBattlePaused(false);
        lastSpokenBeatKeyRef.current = "";
        lastSpokenWaveIdRef.current = "";
        if (scene === "world") {
          setBeeState(null);
          setNagState(null);
          setRebuttalState(null);
          setRebuttalVerdict(null);
          setResultModal(null);
          setJustInscribed(null);
          setLiveBattleCoins(0);
          setPickedTileIds([]);
          setBeeChargePct(0);
          setBeeGracePct(100);
          setActiveShardPrompt(null);

          const stageNow = storyStageRef.current;
          bridge.toPhaser.emit("set-story-stage", { stage: stageNow });

          if (initialStartTrial && !initialTrialLaunchedRef.current) {
            initialTrialLaunchedRef.current = true;
            window.setTimeout(() => {
              void launchDailyTrialRef.current?.();
            }, 60);
          } else if (pendingCutsceneRef.current && resolvedEnterMode !== "new_chapter") {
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
      bridge.toReact.on("open-overworld", () => {
        playSfx("pop");
        setOverworldOpen(true);
      }),
      bridge.toReact.on("zone-changed", ({ zoneLabel }) => {
        showZoneBanner(zoneLabel);
      }),
      bridge.toReact.on("shard-read-prompt", (payload) => {
        setActiveShardPrompt(payload);
      }),
      bridge.toReact.on("world-pickup", async ({ coins: gained, word, meaning }) => {
        setCoins((prev) => prev + gained);
        showToast(`✦ 铭刻星语「${word}${meaning ? ` · ${meaning}` : ""}」+${gained} 金币`);
        try {
          const r = await fetch("/api/adventure/pickup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              amount: gained,
              word,
              meaning,
              courseCode: courseCodeRef.current,
            }),
          });
          const j = await r.json();
          if (r.ok && j.ok && typeof j.data?.totalCoins === "number") {
            setCoins(j.data.totalCoins);
          }
        } catch {
          /* ignore */
        }
      }),
      bridge.toReact.on("trigger-cutscene", ({ id }) => {
        openCutscene(id);
      }),
      bridge.toReact.on("encounter-beat", (payload) => {
        setJustInscribed(null);
        if (payload.beatIndex === 0) {
          const stageKey = activeStageIdRef.current;
          const courseNow = String(gameRef.current?.registry.get("courseCode") ?? courseCodeRef.current);
          getStageStoryLines(stageKey, courseNow, petNameRef.current).forEach((ln) => {
            prefetchVoice("en", ln.en);
          });
        }
        setBeeState(payload);
        setBeeChargePct(payload.chargePct);
        setBeeRemainingMs(payload.remainingMs);
        setBeeInGrace(payload.inGrace);
        setBeeGracePct(payload.gracePct);
        setLiveBattleCoins(payload.liveCoins);
        const beatIdentity = `${activeStageIdRef.current}:${payload.beatIndex}:${payload.beat.targetWord}`;
        if (payload.resetPicked || beatIdentity !== lastBeatIdentityRef.current) {
          lastBeatIdentityRef.current = beatIdentity;
          setPickedTileIds([]);
        } else {
          setPickedTileIds((prev) =>
            reconcileSpellSelection({
              targetWord: payload.beat.targetWord,
              spellHoles: payload.beat.spellHoles,
              spellTiles: payload.beat.spellTiles,
              autoFilledIndices: payload.autoFilledIndices,
              pickedTileIds: prev,
            }).sanitizedPickedTileIds,
          );
        }
        prefetchVoice("en", payload.beat.en);
        const speakKey = `${activeStageIdRef.current}:${payload.beatIndex}`;
        if (lastSpokenBeatKeyRef.current !== speakKey) {
          lastSpokenBeatKeyRef.current = speakKey;
          if (payload.beat.challengeType === "dictation") {
            if (!isSfxMuted()) {
              speak(payload.beat.targetWord, "en-GB");
            }
          } else {
            const stageSpeaker = findCampaignStage(activeStageIdRef.current)?.enemySpeaker ?? "bee";
            speakQuestionPrompt({
              enemySpeaker: stageSpeaker,
              dialogueZh: payload.beat.beeBubble,
              dialogueEn: payload.beat.beeBubbleEn,
              narrationZh: payload.beat.cue,
              narrationEn: payload.beat.cueEn,
            });
          }
        }
      }),
      bridge.toReact.on("beat-inscribed", (payload) => {
        setJustInscribed(payload);
      }),
      bridge.toReact.on("encounter-charge", ({ chargePct, remainingMs, inGrace, gracePct }) => {
        setBeeChargePct(chargePct);
        setBeeRemainingMs(remainingMs);
        setBeeInGrace(inGrace);
        setBeeGracePct(gracePct);
      }),
      bridge.toReact.on("nag-wave", (payload) => {
        setNagState(payload);
        prefetchVoice("en", payload.wave.correctWord);
        const waveSpeakKey = `${activeStageIdRef.current}:${payload.waveIndex}:${payload.wave.id}`;
        if (lastSpokenWaveIdRef.current !== waveSpeakKey) {
          lastSpokenWaveIdRef.current = waveSpeakKey;
          speakDialogue("nag", {
            zh: payload.wave.nagBubble,
            en: payload.wave.nagBubbleEn,
          });
        }
      }),
      bridge.toReact.on("rebuttal-round", (payload) => {
        setRebuttalVerdict(null);
        setShowClaimZh(false);
        setRebuttalState(payload);
        setRebuttalTimePct(payload.timePct);
        setLiveBattleCoins(payload.liveCoins);
        prefetchVoice("en", payload.round.claimEn);
        prefetchVoice("en", payload.round.counterEn);
        const speakKey = `reb:${activeStageIdRef.current}:${payload.roundIndex}`;
        if (lastSpokenBeatKeyRef.current !== speakKey) {
          lastSpokenBeatKeyRef.current = speakKey;
          speakDialogue("nag", {
            zh: payload.round.opponentBubble,
            en: payload.round.claimEn,
          });
        }
      }),
      bridge.toReact.on("rebuttal-timer", ({ timePct }) => {
        setRebuttalTimePct(timePct);
      }),
      bridge.toReact.on("rebuttal-verdict", (payload) => {
        setRebuttalVerdict(payload);
        speak(payload.counterEn, "en-US");
      }),
      bridge.toReact.on("play-sfx", ({ name }) => {
        playSfx(name);
      }),
      bridge.toReact.on("speak-text", ({ text, lang }) => {
        if (!isSfxMuted()) speak(text, lang ?? "en-US");
      }),
      bridge.toReact.on("character-voice", ({ speaker, mood, text, enText, enPrefix }) => {
        const line = text ?? (mood ? pickCharacterLine(speaker, mood, "zh") : "");
        const resolvedEn = enText ?? (mood ? pickCharacterLine(speaker, mood, "en") : undefined);
        if (enPrefix) {
          speakEnglishThenReaction(enPrefix, speaker, { zh: line, en: resolvedEn });
        } else if (line || resolvedEn) {
          speakDialogue(speaker, { zh: line, en: resolvedEn });
        }
      }),
      bridge.toReact.on("battle-result", async (res) => {
        const nodeKey = res.stageId || (res.kind === "bee" ? "ch1_bee_meadow" : "ch1_nag_bridge");
        const stageDef = findCampaignStage(nodeKey);
        const courseNow = gameRef.current?.registry.get("courseCode") ?? courseCodeRef.current;
        let coinsEarned = res.cleared ? (stageDef?.coinReward ?? 50) : 0;
        let xpEarned = res.cleared ? (stageDef?.kind === "boss" ? 45 + res.stars * 10 : 25 + res.stars * 8) : 8;
        let effectiveStars = res.stars;
        let leveledUp = false;
        let newLevel: number | undefined;
        let newlyCapturedSpirit: CapturedSpiritSummary | null = null;
        let capturedSpirit: CapturedSpiritSummary | null = null;
        try {
          const r = await fetch("/api/adventure/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nodeKey,
              courseCode: courseNow,
              score: res.score,
              stars: res.stars,
              cleared: res.cleared,
              hearts: res.hearts,
              maxHearts: res.maxHearts,
              mistakes: res.mistakes,
              durationSec: res.durationSec,
              wrongCount: res.wrongCount,
              timeoutCount: res.timeoutCount,
              wordResults: res.wordResults,
            }),
          });
          const j = await r.json();
          if (j.ok) {
            coinsEarned = j.data.coinsEarned ?? coinsEarned;
            xpEarned = j.data.xpEarned ?? xpEarned;
            if (typeof j.data.stars === "number") effectiveStars = j.data.stars;
            leveledUp = Boolean(j.data.leveledUp);
            if (typeof j.data.newLevel === "number") newLevel = j.data.newLevel;
            if (typeof j.data.totalCoins === "number") setCoins(j.data.totalCoins);
            if (typeof j.data.totalXp === "number") {
              setStarlight(j.data.totalXp);
            } else {
              setStarlight((prev) => prev + xpEarned);
            }
            if (typeof j.data.pet?.level === "number") {
              setCurrentPetLevel(j.data.pet.level);
            }
            if (Array.isArray(j.data.unlockedSpecies)) {
              setUnlockedSpecies(j.data.unlockedSpecies);
            }
            if (j.data.newlyCapturedSpirit) {
              newlyCapturedSpirit = j.data.newlyCapturedSpirit;
            }
            if (j.data.capturedSpirit) {
              capturedSpirit = j.data.capturedSpirit;
            }
            if (Array.isArray(j.data.weakWords)) {
              weakWordsRef.current = j.data.weakWords;
              setWeakWords(j.data.weakWords);
              bridge.toPhaser.emit("update-weak-words", { weakWords: j.data.weakWords });
            }
            if (typeof j.data.todayStudySeconds === "number") {
              setTodayStudySeconds(j.data.todayStudySeconds);
            }
          }
        } catch {
          /* ignore */
        }
        setLiveBattleCoins(0);

        if (res.cleared && nodeKey === DAILY_TRIAL_NODE_KEY) {
          setTodayTrialCount((prev) => prev + 1);
        }

        if (res.cleared && nodeKey !== DAILY_TRIAL_NODE_KEY) {
          const courseKey = String(courseNow);
          setClearedStarsMap((prev) => ({
            ...prev,
            [courseKey]: {
              ...(prev[courseKey] ?? {}),
              [nodeKey]: Math.max(prev[courseKey]?.[nodeKey] ?? 0, Math.max(1, effectiveStars)),
            },
          }));
          const tierMetaNow = AGE_TIER_META[ageTierRef.current];
          if (nodeKey === tierMetaNow.firstStageKey && storyStageRef.current === "act1_intro") {
            storyStageRef.current = "act2_ambush";
            setStoryStage("act2_ambush");
            pendingCutsceneRef.current = "nag_ambush";
          } else if (nodeKey === tierMetaNow.bossStageKey && storyStageRef.current !== "chapter1_done") {
            storyStageRef.current = "chapter1_done";
            setStoryStage("chapter1_done");
            pendingCutsceneRef.current = "epilogue";
          }
        }

        setShowStoryReview(Boolean(res.cleared));
        setPeekedStoryLines([]);
        setEyeCareChallengeOpen(false);
        setEyeCareAnswerInput("");
        setEyeCareChallengeError("");
        setResultModal({
          kind: res.kind,
          stageId: nodeKey,
          cleared: res.cleared,
          stars: effectiveStars,
          coinsEarned,
          xpEarned,
          leveledUp,
          newLevel,
          hearts: res.hearts,
          maxHearts: res.maxHearts,
          mistakes: res.mistakes,
          wrongCount: res.wrongCount,
          timeoutCount: res.timeoutCount,
          hitsCount: res.hitsCount,
          totalBeats: res.totalBeats,
          wrongWords: res.wrongWords,
          newlyCapturedSpirit,
          capturedSpirit,
        });
        router.refresh();
      }),
    ];

    const game = createPhaserGame({
      parent: el,
      bridge,
      cosmetics: initialEquipped,
      courseCode: currentCourseCode,
      ageTier: activeAgeTier,
      petName,
      petSpecies: initialPetSpecies,
      storyStage: initialStoryStage,
      startInTitle: resolvedEnterMode !== "play",
      animLevel: initialSettings.animLevel,
      voiceLang: initialSettings.voiceLang,
      weakWords: initialWeakWords,
      initialScene: initialSceneMode,
      initialStageId,
      currentStageKey: campaign.currentStage?.key ?? null,
      currentStageTitle: campaign.currentStage?.title ?? "自由探索",
      currentAnchor: campaign.currentStage?.npcAnchor ?? null,
      clearedCount: campaign.clearedCount,
      totalCount: campaign.totalCount,
      collectedShardWords: readCollectedShardWords(),
      revengeMode: initialRevengeMode,
    });
    gameRef.current = game;

    if (resolvedEnterMode === "new_chapter" && initialSceneMode === "world") {
      pendingCutsceneRef.current = "intro";
    }

    return () => {
      if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
      if (zoneTimerRef.current !== null) {
        window.clearTimeout(zoneTimerRef.current);
        zoneTimerRef.current = null;
      }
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
    courseCodeRef.current = currentCourseCode;
    ageTierRef.current = activeAgeTier;
    gameRef.current?.registry.set("courseCode", currentCourseCode);
    gameRef.current?.registry.set("ageTier", activeAgeTier);
    bridgeRef.current?.toPhaser.emit("set-campaign-state", {
      currentStageKey: campaign.currentStage?.key ?? null,
      currentStageTitle: campaign.currentStage?.title ?? "全部篇章已通关",
      currentAnchor: campaign.currentStage?.npcAnchor ?? null,
      clearedCount: campaign.clearedCount,
      totalCount: campaign.totalCount,
      ageTier: activeAgeTier,
      overworldUnlocked,
    });
  }, [currentCourseCode, activeAgeTier, campaign, overworldUnlocked]);

  useEffect(() => {
    let cancelled = false;
    async function loadChapter2Units() {
      try {
        const res = await fetch(
          withBasePath(`/api/chapter2/units?courseCode=${encodeURIComponent(currentCourseCode)}`),
        );
        const json = await res.json();
        if (!cancelled && res.ok && json.ok && Array.isArray(json.data?.units)) {
          setChapter2Units(json.data.units);
        }
      } catch {
        /* ignore */
      }
    }
    void loadChapter2Units();
    return () => {
      cancelled = true;
    };
  }, [currentCourseCode, clearedStars, currentAgeMode]);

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
    const unlockedJustNow =
      resultModal?.cleared &&
      resultModal.stageId === ageProfile.firstStageKey &&
      !mapUnlockToastShownRef.current;
    stopStoryPlayback();
    setResultModal(null);
    setBeeState(null);
    setNagState(null);
    setRebuttalState(null);
    setRebuttalVerdict(null);
    setJustInscribed(null);
    setLiveBattleCoins(0);
    setPickedTileIds([]);
    setBattlePaused(false);
    bridgeRef.current?.toPhaser.emit("return-to-map");
    if (unlockedJustNow) {
      mapUnlockToastShownRef.current = true;
      window.setTimeout(() => {
        showToast("🗺️ 世界大地图已解锁，点底部「大地图」查看！");
      }, 450);
    }
  }

  function launchStage(stage: CampaignStageDef) {
    stopStoryPlayback();
    setOverworldOpen(false);
    setChapterDrawerOpen(false);
    setWardrobeOpen(false);
    setActiveShardPrompt(null);
    setResultModal(null);
    setBeeState(null);
    setNagState(null);
    setRebuttalState(null);
    setRebuttalVerdict(null);
    setJustInscribed(null);
    setBeeChargePct(0);
    setBeeGracePct(100);
    setLiveBattleCoins(0);
    setPickedTileIds([]);
    setBattlePaused(false);
    activeStageIdRef.current = stage.key;
    setActiveStageId(stage.key);
    if (stage.kind === "story" || stage.kind === "rebuttal") {
      getStageStoryLines(stage.key, currentCourseCode, petName).forEach((ln) => {
        prefetchVoice("en", ln.en);
      });
    }
    playSfx("gameStart");
    bridgeRef.current?.toPhaser.emit("start-scene", {
      scene:
        stage.kind === "boss"
          ? "nag"
          : stage.kind === "rebuttal"
            ? "rebuttal"
            : "bee",
      stageId: stage.key,
      ageTier: activeAgeTier,
      courseCode: currentCourseCode,
      petName,
      weakWords,
      revengeMode: false,
    });
  }

  function handleEnterLocalMapZone(stage: CampaignStageDef) {
    setOverworldOpen(false);
    setChapterDrawerOpen(false);
    activeStageIdRef.current = stage.key;
    setActiveStageId(stage.key);
    showZoneBanner(stage.title);
    playSfx("hint");
    if (sceneKey !== "world") {
      returnToWorld();
      window.setTimeout(() => {
        bridgeRef.current?.toPhaser.emit("enter-zone", {
          stageKey: stage.key,
          title: stage.title,
          enemyTexture: stage.enemyTexture,
          enemyName: stage.enemyName,
          kind: stage.kind,
          overworldUnlocked,
        });
      }, 120);
    } else {
      bridgeRef.current?.toPhaser.emit("enter-zone", {
        stageKey: stage.key,
        title: stage.title,
        enemyTexture: stage.enemyTexture,
        enemyName: stage.enemyName,
        kind: stage.kind,
        overworldUnlocked,
      });
    }
  }

  function launchRevengeBattle() {
    setOverworldOpen(false);
    setChapterDrawerOpen(false);
    const bossKey = ageProfile.bossStageKey;
    activeStageIdRef.current = bossKey;
    setActiveStageId(bossKey);
    playSfx("gameStart");
    bridgeRef.current?.toPhaser.emit("start-scene", {
      scene: "nag",
      stageId: bossKey,
      ageTier: activeAgeTier,
      courseCode: currentCourseCode,
      petName,
      weakWords,
      revengeMode: true,
    });
  }

  async function launchDailyTrial() {
    if (trialLoadingRef.current) return;
    trialLoadingRef.current = true;
    setTrialLoading(true);
    try {
      const r = await fetch(
        withBasePath(
          `/api/trial/words?courseCode=${encodeURIComponent(courseCodeRef.current)}&seed=${Date.now()}`,
        ),
      );
      const j = await r.json();
      const beats: BeeStoryBeat[] = Array.isArray(j.data?.beats) ? j.data.beats : [];
      if (!r.ok || !j.ok || beats.length === 0) {
        showToast(j.error || "每日词灵试炼加载失败");
        return;
      }
      setTrialStoryLines(
        beats.map((b) => ({
          en: b.en,
          zh: b.zh,
          targetWord: b.targetWord,
          phonetic: b.phonetic,
          meaning: b.meaning,
        })),
      );
      setOverworldOpen(false);
      setChapterDrawerOpen(false);
      setResultModal(null);
      setBeeState(null);
      setNagState(null);
      setRebuttalState(null);
      setRebuttalVerdict(null);
      setJustInscribed(null);
      setBeeChargePct(0);
      setBeeGracePct(100);
      setLiveBattleCoins(0);
      setPickedTileIds([]);
      setBattlePaused(false);
      activeStageIdRef.current = DAILY_TRIAL_NODE_KEY;
      setActiveStageId(DAILY_TRIAL_NODE_KEY);
      playSfx("gameStart");
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "bee",
        stageId: DAILY_TRIAL_NODE_KEY,
        ageTier: ageTierRef.current,
        courseCode: courseCodeRef.current,
        petName: petNameRef.current,
        weakWords: weakWordsRef.current,
        revengeMode: false,
        customBeats: beats,
        trialTitle: typeof j.data?.courseTitle === "string" ? j.data.courseTitle : "每日词灵试炼",
      });
    } catch {
      showToast("网络开小差，试炼加载失败");
    } finally {
      trialLoadingRef.current = false;
      setTrialLoading(false);
    }
  }

  useEffect(() => {
    launchDailyTrialRef.current = launchDailyTrial;
  });

  async function launchChapterTwoUnit(unit: ChapterTwoTopicUnit) {
    if (chapter2LaunchingSlug) return;
    if (!unit.unlocked) {
      showToast("请先通关第一章全部关卡以解锁第二章专题");
      return;
    }
    setChapter2LaunchingSlug(unit.topicSlug);
    try {
      const r = await fetch(
        withBasePath(
          `/api/chapter2/stage?topic=${encodeURIComponent(unit.topicSlug)}&courseCode=${encodeURIComponent(courseCodeRef.current)}`,
        ),
      );
      const j = await r.json();
      const beats: BeeStoryBeat[] = Array.isArray(j.data?.beats) ? j.data.beats : [];
      if (!r.ok || !j.ok || beats.length === 0) {
        showToast(j.error || "第二章专题加载失败");
        return;
      }
      setTrialStoryLines(
        beats.map((b) => ({
          en: b.en,
          zh: b.zh,
          targetWord: b.targetWord,
          phonetic: b.phonetic,
          meaning: b.meaning,
        })),
      );
      setOverworldOpen(false);
      setChapterDrawerOpen(false);
      setResultModal(null);
      setBeeState(null);
      setNagState(null);
      setRebuttalState(null);
      setRebuttalVerdict(null);
      setJustInscribed(null);
      setBeeChargePct(0);
      setBeeGracePct(100);
      setLiveBattleCoins(0);
      setPickedTileIds([]);
      setBattlePaused(false);
      activeStageIdRef.current = unit.nodeKey;
      setActiveStageId(unit.nodeKey);
      playSfx("gameStart");
      bridgeRef.current?.toPhaser.emit("start-scene", {
        scene: "bee",
        stageId: unit.nodeKey,
        ageTier: ageTierRef.current,
        courseCode: courseCodeRef.current,
        petName: petNameRef.current,
        weakWords: weakWordsRef.current,
        revengeMode: false,
        customBeats: beats,
        trialTitle: `第二章 · ${unit.title}`,
      });
    } catch {
      showToast("网络开小差，专题微关卡加载失败");
    } finally {
      setChapter2LaunchingSlug(null);
    }
  }

  async function handleShardReadSuccess(method: ShardResolveMethod = "voice") {
    const prompt = activeShardPrompt;
    if (!prompt) return;
    const starlightReward = 5;
    const coinReward = 3;
    const nextCollected = recordCollectedShardWord(prompt.word);
    gameRef.current?.registry.set("collectedShardWords", nextCollected);
    setActiveShardPrompt(null);
    setStarlight((prev) => prev + starlightReward);
    setCoins((prev) => prev + coinReward);
    bridgeRef.current?.toPhaser.emit("shard-read-result", {
      shardId: prompt.shardId,
      success: true,
      starlightEarned: starlightReward,
    });
    showToast(
      method === "voice"
        ? `✨ 朗读正确！「${prompt.word}」凝聚 +${starlightReward} 星光！`
        : `✨ 听音辨义成功！「${prompt.word}」凝聚 +${starlightReward} 星光！`,
    );

    try {
      const r = await fetch("/api/adventure/pickup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: coinReward,
          starlight: starlightReward,
          spoken: method === "voice",
          mode: method,
          word: prompt.word,
          meaning: prompt.meaning,
          courseCode: courseCodeRef.current,
        }),
      });
      const j = await r.json();
      if (r.ok && j.ok) {
        if (typeof j.data?.totalCoins === "number") setCoins(j.data.totalCoins);
        if (typeof j.data?.totalStarlight === "number") setStarlight(j.data.totalStarlight);
      }
    } catch {
      /* ignore */
    }
    router.refresh();
  }

  function handleShardReadCancel() {
    const prompt = activeShardPrompt;
    setActiveShardPrompt(null);
    if (!prompt) return;
    bridgeRef.current?.toPhaser.emit("shard-read-result", {
      shardId: prompt.shardId,
      success: false,
    });
  }

  function handlePickSpellTile(tileId: number) {
    if (!beeState || beeState.beat.mode !== "spell") return;
    if (pickedTileIds.includes(tileId) || spellSelection.autoFilledTileIds.includes(tileId)) return;
    const { remainingHoles } = spellSelection;
    if (pickedTileIds.length >= remainingHoles.length) return;
    const nextPicked = [...pickedTileIds, tileId];
    setPickedTileIds(nextPicked);
    playSfx("pop");

    if (nextPicked.length === remainingHoles.length) {
      const word = buildSubmittedSpellWord(
        beeState.beat.targetWord,
        remainingHoles,
        beeState.beat.spellTiles,
        nextPicked,
      );
      bridgeRef.current?.toPhaser.emit("launch-orb", { word });
    }
  }

  useEffect(() => {
    const canKeyboardSpell =
      screenMode === "playing" &&
      sceneKey === "bee" &&
      beeState?.beat.mode === "spell" &&
      !resultModal &&
      !settingsOpen &&
      !pauseOpen &&
      !petNameModalOpen &&
      !overworldOpen &&
      !activeShardPrompt &&
      !chapterDrawerOpen &&
      !activeCutscene;
    if (!canKeyboardSpell || !beeState) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTextInputTarget(e.target as HTMLElement | null)) return;

      if (justInscribed) {
        if (e.key === "Enter") {
          e.preventDefault();
          bridgeRef.current?.toPhaser.emit("advance-beat");
        }
        return;
      }

      if (e.key === "Backspace") {
        if (pickedTileIds.length > 0) {
          e.preventDefault();
          playSfx("pop");
          setPickedTileIds((prev) => prev.slice(0, -1));
        }
        return;
      }

      if (e.key === "Enter") {
        const { remainingHoles } = spellSelection;
        if (remainingHoles.length > 0 && pickedTileIds.length === remainingHoles.length) {
          e.preventDefault();
          const word = buildSubmittedSpellWord(
            beeState.beat.targetWord,
            remainingHoles,
            beeState.beat.spellTiles,
            pickedTileIds,
          );
          bridgeRef.current?.toPhaser.emit("launch-orb", { word });
        }
        return;
      }

      const matched = findKeyboardSpellTile({
        key: e.key,
        spellTiles: beeState.beat.spellTiles,
        autoFilledTileIds: spellSelection.autoFilledTileIds,
        pickedTileIds,
      });
      if (!matched) return;
      if (pickedTileIds.length >= spellSelection.remainingHoles.length) return;
      e.preventDefault();
      const nextPicked = [...pickedTileIds, matched.id];
      setPickedTileIds(nextPicked);
      playSfx("pop");
      if (nextPicked.length === spellSelection.remainingHoles.length) {
        const word = buildSubmittedSpellWord(
          beeState.beat.targetWord,
          spellSelection.remainingHoles,
          beeState.beat.spellTiles,
          nextPicked,
        );
        bridgeRef.current?.toPhaser.emit("launch-orb", { word });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    screenMode,
    sceneKey,
    beeState,
    resultModal,
    settingsOpen,
    pauseOpen,
    petNameModalOpen,
    overworldOpen,
    activeShardPrompt,
    chapterDrawerOpen,
    activeCutscene,
    justInscribed,
    pickedTileIds,
    spellSelection,
  ]);

  function skipChapterCard() {
    const cut = pendingCutsceneRef.current;
    pendingCutsceneRef.current = null;
    enterPlayFromChapterCard(storyStageRef.current, cut);
  }

  async function handleDeployCapturedSpirit(spirit: CapturedSpiritSummary) {
    if (deployingSpirit) return;
    setDeployingSpirit(true);
    try {
      const res = await fetch("/api/pet/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species: spirit.key }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        petSpeciesRef.current = json.data.species;
        setPetSpecies(json.data.species);
        if (Array.isArray(json.data.unlockedSpecies)) {
          setUnlockedSpecies(json.data.unlockedSpecies);
        }
        bridgeRef.current?.toPhaser.emit("update-species", { species: json.data.species });
        playSfx("foxHappy");
        showToast(`✨ 已派遣「${spirit.name}」出战！`);
        router.refresh();
      }
    } finally {
      setDeployingSpirit(false);
    }
  }

  const slotItems = useMemo(() => {
    const items = COSMETICS.filter((c) => c.slot === slotFilter);
    return [...items].sort(
      (a, b) => Number(ownedSet.has(b.key)) - Number(ownedSet.has(a.key)) || a.price - b.price,
    );
  }, [slotFilter, ownedSet]);
  const tierUiTheme = useMemo(() => getAgeTierUiTheme(activeAgeTier), [activeAgeTier]);
  const isBattleActive = isBattleSceneActive(screenMode, sceneKey, Boolean(resultModal));

  useEffect(() => {
    const syncScale = () => {
      const el = mountRef.current;
      const game = gameRef.current;
      if (!el || !game) return;
      const nextW = Math.max(1, Math.round(el.clientWidth));
      const nextH = Math.max(1, Math.round(el.clientHeight));
      game.scale.resize(nextW, nextH);
      game.scale.refresh();
    };
    const rafId = window.requestAnimationFrame(syncScale);
    const timerId = window.setTimeout(syncScale, 100);
    const el = mountRef.current;
    const ro =
      typeof ResizeObserver !== "undefined" && el
        ? new ResizeObserver(() => syncScale())
        : null;
    if (ro && el) ro.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro?.disconnect();
    };
  }, [isBattleActive]);

  useEffect(() => {
    const modalBlocking =
      settingsOpen ||
      pauseOpen ||
      petNameModalOpen ||
      overworldOpen ||
      Boolean(activeShardPrompt) ||
      chapterDrawerOpen ||
      Boolean(activeCutscene);
    if (!isBattleActive || modalBlocking) return;

    const onBattleShortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTextInputTarget(e.target as HTMLElement | null)) return;

      if (sceneKey === "bee" && beeState) {
        if (justInscribed && e.key === "Enter") {
          e.preventDefault();
          bridgeRef.current?.toPhaser.emit("advance-beat");
          return;
        }
        if (beeState.beat.mode === "cast" && !justInscribed && /^[1-4]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          const word = beeState.beat.orbs[idx];
          if (word && !beeState.eliminatedWords.includes(word)) {
            e.preventDefault();
            bridgeRef.current?.toPhaser.emit("launch-orb", { word });
          }
        }
        return;
      }

      if (sceneKey === "nag" && nagState && /^[1-4]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const word = nagState.wave.options[idx];
        if (word) {
          e.preventDefault();
          bridgeRef.current?.toPhaser.emit("fire-counter", { word });
        }
        return;
      }

      if (sceneKey === "rebuttal" && rebuttalState) {
        if (rebuttalVerdict && e.key === "Enter") {
          e.preventDefault();
          bridgeRef.current?.toPhaser.emit("advance-rebuttal");
          return;
        }
        if (!rebuttalVerdict && /^[1-4]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          const word = rebuttalState.round.options[idx];
          if (word && !rebuttalState.eliminatedWords.includes(word)) {
            e.preventDefault();
            bridgeRef.current?.toPhaser.emit("submit-rebuttal", { word });
          }
        }
      }
    };

    window.addEventListener("keydown", onBattleShortcut);
    return () => window.removeEventListener("keydown", onBattleShortcut);
  }, [
    isBattleActive,
    sceneKey,
    beeState,
    nagState,
    rebuttalState,
    rebuttalVerdict,
    justInscribed,
    settingsOpen,
    pauseOpen,
    petNameModalOpen,
    overworldOpen,
    activeShardPrompt,
    chapterDrawerOpen,
    activeCutscene,
  ]);

  const actSubtitle =
    storyStage === "act1_intro"
      ? `${ageProfile.chapterCode} · ${ageProfile.chapterSubtitle}`
      : storyStage === "act2_ambush"
        ? `${ageProfile.name} · 冲刺终战对决`
        : `${ageProfile.name} · 自由探索`;

  return (
    <div
      data-age-theme={tierUiTheme.mature ? "mature" : "playful"}
      data-battle-layout={isBattleActive ? "dual-responsive" : "single"}
      className="relative h-dvh w-full overflow-hidden bg-[#14102d] select-none"
    >
      {/* 1. 全出血 60fps Phaser 游戏画布（宽屏战斗态自动切为左 56% 舞台画布） */}
      <div
        ref={mountRef}
        data-phaser-stage="true"
        className={`absolute inset-y-0 left-0 h-full ${
          isBattleActive ? "w-full lg:w-[56%]" : "inset-x-0 w-full"
        }`}
      />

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
            const nextCleared = clearedStarsMap[nextCode] ?? {};
            const nextTier = resolveAgeTier(nextCode, currentAgeMode);
            const nextStory = resolveStoryStage(Object.keys(nextCleared), nextTier);
            storyStageRef.current = nextStory;
            setStoryStage(nextStory);
            bridgeRef.current?.toPhaser.emit("set-story-stage", { stage: nextStory });
            if (typeof nextCoins === "number") setCoins(nextCoins);
            router.refresh();
          }}
          onPetChanged={(species, unlocked, nextCoins) => {
            petSpeciesRef.current = species;
            setPetSpecies(species);
            setUnlockedSpecies(unlocked);
            setCoins(nextCoins);
            bridgeRef.current?.toPhaser.emit("update-species", { species });
            router.refresh();
          }}
          onOpenWardrobe={() => setWardrobeOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleAudio={toggleQuickAudio}
        />
      )}

      {/* 1.8 章节片头卡（点击触发交互解锁音频，展示本幕前情提要） */}
      {screenMode === "chapter_card" && (
        <div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#08071a]/95 px-6 text-center text-white"
          onClick={skipChapterCard}
        >
          <div className="mx-auto flex w-56 items-center gap-3 text-[11px] font-bold tracking-[0.35em] text-amber-300/75">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/60" />
            <span>{ageProfile.chapterCode}</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/60" />
          </div>
          <h2 className="font-game-display mt-3 bg-gradient-to-b from-amber-100 to-amber-400 bg-clip-text text-3xl font-black tracking-[0.1em] text-transparent">
            {ageProfile.chapterTitle}
          </h2>
          <p className="mt-2.5 text-xs font-bold tracking-wider text-amber-200">
            {userName} 与 {petName} · {ageProfile.name}
          </p>
          <p className="mt-1 text-[11px] font-bold tracking-wider text-amber-100/65">{actSubtitle}</p>
          <p className="mt-4 max-w-xs rounded-2xl border border-amber-300/20 bg-white/6 px-4 py-2.5 text-xs leading-relaxed text-amber-50/85">
            {storyStage === "act1_intro"
              ? ageProfile.chapterIntro
              : storyStage === "act2_ambush"
                ? `${ageProfile.name}主线持续推进中，点开大地图或迎战终极对手！`
                : `${ageProfile.name}主线已全数通关，继续收集伙伴、重温高阶交锋！`}
          </p>
          {resolvedEnterMode === "new_chapter" ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                skipChapterCard();
              }}
              className="game-btn-gold mt-7 animate-pulse px-7 py-3 text-sm font-black tracking-wider text-white"
            >
              ✦ 开启主线冒险
            </button>
          ) : (
            <span className="mt-8 text-[10px] tracking-widest text-white/40">轻触屏幕立即进入</span>
          )}
        </div>
      )}

      {/* 2. 实机顶部轻盈单行 HUD（点击语灵名可起英文名） */}
      {screenMode === "playing" && (
        <div
          className={`pointer-events-none absolute top-0 left-0 z-40 flex h-12 items-center justify-between gap-2 px-3 pt-2 pt-safe ${
            isBattleActive ? "right-0 lg:right-[44%]" : "inset-x-0"
          }`}
        >
          <div className="pointer-events-auto flex h-9 min-w-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#FFFBF2]/92 px-3 text-xs font-extrabold text-[#2C221E] border border-[#F0DFC4] backdrop-blur-md shadow-md">
            <button
              type="button"
              disabled={sceneKey !== "world"}
              onClick={() => {
                if (sceneKey === "world") {
                  playSfx("pop");
                  setPetNameModalOpen(true);
                }
              }}
              title={sceneKey === "world" ? "点击修改语灵英文名" : undefined}
              className="flex min-w-0 items-center gap-1 text-[#2C221E] disabled:cursor-default"
            >
              <span>{speciesEmoji(petSpecies)}</span>
              <span className="max-w-[78px] truncate">{petName}</span>
              {sceneKey === "world" && (
                <span className="text-[10px] font-bold text-[#B87B3A]">✎</span>
              )}
              <span className="text-[11px] font-bold text-[#8B766A]">Lv.{currentPetLevel}</span>
            </button>
            <span className="text-[#E2D2B8]">|</span>
            <span className="text-[#C46A10] tabular-nums" title="星光与学习经验">
              ✨ {starlight}
            </span>
            <span className="text-[#E2D2B8]">|</span>
            <span
              className={`flex items-center gap-0.5 text-[#B86814] tabular-nums transition-transform ${
                liveBattleCoins > 0 ? "scale-105 text-[#D97706]" : ""
              }`}
            >
              <CoinIcon className="h-3.5 w-3.5" />
              {coins + liveBattleCoins}
            </span>
          </div>

          <div className="pointer-events-auto flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={cycleVoiceLanguage}
              className="h-9 rounded-full bg-[#FFFBF2]/92 px-2.5 text-[11px] font-black text-[#5B493F] border border-[#F0DFC4] backdrop-blur-md shadow-sm active:scale-95"
              title="点击切换对话语言（中文 / 英文 / 中英双语）"
            >
              {settings.voiceLang === "en" ? "EN" : settings.voiceLang === "bilingual" ? "双语" : "中文"}
            </button>
            <button
              type="button"
              onClick={toggleQuickAudio}
              className="grid h-9 w-9 place-items-center rounded-full bg-[#FFFBF2]/92 text-sm text-[#5B493F] border border-[#F0DFC4] backdrop-blur-md shadow-sm active:scale-95"
              title="声音开关"
            >
              {settings.sfxEnabled || settings.voiceEnabled ? "🔊" : "🔇"}
            </button>
            {sceneKey !== "world" ? (
              <button
                type="button"
                onClick={() => {
                  playSfx("pop");
                  setBattlePaused(true);
                }}
                className="h-9 rounded-full bg-[#FFFBF2]/92 px-3 text-xs font-extrabold text-[#2C221E] border border-[#F0DFC4] backdrop-blur-md shadow-sm active:scale-95"
              >
                ⏸ 暂停
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="h-9 rounded-full bg-[#FFFBF2]/92 px-3 text-xs font-extrabold text-[#2C221E] border border-[#F0DFC4] backdrop-blur-md shadow-sm active:scale-95"
              >
                🏠 首页
              </button>
            )}
          </div>
        </div>
      )}

      {/* 大世界即时拾取提示 */}
      {screenMode === "playing" && sceneKey === "world" && toast && !wardrobeOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-[100px] z-30 flex justify-center px-4">
          <div className="animate-pop rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/95 px-3.5 py-1 text-xs font-extrabold text-[#B85D0E] shadow-xl backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}

      {/* 区域切换轻提示 */}
      {screenMode === "playing" && sceneKey === "world" && zoneBanner && !toast && !wardrobeOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-[100px] z-25 flex justify-center px-4">
          <div className="animate-pop rounded-full border border-[#C3DFF7] bg-[#FFFBF2]/95 px-3.5 py-1 text-xs font-bold text-[#1E5B94] shadow-lg backdrop-blur-md">
            📍 {zoneBanner}
          </div>
        </div>
      )}

      {/* 2.5 主线任务轻提示条 + 今日词灵试炼一级入口 */}
      {screenMode === "playing" && sceneKey === "world" && !activeCutscene && !wardrobeOpen && !chapterDrawerOpen && (
        <div className="pointer-events-none absolute inset-x-0 top-[54px] z-20 flex flex-col items-center gap-1.5 px-3">
          {campaign.currentStage ? (
            <button
              type="button"
              onClick={() => {
                playSfx("pop");
                const targetStage = campaign.currentStage!;
                activeStageIdRef.current = targetStage.key;
                setActiveStageId(targetStage.key);
                bridgeRef.current?.toPhaser.emit("walk-to-target", {
                  target: targetStage.npcAnchor,
                });
              }}
              className={`pointer-events-auto flex max-w-sm items-center gap-2.5 px-3.5 py-1.5 backdrop-blur-md shadow-md transition active:scale-[0.98] ${tierUiTheme.questPillClass}`}
            >
              <span className="shrink-0 text-xs font-extrabold text-[#B86814] tabular-nums">
                {campaign.clearedCount}/{campaign.totalCount}
              </span>
              <span className="truncate text-[13px] font-extrabold text-[#2C221E]">
                {campaign.currentStage.title}
              </span>
              <span
                className={`shrink-0 px-3 py-0.5 text-[11px] font-black text-white ${
                  tierUiTheme.mature ? "rounded-lg bg-[#1E3A5F]" : "rounded-full bg-[#FFB84D]"
                }`}
              >
                {tierUiTheme.actionVerb}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSfx("pop");
                setChapterDrawerOpen(true);
              }}
              className="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-full bg-[#FFFBF2]/92 px-3.5 py-1.5 text-[#2C221E] border border-[#BCE5CB] backdrop-blur-md shadow-md transition active:scale-[0.98]"
            >
              <span className="shrink-0 text-xs font-extrabold text-[#1E7A48] tabular-nums">
                ✦ {campaign.clearedCount}/{campaign.totalCount}
              </span>
              <span className="truncate text-[13px] font-extrabold text-[#2C221E]">
                {ageProfile.name}主线已全数通关
              </span>
              <span className="shrink-0 text-xs font-black text-[#1E7A48]">
                重温 ▸
              </span>
            </button>
          )}
          <button
            type="button"
            disabled={trialLoading}
            data-daily-trial-cta="courtyard"
            title="从当前教材大词库智能抽词（含 FSRS 到期复习）"
            onClick={() => void launchDailyTrial()}
            className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-full border border-[#C3DFF7] bg-[#F2F8FF]/94 px-3 py-1 text-[11px] font-extrabold text-[#1E5B94] shadow-sm backdrop-blur-md transition hover:bg-[#E4F1FF] active:scale-[0.98] disabled:opacity-60"
          >
            <span>✨ 今日词灵试炼</span>
            <span className="max-w-[110px] truncate text-[#4F6D8A]">
              {activeCourseTitle}
            </span>
            <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#1E5B94]">
              {trialLoading ? "组卷中…" : `今日 ${todayTrialCount} 轮`}
            </span>
          </button>
        </div>
      )}

      {/* 2.8 RPG 剧情对白演出条（绘本暖卡，无实心胶囊标题） */}
      {screenMode === "playing" && sceneKey === "world" && activeCutscene && (
        <div
          className="absolute inset-0 z-30 flex items-end justify-center bg-gradient-to-t from-slate-950/75 via-transparent to-transparent p-3 pb-6 pb-safe"
          onClick={advanceCutscene}
        >
          {(() => {
            const line = activeCutscene.lines[activeCutscene.index];
            const speakerColor =
              line.speaker === "fox"
                ? "text-[#C46A10]"
                : line.speaker === "bee"
                  ? "text-[#B45309]"
                  : line.speaker === "nag"
                    ? "text-[#C23B2B]"
                    : "text-[#1E5B94]";
            return (
              <div
                className="kid-card animate-pop w-full max-w-md rounded-[28px] p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  advanceCutscene();
                }}
              >
                <div className="flex items-start gap-3">
                  {line.portrait ? (
                    <SafeArtImage
                      src={withBasePath(line.portrait)}
                      alt={line.name}
                      className="h-14 w-14 shrink-0 rounded-2xl border border-[#E8D8BE] bg-[#F5ECDE] object-contain p-1"
                      fallbackEmoji={
                        line.speaker === "fox"
                          ? "🦊"
                          : line.speaker === "bee"
                            ? "🕵️"
                            : line.speaker === "nag"
                              ? "⚖️"
                              : "📖"
                      }
                      fallbackClassName="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#E8D8BE] bg-[#F5ECDE] text-2xl"
                    />
                  ) : (
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#D4E6F7] bg-[#EAF4FF] text-2xl">
                      📖
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`truncate text-sm font-black ${speakerColor}`}>
                        {line.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakDialogue(line.speaker, { zh: line.text, en: line.enText });
                          }}
                          className="rounded-xl bg-[#EAF4FF] px-2.5 py-1 text-xs font-extrabold text-[#1E5B94] hover:bg-[#DCEEFF]"
                        >
                          🔊 重听
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            skipCutscene();
                          }}
                          className="px-1.5 py-1 text-xs font-bold text-[#8B766A] hover:text-[#2C221E]"
                        >
                          跳过
                        </button>
                      </div>
                    </div>
                    {settings.voiceLang === "en" ? (
                      <>
                        <p className="mt-1.5 text-[15px] font-bold leading-relaxed text-[#2C221E]">
                          {line.enText}
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#7A685E]">{line.text}</p>
                      </>
                    ) : settings.voiceLang === "bilingual" ? (
                      <>
                        <p className="mt-1.5 text-[15px] font-bold leading-relaxed text-[#2C221E]">
                          {line.enText}
                        </p>
                        <p className="mt-1 text-[13px] font-bold leading-relaxed text-[#6E5D54]">
                          {line.text}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1.5 text-[15px] font-bold leading-relaxed text-[#2C221E]">
                        {line.text}
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#9A8577] tabular-nums">
                        {activeCutscene.index + 1}/{activeCutscene.lines.length}
                      </span>
                      <span className="animate-pulse font-black text-[#C46A10]">轻点继续 ▸</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 3. 大世界手机端方向键 & 底部紧凑导航坞 */}
      {screenMode === "playing" && sceneKey === "world" && !wardrobeOpen && !chapterDrawerOpen && !overworldOpen && !activeCutscene && !activeShardPrompt && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-[76px] z-20 flex items-end justify-between px-3 pb-safe">
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                aria-label="向左走"
                onPointerDown={() => {
                  setWalkHintVisible(false);
                  bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: -1, dy: 0 });
                }}
                onPointerUp={() => bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 0, dy: 0 })}
                onPointerLeave={() => bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 0, dy: 0 })}
                onPointerCancel={() => bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 0, dy: 0 })}
                className="grid h-10 w-10 select-none place-items-center rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2]/90 text-sm font-black text-[#5B493F] shadow-md backdrop-blur-md active:scale-95"
              >
                ◀
              </button>
              <button
                type="button"
                aria-label="向右走"
                onPointerDown={() => {
                  setWalkHintVisible(false);
                  bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 1, dy: 0 });
                }}
                onPointerUp={() => bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 0, dy: 0 })}
                onPointerLeave={() => bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 0, dy: 0 })}
                onPointerCancel={() => bridgeRef.current?.toPhaser.emit("set-move-dir", { dx: 0, dy: 0 })}
                className="grid h-10 w-10 select-none place-items-center rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2]/90 text-sm font-black text-[#5B493F] shadow-md backdrop-blur-md active:scale-95"
              >
                ▶
              </button>
            </div>
            {walkHintVisible && (
              <div className="rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/92 px-3 py-1 text-[11px] font-bold text-[#6E5D54] shadow-md backdrop-blur-md">
                👆 点地面或按 ◀ ▶ 漫步 · 点击 ✨ 词印可拾取
              </div>
            )}
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3 pb-safe">
            {!overworldUnlocked ? (
              <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2]/92 px-2.5 py-2 text-[#2C221E] shadow-xl backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    const targetStage = campaign.currentStage;
                    if (targetStage) {
                      activeStageIdRef.current = targetStage.key;
                      setActiveStageId(targetStage.key);
                      bridgeRef.current?.toPhaser.emit("walk-to-target", {
                        target: targetStage.npcAnchor,
                      });
                    }
                  }}
                  className="kid-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-black"
                >
                  <span>⚔️</span>
                  <span className="truncate">
                    出发挑战：{campaign.currentStage?.title ?? "第一关"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setSettingsOpen(true);
                  }}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-[#F3E9D8] px-3 py-2.5 text-xs font-extrabold text-[#5B493F] active:scale-95"
                  title="设置"
                >
                  <span>⚙</span>
                  <span>设置</span>
                </button>
              </div>
            ) : (
              <div className="pointer-events-auto flex w-full max-w-md items-center justify-around gap-0.5 rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2]/92 px-1.5 py-1.5 text-[#2C221E] shadow-xl backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setOverworldOpen(true);
                  }}
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#EAF6EE] py-1 text-[#1E7A48] transition active:scale-95"
                >
                  <span className="text-base leading-none">🗺️</span>
                  <span className="whitespace-nowrap text-[10px] font-extrabold">大地图</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setChapterDrawerOpen(true);
                  }}
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#EAF4FF] py-1 text-[#1E5B94] transition active:scale-95"
                >
                  <span className="text-base leading-none">📜</span>
                  <span className="whitespace-nowrap text-[10px] font-extrabold">章节</span>
                </button>
                <Link
                  href="/collection"
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[#5B493F] transition hover:bg-[#F3E9D8] active:scale-95"
                >
                  <span className="text-base leading-none">📖</span>
                  <span className="whitespace-nowrap text-[10px] font-extrabold">图鉴</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setWardrobeOpen(true);
                  }}
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#FFF2D6] py-1 text-[#B86814] transition active:scale-95"
                >
                  <span className="text-base leading-none">🎁</span>
                  <span className="whitespace-nowrap text-[10px] font-extrabold">换装</span>
                </button>
                <Link
                  href="/profile"
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[#5B493F] transition hover:bg-[#F3E9D8] active:scale-95"
                >
                  <span className="text-base leading-none">👤</span>
                  <span className="whitespace-nowrap text-[10px] font-extrabold">旅人志</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setSettingsOpen(true);
                  }}
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[#7A685E] transition hover:bg-[#F3E9D8] active:scale-95"
                  title="设置"
                >
                  <span className="text-base leading-none">⚙</span>
                  <span className="whitespace-nowrap text-[10px] font-extrabold">设置</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* 3.5 画布内「星语章节卷轴」抽屉（绘本暖卡，精简无多余胶囊） */}
      {chapterDrawerOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px]"
          onClick={() => setChapterDrawerOpen(false)}
        >
          <div
            className="kid-card animate-pop max-h-[78vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] border-x-0 border-b-0 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#EFE3D0] pb-3">
              <div>
                <h2 className="font-game-display text-lg font-black text-[#2C221E]">
                  星语编年史 · {campaign.clearedCount}/{campaign.totalCount}
                </h2>
                <p className="mt-0.5 text-xs font-bold text-[#7A685E]">
                  {ageProfile.name} · {shortLevelLabel(currentCourseCode)}
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setChapterDrawerOpen(false)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E]"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#C3DFF7] bg-[#F2F8FF] px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="text-xs font-black text-[#1E5B94]">
                  ✨ 今日词灵试炼 · {activeCourseTitle}（今日 {todayTrialCount} 轮）
                </div>
                <div className="truncate text-[11px] font-medium text-[#4F6D8A]">
                  从当前教材大词库智能抽词（含 FSRS 到期复习）
                </div>
              </div>
              <button
                type="button"
                disabled={trialLoading}
                onClick={() => void launchDailyTrial()}
                className="shrink-0 rounded-xl bg-[#1E5B94] px-3.5 py-1.5 text-xs font-black text-white shadow-xs active:scale-95 disabled:opacity-50"
              >
                {trialLoading ? "组卷中…" : "开练"}
              </button>
            </div>

            {weakWords.length > 0 && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#F5C5BC] bg-[#FFF0ED] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#C23B2B]">
                    🔥 回声试炼战（{weakWords.length} 词）
                  </div>
                  <div className="truncate text-[11px] font-medium text-[#8B534B]">
                    再去挑战还没收服的词灵
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setChapterDrawerOpen(false);
                    const bossKey = ageProfile.bossStageKey;
                    activeStageIdRef.current = bossKey;
                    setActiveStageId(bossKey);
                    bridgeRef.current?.toPhaser.emit("start-scene", {
                      scene: "nag",
                      stageId: bossKey,
                      ageTier: activeAgeTier,
                      courseCode: currentCourseCode,
                      petName: petNameRef.current,
                      weakWords,
                      revengeMode: true,
                    });
                  }}
                  className="shrink-0 rounded-xl bg-[#E14B3C] px-3.5 py-1.5 text-xs font-black text-white shadow-xs active:scale-95"
                >
                  出战
                </button>
              </div>
            )}

            <div className="mt-3 space-y-2.5">
              {campaign.stages.map(({ stage, index, stars, cleared, unlocked, isCurrent }) => (
                <div
                  key={stage.key}
                  className={`rounded-2xl border p-3.5 transition ${
                    isCurrent
                      ? "border-[#F3B352] bg-[#FFF6E5]"
                      : unlocked
                        ? "border-[#EADAC0] bg-white"
                        : "border-[#EFE4D4] bg-[#F6EFE4] opacity-65"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <span className="text-[#C46A10]">第 {index + 1} 幕</span>
                        {cleared && (
                          <span className="text-[#E6951D]">{"★".repeat(stars)}</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-sm font-black text-[#2C221E]">{stage.title}</div>
                      <div className="mt-0.5 text-xs font-medium text-[#7A685E]">{stage.subtitle}</div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => launchStage(stage)}
                        className={
                          isCurrent
                            ? "kid-btn-primary shrink-0 px-3.5 py-2 text-xs font-black"
                            : "kid-btn-secondary shrink-0 px-3.5 py-2 text-xs font-black"
                        }
                      >
                        {cleared ? "重玩" : "出发 →"}
                      </button>
                    ) : (
                      <span className="shrink-0 text-xs font-bold text-[#A59488]">
                        🔒 未解锁
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {chapter2Units.length > 0 && (
              <div
                data-chapter2-section="drawer"
                className="mt-4 border-t border-[#EFE3D0] pt-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-game-display text-sm font-black text-[#1E3A5F]">
                      CHAPTER II · 教材专题微关卡
                    </h3>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      {campaign.allCleared
                        ? "第一章已通关，可自由挑选专题推进全量词库"
                        : `通关第一章全部 ${campaign.totalCount} 关后解锁自由专题`}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#EAF4FF] px-2.5 py-0.5 text-[10px] font-black text-[#1E5B94]">
                    {chapter2Units.length} 专题
                  </span>
                </div>

                <div className="mt-2.5 space-y-2">
                  {chapter2Units.map((unit) => {
                    const launching = chapter2LaunchingSlug === unit.topicSlug;
                    return (
                      <div
                        key={unit.nodeKey}
                        data-chapter2-unit={unit.topicSlug}
                        className={`rounded-2xl border p-3 transition ${
                          unit.unlocked
                            ? "border-[#C3DFF7] bg-[#F7FBFF]"
                            : "border-[#EFE4D4] bg-[#F6EFE4] opacity-70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#1E5B94]">
                              <span>{unit.badge}</span>
                              <span className="text-[#94A3B8]">·</span>
                              <span>{unit.wordCount} 词</span>
                              {unit.cleared && (
                                <span className="text-[#E6951D]">{"★".repeat(unit.stars)}</span>
                              )}
                            </div>
                            <div className="mt-0.5 text-sm font-black text-[#2C221E]">
                              {unit.title}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] font-medium text-[#64748B]">
                              {unit.subtitle} · {unit.sampleWords.join(" / ")}
                            </div>
                          </div>
                          {unit.unlocked ? (
                            <button
                              type="button"
                              disabled={Boolean(chapter2LaunchingSlug)}
                              onClick={() => void launchChapterTwoUnit(unit)}
                              className="kid-btn-primary shrink-0 px-3 py-1.5 text-xs font-black disabled:opacity-50"
                            >
                              {launching ? "组卷中…" : unit.cleared ? "再刷 →" : "进入专题 →"}
                            </button>
                          ) : (
                            <span className="shrink-0 text-xs font-bold text-[#A59488]">
                              🔒 待解锁
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. 玩法甲板①：顶部单行战况条 + 绘本护眼题卡（lg: 及以上自动切为右侧独立战斗面板） */}
      {screenMode === "playing" && sceneKey === "bee" && beeState && !resultModal && (
        <div
          data-battle-panel="bee"
          className="pointer-events-none absolute inset-0 z-20 lg:pointer-events-auto lg:inset-y-0 lg:left-auto lg:right-0 lg:flex lg:w-[44%] lg:flex-col lg:justify-center lg:gap-4 lg:overflow-y-auto lg:border-l lg:border-white/12 lg:bg-[#0d0a24]/95 lg:px-6 lg:py-6 lg:backdrop-blur-md"
        >
          {/* 顶部单行极简战况条：血量、宠物被动与倒计时 */}
          <div className="pointer-events-none absolute inset-x-0 top-[54px] z-20 px-3 lg:pointer-events-auto lg:static lg:px-0">
            <div className="mx-auto max-w-md space-y-1 lg:max-w-none">
              <div className={`flex items-center justify-between gap-2 px-3.5 py-2 shadow-md backdrop-blur-md ${tierUiTheme.hudBarClass}`}>
                <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm leading-none">
                  <div
                    className="flex items-center gap-1"
                    role="img"
                    aria-label={`剩余 ${beeState.hearts}/${beeState.maxHearts} 颗心`}
                  >
                    {Array.from({ length: beeState.maxHearts }).map((_, i) => (
                      <span
                        key={i}
                        aria-hidden="true"
                        className={i < beeState.hearts ? "" : "opacity-25 grayscale"}
                      >
                        ❤️
                      </span>
                    ))}
                  </div>
                  {beeState.shield > 0 && (
                    <span className="ml-1 text-xs font-black text-[#1E5B94]">
                      🛡️{beeState.shield}
                    </span>
                  )}
                  {beeState.combo >= 2 && (
                    <span className="ml-1 text-xs font-black text-[#C46A10]">
                      🔥{beeState.combo}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs font-black">
                  {beeState.noPressureMode ? (
                    <span
                      data-no-pressure="true"
                      className="rounded-full bg-[#E6F7F1] px-2.5 py-0.5 text-[11px] font-black text-[#1E7A48]"
                    >
                      🧸 启蒙无压 · 慢慢选
                    </span>
                  ) : (
                    <>
                      <span
                        className={`tabular-nums ${
                          beeInGrace
                            ? "text-[#1E5B94]"
                            : beeChargePct >= 65
                              ? "animate-pulse text-[#C93B2B]"
                              : "text-[#8B766A]"
                        }`}
                      >
                        {beeInGrace
                          ? `📖 读题 ${Math.max(1, Math.ceil(beeRemainingMs / 1000))}s`
                          : beeChargePct >= 65
                            ? `⚡ 攻击 ${Math.max(1, Math.ceil(beeRemainingMs / 1000))}s`
                            : `⏱ 蓄力 ${Math.max(1, Math.ceil(beeRemainingMs / 1000))}s`}
                      </span>
                      <div className="h-2.5 w-20 overflow-hidden rounded-full bg-[#EFE4D2]">
                        <div
                          className={`h-full rounded-full transition-all duration-100 ${
                            beeInGrace
                              ? "bg-gradient-to-r from-[#7DD3FC] to-[#38BDF8]"
                              : beeChargePct >= 65
                                ? "bg-gradient-to-r from-[#FB923C] to-[#EF4444]"
                                : "bg-gradient-to-r from-[#FBBF24] to-[#F59E0B]"
                          }`}
                          style={{ width: `${beeInGrace ? beeGracePct : beeChargePct}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <span
                  className={`px-2.5 py-0.5 text-[10px] font-extrabold shadow-xs backdrop-blur-sm ${
                    tierUiTheme.mature
                      ? "rounded-lg border border-slate-300/80 bg-[#F8FAFC]/92 text-[#334155]"
                      : "rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/88 text-[#6E5D54]"
                  }`}
                >
                  {tierUiTheme.mature ? "特技 · " : `${speciesEmoji(petSpecies)} `}
                  {activePetPassive.label}
                </span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 px-3 pb-4 pb-safe lg:static lg:px-0 lg:pb-0">
            <div
              data-challenge-type={beeState.beat.challengeType ?? "standard"}
              className={`mx-auto max-w-md p-4 sm:p-5 lg:max-w-none lg:p-6 ${tierUiTheme.battleCardClass} ${
                justInscribed ? "cursor-pointer" : ""
              }`}
              onClick={() => {
                if (justInscribed) {
                  bridgeRef.current?.toPhaser.emit("advance-beat");
                }
              }}
            >
              {/* 顶部无胶囊极简行：圆点进度 + 单一听句子 & 提示 */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: beeState.total }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 rounded-full transition-all ${
                          idx < beeState.beatIndex || (justInscribed && idx === justInscribed.beatIndex)
                            ? "w-2 bg-[#2BB673]"
                            : idx === beeState.beatIndex
                              ? "w-4 bg-[#F59E0B]"
                              : "w-2 bg-[#E5D8C5]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-extrabold text-[#8B766A] tabular-nums">
                    {(justInscribed ? justInscribed.beatIndex : beeState.beatIndex) + 1}/{beeState.total}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (beeState.beat.challengeType === "dictation" && !justInscribed) {
                        speak(beeState.beat.targetWord, "en-GB");
                      } else {
                        speak(justInscribed ? justInscribed.en : beeState.beat.en, "en-US");
                      }
                    }}
                    className="rounded-xl bg-[#F4EBDD] px-3 py-1.5 text-xs font-extrabold text-[#5B493F] transition hover:bg-[#EAE0CE] active:scale-95"
                  >
                    {beeState.beat.challengeType === "dictation" && !justInscribed
                      ? "🎧 听英音"
                      : "🔊 听句子"}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(justInscribed) || beeState.hintsLeft <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      bridgeRef.current?.toPhaser.emit("use-hint");
                    }}
                    title="使用洞察提示"
                    className="rounded-xl bg-[#EAF6EE] px-2.5 py-1.5 text-xs font-extrabold text-[#1E7A48] transition hover:bg-[#DCF0E4] active:scale-95 disabled:opacity-40"
                  >
                    💡 {beeState.hintsLeft}
                  </button>
                </div>
              </div>

              {/* 中部唯一焦点：高阶同义替换 / 听英音直拼 / 标准英文语境填空 */}
              {(() => {
                const challengeType = beeState.beat.challengeType ?? "standard";
                const beeClueKey = `bee-${beeState.beatIndex}-${beeState.beat.targetWord}`;
                const isDictationActive = challengeType === "dictation" && !justInscribed;
                const isParaphraseActive = challengeType === "paraphrase" && !justInscribed;
                const dictationPeeked = peekedClueKey === beeClueKey;
                const showClue = shouldShowBattleClue(
                  settings.hideChineseClue,
                  peekedClueKey === beeClueKey,
                );

                return (
                  <div className="mt-3.5 text-center">
                    {isParaphraseActive && beeState.beat.paraphrasePrompt && (
                      <div className="mb-2.5 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-left">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-black text-[#1E3A5F]">
                          <span>🔄 {beeState.beat.collocationTag ?? "同义替换 · Paraphrase"}</span>
                          <span className="text-[10px] font-bold text-[#64748B]">纯英释义匹配</span>
                        </div>
                        <p className="mt-1 text-[14px] font-extrabold leading-relaxed text-[#0F172A]">
                          {beeState.beat.paraphrasePrompt}
                        </p>
                      </div>
                    )}

                    {isDictationActive ? (
                      <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-3">
                        <div className="text-[11px] font-black text-[#0369A1]">
                          🎧 听英音直拼 · Dictation
                        </div>
                        <button
                          type="button"
                          data-dictation-replay="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            playSfx("pop");
                            speak(beeState.beat.targetWord, "en-GB");
                          }}
                          className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#0369A1] px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-[#075985] active:scale-95"
                        >
                          <span>🔊 重听英音发音</span>
                          {beeState.beat.phonetic && (
                            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-bold text-sky-100">
                              {beeState.beat.phonetic}
                            </span>
                          )}
                        </button>
                        {dictationPeeked ? (
                          <div data-clue-hidden="false" className="mt-2 space-y-0.5 text-xs">
                            <p className="font-bold text-[#334155]">
                              {beeState.beat.meaning}
                            </p>
                          </div>
                        ) : (
                          <div
                            data-clue-hidden="true"
                            className="mt-2 flex items-center justify-center gap-2 text-[11px] font-bold text-[#64748B]"
                          >
                            <span>听读音直接拼写（{beeState.beat.targetWord.length} 个字母）</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playSfx("pop");
                                setPeekedClueKey(beeClueKey);
                              }}
                              className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#B85D0E] shadow-xs hover:bg-[#FFF6E5]"
                            >
                              👁 偷看释义
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <p className="text-[20px] font-black leading-snug text-[#2C221E]">
                          {(() => {
                            const activeEn = justInscribed ? justInscribed.en : beeState.beat.en;
                            const activeTarget = justInscribed
                              ? justInscribed.targetWord
                              : beeState.beat.targetWord;
                            const escaped = activeTarget.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                            const parts = activeEn.split(new RegExp(`(\\b${escaped}\\b)`, "i"));
                            return parts.map((part, idx) =>
                              part.toLowerCase() === activeTarget.toLowerCase() ? (
                                justInscribed ? (
                                  <span key={idx} className="kid-blank-filled animate-pop">
                                    {part}
                                  </span>
                                ) : (
                                  <span key={idx} className="kid-blank-slot">
                                    ?
                                  </span>
                                )
                              ) : (
                                <span key={idx}>{part}</span>
                              ),
                            );
                          })()}
                        </p>
                        {justInscribed ? (
                          <p className="mt-1.5 text-[13px] font-extrabold text-[#1E7A48]">
                            ✦ 命中！{justInscribed.meaning ? `「${justInscribed.meaning}」· ` : ""}点击卡片立即下一题 ▸
                          </p>
                        ) : !showClue || (isParaphraseActive && peekedClueKey !== beeClueKey) ? (
                          <div
                            data-clue-hidden="true"
                            className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[12px] font-bold text-[#7A685E]"
                          >
                            <span>
                              {extractCluePosHint(beeState.beat.cue, beeState.beat.mode)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playSfx("pop");
                                setPeekedClueKey(beeClueKey);
                              }}
                              className="rounded-lg bg-[#F3E9D8] px-2 py-0.5 text-[11px] font-extrabold text-[#B85D0E] hover:bg-[#EADBC3]"
                            >
                              👁 偷看本句线索
                            </button>
                          </div>
                        ) : (
                          <p data-clue-hidden="false" className="mt-1.5 text-[13px] font-bold text-[#7A685E]">
                            {settings.voiceLang === "en"
                              ? cleanNarrationPrefix(beeState.beat.cueEn)
                              : cleanNarrationPrefix(beeState.beat.cue)}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                );
              })()}

              {!justInscribed && beeState.clue && (
                <p className="mt-2 text-center text-xs font-extrabold text-[#B85D0E]">
                  {beeState.clue}
                </p>
              )}

              {beeState.beat.mode === "cast" ? (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {beeState.beat.orbs.map((word) => {
                    const eliminated = beeState.eliminatedWords.includes(word);
                    const matchedHit =
                      justInscribed &&
                      word.toLowerCase() === justInscribed.targetWord.toLowerCase();
                    return (
                      <button
                        key={word}
                        type="button"
                        disabled={eliminated || Boolean(justInscribed)}
                        onClick={(e) => {
                          e.stopPropagation();
                          bridgeRef.current?.toPhaser.emit("launch-orb", { word });
                        }}
                        className={
                          matchedHit
                            ? "rounded-[18px] border-2 border-[#34D399] bg-[#DCFCE7] py-3.5 text-[19px] font-black tracking-wide text-[#166534]"
                            : eliminated
                              ? "rounded-[18px] border-2 border-[#EDE2D0] bg-[#F6EFE4] py-3.5 text-[19px] font-bold text-[#B8AAA0] line-through"
                              : "kid-option-btn py-3.5 text-[19px] font-black tracking-wide disabled:opacity-60"
                        }
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className={spellSlotSizing.rowClass}>
                    {beeState.beat.targetWord.split("").map((ch, idx) => {
                      const holes = beeState.beat.spellHoles;
                      const autoFilled = beeState.autoFilledIndices;
                      const remainingHoles = holes.filter((i) => !autoFilled.includes(i));
                      const isHole = holes.includes(idx);
                      const isAuto = autoFilled.includes(idx);
                      if (justInscribed) {
                        return (
                          <span
                            key={idx}
                            className={`grid ${spellSlotSizing.slotClass} place-items-center border border-[#86EFAC] bg-[#DCFCE7] font-black text-[#166534]`}
                          >
                            {ch}
                          </span>
                        );
                      }
                      if (!isHole) {
                        return (
                          <span
                            key={idx}
                            className={`grid ${spellSlotSizing.slotClass} place-items-center bg-[#F3E9D8] font-black text-[#2C221E]`}
                          >
                            {ch}
                          </span>
                        );
                      }
                      if (isAuto) {
                        return (
                          <span
                            key={idx}
                            className={`grid ${spellSlotSizing.slotClass} place-items-center border border-[#86EFAC] bg-[#DCFCE7] font-black text-[#166534]`}
                          >
                            {ch}
                          </span>
                        );
                      }
                      const remPos = remainingHoles.indexOf(idx);
                      const pickedId = pickedTileIds[remPos];
                      const pickedChar =
                        pickedId !== undefined
                          ? beeState.beat.spellTiles.find((t) => t.id === pickedId)?.ch
                          : undefined;
                      return (
                        <span
                          key={idx}
                          className={`grid ${spellSlotSizing.slotClass} place-items-center font-black transition ${
                            pickedChar
                              ? "bg-[#FFB84D] text-white"
                              : "border-2 border-dashed border-[#EE9E38] bg-[#FFF2D6] text-[#C4640C]"
                          }`}
                        >
                          {pickedChar ?? "?"}
                        </span>
                      );
                    })}
                    {!compactSpellRow && !justInscribed && pickedTileIds.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSfx("pop");
                          setPickedTileIds((prev) => prev.slice(0, -1));
                        }}
                        className="ml-1 rounded-xl bg-[#EFE4D2] px-2.5 py-1.5 text-xs font-extrabold text-[#5B493F] hover:bg-[#E5D5BC]"
                      >
                        ⌫
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {beeState.beat.spellTiles.map((tile) => {
                      const isAutoFilled = spellSelection.autoFilledTileIds.includes(tile.id);
                      const isPicked = pickedTileIds.includes(tile.id);
                      const used = isPicked || isAutoFilled;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          disabled={used || Boolean(justInscribed)}
                          data-auto-filled={isAutoFilled ? "true" : undefined}
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePickSpellTile(tile.id);
                          }}
                          className={`h-11 min-w-[44px] px-3 text-lg font-black transition ${
                            isAutoFilled
                              ? "cursor-not-allowed rounded-[18px] border-2 border-[#86EFAC] bg-[#EAF6EE] text-[#1E7A48]/55"
                              : isPicked || justInscribed
                                ? "rounded-[18px] border-2 border-[#EDE2D0] bg-[#F5EFE5] text-[#C0B2A6]"
                                : "kid-option-btn"
                          }`}
                        >
                          {tile.ch}
                        </button>
                      );
                    })}
                    {compactSpellRow && !justInscribed && pickedTileIds.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSfx("pop");
                          setPickedTileIds((prev) => prev.slice(0, -1));
                        }}
                        className="ml-1 rounded-xl bg-[#EFE4D2] px-2.5 py-1.5 text-xs font-extrabold text-[#5B493F] hover:bg-[#E5D5BC]"
                      >
                        ⌫
                      </button>
                    )}
                  </div>
                  <p className="hidden text-center text-[11px] font-bold text-[#9C8B80] sm:block">
                    ⌨️ 支持键盘直打字母 · Backspace 退格 · Enter 下一题
                  </p>
                </div>
              )}
              {beeState.beat.mode === "cast" && (
                <p className="mt-2.5 hidden text-center text-[11px] font-bold text-[#9C8B80] lg:block">
                  ⌨️ 桌面快捷键：数字键 1–4 快捷选词 · Enter 推进下一题
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. 玩法甲板②：反向唠叨弹幕战（lg: 以上右侧独立战斗面板） */}
      {screenMode === "playing" && sceneKey === "nag" && nagState && !resultModal && (
        <div
          data-battle-panel="nag"
          className="pointer-events-none absolute inset-0 z-20 lg:pointer-events-auto lg:inset-y-0 lg:left-auto lg:right-0 lg:flex lg:w-[44%] lg:flex-col lg:justify-center lg:overflow-y-auto lg:border-l lg:border-white/12 lg:bg-[#0d0a24]/95 lg:px-6 lg:py-6 lg:backdrop-blur-md"
        >
          <div className="pointer-events-auto absolute inset-x-0 bottom-0 px-3 pb-4 pb-safe lg:static lg:px-0 lg:pb-0">
          <div className="kid-card mx-auto max-w-md rounded-[28px] p-4 sm:p-5 lg:max-w-none lg:p-6">
            <div className="flex items-center justify-between gap-2 text-xs font-black">
              <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                <div
                  className="flex items-center gap-1"
                  role="img"
                  aria-label={`剩余 ${nagState.hearts}/${nagState.maxHearts} 颗心`}
                >
                  {Array.from({ length: nagState.maxHearts }).map((_, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className={i < nagState.hearts ? "" : "opacity-25 grayscale"}
                    >
                      ❤️
                    </span>
                  ))}
                </div>
                {(nagState.shield ?? 0) > 0 && (
                  <span className="ml-1 text-xs font-black text-[#1E5B94]">
                    🛡️{nagState.shield}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                <span className="shrink-0 whitespace-nowrap text-[#8B766A] tabular-nums">
                  对方耐心 {nagState.patiencePct}%
                </span>
                <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#EFE4D2]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FB7185] to-[#F59E0B] transition-all"
                    style={{ width: `${nagState.patiencePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-center gap-2.5">
              <div className="text-center text-[20px] font-black text-[#2C221E]">
                击碎「<span className="text-[#C23B2B]">{nagState.wave.meaningHint}</span>」
              </div>
              <button
                type="button"
                aria-label="重听台词"
                onClick={() =>
                  speakDialogue("nag", {
                    zh: nagState.wave.nagBubble,
                    en: nagState.wave.nagBubbleEn,
                  })
                }
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#F4EBDD] text-sm text-[#5B493F] hover:bg-[#EAE0CE] active:scale-95"
              >
                🔊
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {nagState.wave.options.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => bridgeRef.current?.toPhaser.emit("fire-counter", { word })}
                  className="kid-option-btn-sky py-3.5 text-[19px] font-black tracking-wide"
                >
                  {word}
                </button>
              ))}
            </div>
            <p className="mt-2.5 hidden text-center text-[11px] font-bold text-[#9C8B80] lg:block">
              ⌨️ 桌面快捷键：数字键 1–4 快捷反击弹幕
            </p>
          </div>
          </div>
        </div>
      )}

      {/* 5.5 玩法甲板③：高龄向逻辑反驳战 HUD（lg: 以上右侧独立战斗面板） */}
      {screenMode === "playing" && sceneKey === "rebuttal" && rebuttalState && !resultModal && (
        <div
          data-battle-panel="rebuttal"
          className="pointer-events-none absolute inset-0 z-20 lg:pointer-events-auto lg:inset-y-0 lg:left-auto lg:right-0 lg:flex lg:w-[44%] lg:flex-col lg:justify-center lg:gap-4 lg:overflow-y-auto lg:border-l lg:border-white/12 lg:bg-[#0d0a24]/95 lg:px-6 lg:py-6 lg:backdrop-blur-md"
        >
          <div className="pointer-events-none absolute inset-x-0 top-[54px] z-20 px-3 lg:pointer-events-auto lg:static lg:px-0">
            <div className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#C7D2FE] bg-[#FFFBF2]/95 px-3.5 py-2 text-[#2C221E] shadow-md backdrop-blur-md lg:max-w-none">
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm leading-none">
                <div
                  className="flex items-center gap-1"
                  role="img"
                  aria-label={`剩余 ${rebuttalState.hearts}/${rebuttalState.maxHearts} 颗心`}
                >
                  {Array.from({ length: rebuttalState.maxHearts }).map((_, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className={i < rebuttalState.hearts ? "" : "opacity-25 grayscale"}
                    >
                      ❤️
                    </span>
                  ))}
                </div>
                {rebuttalState.shield > 0 && (
                  <span className="ml-1 text-xs font-black text-[#1E5B94]">
                    🛡️{rebuttalState.shield}
                  </span>
                )}
                {rebuttalState.combo >= 2 && (
                  <span className="ml-1 text-xs font-black text-[#C46A10]">
                    🔥{rebuttalState.combo}
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs font-black">
                <span
                  className={`tabular-nums ${
                    rebuttalTimePct <= 30 ? "animate-pulse text-[#C93B2B]" : "text-[#1E5B94]"
                  }`}
                >
                  ⚖️ 限时 {rebuttalTimePct}%
                </span>
                <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${
                      rebuttalTimePct <= 30
                        ? "bg-gradient-to-r from-[#FB7185] to-[#EF4444]"
                        : "bg-gradient-to-r from-[#38BDF8] to-[#4F46E5]"
                    }`}
                    style={{ width: `${rebuttalTimePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 px-3 pb-4 pb-safe lg:static lg:px-0 lg:pb-0">
            <div className="kid-card mx-auto max-w-md rounded-[28px] p-4 sm:p-5 lg:max-w-none lg:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: rebuttalState.total }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 rounded-full transition-all ${
                          idx < rebuttalState.roundIndex ||
                          (rebuttalVerdict && idx === rebuttalVerdict.roundIndex)
                            ? "w-2 bg-[#2BB673]"
                            : idx === rebuttalState.roundIndex
                              ? "w-4 bg-[#38BDF8]"
                              : "w-2 bg-[#E5D8C5]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-extrabold text-[#1E5B94]">
                    {rebuttalState.round.tag} ·{" "}
                    {(rebuttalVerdict ? rebuttalVerdict.roundIndex : rebuttalState.roundIndex) + 1}/
                    {rebuttalState.total}
                  </span>
                </div>

                {!rebuttalVerdict && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speak(rebuttalState.round.claimEn, "en-US")}
                      className="rounded-xl bg-[#EAF4FF] px-2.5 py-1 text-xs font-extrabold text-[#1E5B94]"
                    >
                      🔊 听论点
                    </button>
                    <button
                      type="button"
                      disabled={rebuttalState.hintsLeft <= 0}
                      onClick={() => bridgeRef.current?.toPhaser.emit("use-hint")}
                      className="rounded-xl bg-[#FFF2D6] px-2.5 py-1 text-xs font-extrabold text-[#B86814] disabled:opacity-40"
                    >
                      💡 洞察 ({rebuttalState.hintsLeft})
                    </button>
                  </div>
                )}
              </div>

              {rebuttalVerdict ? (
                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-black ${
                        rebuttalVerdict.wonRound ? "text-[#1E7A48]" : "text-[#C23B2B]"
                      }`}
                    >
                      {rebuttalVerdict.wonRound ? "⚡ 异议成立 · 精准反驳" : "⏱ 限时已到 · 判词解析"}
                    </span>
                    <button
                      type="button"
                      onClick={() => speak(rebuttalVerdict.counterEn, "en-US")}
                      className="rounded-xl bg-[#EAF4FF] px-2.5 py-1 text-xs font-extrabold text-[#1E5B94]"
                    >
                      🔊 朗读反驳句
                    </button>
                  </div>
                  <div className="rounded-2xl border border-[#BCE5CB] bg-[#F2FBF6] p-3 text-left">
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-black text-[#166534]">
                        {rebuttalVerdict.targetWord}
                      </span>
                      <span className="text-xs font-medium text-[#4D7C62]">
                        {rebuttalVerdict.phonetic}
                      </span>
                      <span className="text-xs font-bold text-[#1E7A48]">
                        {rebuttalVerdict.meaning}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-[#1E293B]">
                      {rebuttalVerdict.counterEn}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#5B493F]">
                      {rebuttalVerdict.counterZh}
                    </p>
                  </div>
                  <p className="rounded-xl bg-[#FFF6E5] px-3 py-2 text-xs font-bold leading-relaxed text-[#7A4E16]">
                    {rebuttalVerdict.verdictZh}
                  </p>
                  <button
                    type="button"
                    onClick={() => bridgeRef.current?.toPhaser.emit("advance-rebuttal")}
                    className="kid-btn-primary w-full py-3 text-sm font-black"
                  >
                    {rebuttalVerdict.roundIndex + 1 >= rebuttalVerdict.total
                      ? "查看裁决结果 →"
                      : "下一轮交锋 →"}
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-3 rounded-2xl border border-[#E2E8F0] bg-white p-3 text-left">
                    <p className="text-[14px] font-extrabold leading-relaxed text-[#1E293B]">
                      {rebuttalState.round.claimEn}
                    </p>
                    {showClaimZh ? (
                      <p className="mt-1.5 border-t border-[#F1E8D8] pt-1.5 text-xs font-medium text-[#64748B]">
                        {rebuttalState.round.claimZh}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowClaimZh(true)}
                        className="mt-1 text-[11px] font-bold text-[#64748B] hover:text-[#1E5B94]"
                      >
                        查看中文辅助 ▾
                      </button>
                    )}
                  </div>

                  {(() => {
                    const rebuttalClueKey = `rebuttal-${rebuttalState.roundIndex}-${rebuttalState.round.id}`;
                    const showRebuttalClue =
                      rebuttalState.flawRevealed ||
                      shouldShowBattleClue(
                        settings.hideChineseClue,
                        peekedClueKey === rebuttalClueKey,
                      );
                    if (!showRebuttalClue) {
                      return (
                        <div
                          data-clue-hidden="true"
                          className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#F7F1E6] px-3 py-1.5 text-xs font-bold text-[#7A685E]"
                        >
                          <span>
                            🎯 {extractCluePosHint(rebuttalState.round.flawHint, "rebuttal")}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              playSfx("pop");
                              setPeekedClueKey(rebuttalClueKey);
                            }}
                            className="shrink-0 rounded-lg bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#B85D0E] shadow-xs hover:bg-[#FFF6E5]"
                          >
                            👁 偷看本句线索
                          </button>
                        </div>
                      );
                    }
                    return (
                      <p
                        data-clue-hidden="false"
                        className="mt-2 rounded-xl bg-[#FFF6E5] px-3 py-1.5 text-xs font-bold text-[#9A5B13]"
                      >
                        {rebuttalState.flawRevealed
                          ? `💡 破绽解析：${rebuttalState.round.flawHint}`
                          : `🎯 战术提示：${rebuttalState.round.flawHint}`}
                      </p>
                    );
                  })()}

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {rebuttalState.round.options.map((word) => {
                      const eliminated = rebuttalState.eliminatedWords.includes(word);
                      return (
                        <button
                          key={word}
                          type="button"
                          disabled={eliminated}
                          onClick={() =>
                            bridgeRef.current?.toPhaser.emit("submit-rebuttal", { word })
                          }
                          className={
                            eliminated
                              ? "rounded-[18px] border-2 border-[#EDE2D0] bg-[#F6EFE4] py-3 text-[16px] font-bold text-[#B8AAA0] line-through"
                              : "kid-option-btn-sky py-3 text-[16px] font-black tracking-wide"
                          }
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2.5 hidden text-center text-[11px] font-bold text-[#9C8B80] lg:block">
                    ⌨️ 桌面快捷键：数字键 1–4 提交异议 · Enter 下一轮交锋
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. 画布内实时换装 & 金币盲盒抽屉（绘本暖卡） */}
      {wardrobeOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setWardrobeOpen(false)}
        >
          <div
            className="kid-card animate-pop max-h-[70vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] border-x-0 border-b-0 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5 rounded-xl bg-[#F3E9D8] p-1">
                <button
                  type="button"
                  onClick={() => setWardrobeTab("equip")}
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                    wardrobeTab === "equip" ? "bg-[#FFB84D] text-white" : "text-[#7A685E]"
                  }`}
                >
                  👕 实时换装
                </button>
                <button
                  type="button"
                  onClick={() => setWardrobeTab("blindbox")}
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                    wardrobeTab === "blindbox" ? "bg-[#FFB84D] text-white" : "text-[#7A685E]"
                  }`}
                >
                  🎁 金币盲盒
                </button>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setWardrobeOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E]"
              >
                ✕
              </button>
            </div>

            {toast && (
              <div className="mt-2 rounded-xl bg-[#FFF2D6] px-3 py-1.5 text-center text-xs font-bold text-[#B85D0E]">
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
                      className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                        slotFilter === s.key
                          ? "bg-[#EAF4FF] text-[#1E5B94]"
                          : "bg-[#F3E9D8] text-[#7A685E]"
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
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 ${
                          isEq ? "border-[#F3B352] bg-[#FFF6E5]" : "border-[#EADAC0] bg-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-lg">{item.icon}</div>
                          <div className="truncate text-xs font-black text-[#2C221E]">{item.name}</div>
                        </div>
                        {isOwned ? (
                          <button
                            type="button"
                            onClick={() => equipCosmetic(item.slot, isEq ? null : item.key)}
                            className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
                              isEq ? "bg-[#FFB84D] text-white" : "bg-[#EAF6EE] text-[#1E7A48]"
                            }`}
                          >
                            {isEq ? "已戴" : "穿戴"}
                          </button>
                        ) : item.price > 0 ? (
                          <button
                            type="button"
                            disabled={busy || coins < item.price}
                            onClick={() => buyCosmetic(item)}
                            className="shrink-0 rounded-xl bg-[#FFF2D6] px-2.5 py-1.5 text-[11px] font-black text-[#B86814] disabled:opacity-45"
                          >
                            🪙 {item.price}
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-[#9A8577]">盲盒限定</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#B86814]">
                  <span>每 5 抽必得未拥有稀有款</span>
                  <span className="tabular-nums">{pity}/5</span>
                </div>
                {(Object.values(BLIND_BOX_POOLS) as (typeof BLIND_BOX_POOLS)[BlindBoxPoolKey][]).map(
                  (pool) => (
                    <div
                      key={pool.key}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#EADAC0] bg-white p-3"
                    >
                      <div>
                        <div className="text-sm font-black text-[#2C221E]">
                          {pool.key === "adventure" ? "🎁 " : "🌟 "}
                          {pool.name}
                        </div>
                        <div className="text-xs font-medium text-[#7A685E]">{pool.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || coins < pool.cost}
                        onClick={() => rollBox(pool.key)}
                        className="kid-btn-primary shrink-0 px-3.5 py-2 text-xs font-black disabled:opacity-45"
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

      {/* 7. 盲盒揭晓弹窗（绘本暖卡） */}
      {boxReveal && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setBoxReveal(null)}
        >
          <div
            className="kid-card animate-pop w-full max-w-xs rounded-[28px] p-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-extrabold text-[#C46A10]">
              {boxReveal.pityTriggered ? "✨ 小保底闪光降临！" : "🎁 盲盒揭晓"}
            </div>
            <div className="my-3 text-6xl animate-float">{boxReveal.item.icon}</div>
            <div className="font-game-display text-xl font-black text-[#2C221E]">
              {boxReveal.item.name}
            </div>
            <p className="mt-1 text-xs font-medium text-[#7A685E]">{boxReveal.item.desc}</p>
            {boxReveal.isDuplicate && (
              <div className="mt-2 rounded-xl bg-[#FFF2D6] px-3 py-1.5 text-xs font-bold text-[#B85D0E]">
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
                className="kid-btn-primary flex-1 py-2.5 text-xs font-black"
              >
                立即穿戴
              </button>
              <button
                type="button"
                onClick={() => setBoxReveal(null)}
                className="kid-btn-secondary px-4 py-2.5 text-xs font-bold"
              >
                收下
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. 结算弹窗（星级与标题对齐 · 星级说明 · 双奖励 · 伙伴被动对比 · 默认展开原文） */}
      {resultModal && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/72 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="战斗结算"
        >
          <div className="kid-card animate-pop flex max-h-[84vh] w-full max-w-sm flex-col overflow-hidden rounded-[28px] text-center">
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-4">
              {resultModal.cleared ? (
              <div>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3].map((n) => (
                    <StarIcon key={n} filled={n <= resultModal.stars} className="h-8 w-8" />
                  ))}
                </div>
                <h2 className="font-game-display mt-2 text-[22px] font-black text-[#2C221E]">
                  {resultModal.stageId === DAILY_TRIAL_NODE_KEY
                    ? "✨ 每日词灵试炼达成！"
                    : isChapterTwoTopicNode(resultModal.stageId)
                      ? "✦ 第二章专题突破达成！"
                      : getVictoryHeadline(activeAgeTier, resultModal.stars, resultModal.kind)}
                </h2>
                <p className="mt-1 text-[11px] font-bold text-[#7A685E]">
                  {resultModal.stars >= 3
                    ? "满心零失误 · 达成 3 星满分！"
                    : typeof resultModal.hearts === "number"
                      ? `剩余 ${resultModal.hearts}/${resultModal.maxHearts ?? 3} 心${
                          (resultModal.timeoutCount ?? 0) > 0
                            ? `（超时 ${resultModal.timeoutCount} 次）`
                            : (resultModal.wrongCount ?? 0) > 0
                              ? `（失误 ${resultModal.wrongCount} 次）`
                              : ""
                        } · 保住 ≥2 心可得 2 星，满心零失误 3 星`
                      : "保住 ≥2 心可得 2 星，满心零失误 3 星"}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  {resultModal.coinsEarned > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF2D6] px-2.5 py-0.5 text-xs font-extrabold text-[#C46A10]">
                      <CoinIcon className="h-3.5 w-3.5" />
                      <span>+{resultModal.coinsEarned} 金币</span>
                    </span>
                  )}
                  {resultModal.xpEarned > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4FF] px-2.5 py-0.5 text-xs font-extrabold text-[#1E5B94]">
                      <span>✨ +{resultModal.xpEarned} 星光经验</span>
                    </span>
                  )}
                  {resultModal.leveledUp && resultModal.newLevel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EE] px-2.5 py-0.5 text-xs font-black text-[#1E7A48]">
                      <span>🎉 升级 Lv.{resultModal.newLevel}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-3xl leading-none">
                  {resultModal.kind === "rebuttal"
                    ? "⚖️"
                    : resultModal.kind === "bee"
                      ? activeAgeTier === "fairytale"
                        ? "🐝"
                        : "🧭"
                      : "⚔️"}
                </div>
                <h2 className="font-game-display mt-1.5 text-[22px] font-black text-[#2C221E]">
                  {resultModal.hitsCount === 0
                    ? resultModal.kind === "bee"
                      ? "差一点点，再来一局！"
                      : "先歇口气，再来反击！"
                    : "就差一点点，再来一局！"}
                </h2>
                <p className="mt-1 text-xs font-bold text-[#7A685E]">
                  {resultModal.wrongWords.some((w) => w.reason !== "timeout")
                    ? "记住这几个卡壳词就能赢"
                    : (resultModal.timeoutCount ?? 0) > 0
                      ? "本局是被蓄力超时击倒，读快一点就能赢！"
                      : "再试一次，稳稳拿下这一关！"}
                </p>
                {resultModal.xpEarned > 0 && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#EAF4FF] px-2.5 py-0.5 text-xs font-extrabold text-[#1E5B94]">
                    <span>✨ +{resultModal.xpEarned} 星光经验</span>
                  </div>
                )}
              </div>
            )}

            {/* 仅在失利时展示未真正攻克的错词/超时词闪卡 */}
            {!resultModal.cleared && resultModal.wrongWords.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-[#EFE3D0] pt-4 text-left">
                <div className="flex flex-wrap justify-center gap-2">
                  {resultModal.wrongWords.map((w) => (
                    <button
                      key={w.word}
                      type="button"
                      onClick={() => speak(w.word, "en-US")}
                      className="kid-option-btn flex items-center gap-2 px-4 py-2.5 text-base font-extrabold"
                    >
                      <span className="text-sm">🔊</span>
                      <span className="text-[17px] font-black text-[#2C221E]">{w.word}</span>
                      <span className="text-[#C7B59B]">·</span>
                      <span className="text-sm font-bold text-[#7A685E]">
                        {w.meaning.split(/[；;]/)[0]?.trim() || w.meaning}
                      </span>
                      {w.reason === "timeout" && (
                        <span className="rounded bg-[#FFF2D6] px-1.5 py-0.5 text-[10px] font-black text-[#B86814]">
                          ⏱ 超时
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 通关收获：新语灵 + 被动对比 / 默认展开本关英文原文 */}
            {resultModal.cleared &&
              (resultModal.newlyCapturedSpirit || resultModal.capturedSpirit) &&
              (() => {
                const spirit =
                  resultModal.newlyCapturedSpirit ?? resultModal.capturedSpirit!;
                const isNew = Boolean(resultModal.newlyCapturedSpirit);
                const isActive = petSpecies === spirit.key;
                const spiritPassive = getPetPassive(spirit.key);
                return (
                  <div className="mt-4 space-y-2 border-t border-[#EFE3D0] pt-4 text-left">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[#F0DFC4] bg-[#FFF2D6] p-1">
                        {spirit.artImage ? (
                          <SafeArtImage
                            src={withBasePath(spirit.artImage)}
                            alt={spirit.name}
                            className="h-full w-full object-contain"
                            fallbackEmoji={spirit.emoji}
                            fallbackClassName="grid h-full w-full place-items-center text-2xl"
                          />
                        ) : (
                          <span className="text-2xl">{spirit.emoji}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-[#C46A10]">
                          {isNew ? "✨ 收编新伙伴" : "🐾 伙伴羁绊"}
                        </div>
                        <div className="truncate text-sm font-black text-[#2C221E]">
                          {spirit.name}
                        </div>
                        <div className="truncate text-[11px] font-bold text-[#1E7A48]">
                          ⚡ {spiritPassive.label}
                        </div>
                      </div>
                      {isActive ? (
                        <span className="shrink-0 text-xs font-extrabold text-[#1E7A48]">
                          ✓ 出战中
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={deployingSpirit}
                          onClick={() => handleDeployCapturedSpirit(spirit)}
                          className="kid-btn-secondary shrink-0 px-3 py-1.5 text-xs font-black disabled:opacity-50"
                        >
                          {deployingSpirit ? "切换中…" : "派遣出战"}
                        </button>
                      )}
                    </div>
                    {!isActive && (
                      <div className="rounded-xl bg-[#FAF3E8] px-3 py-1.5 text-[11px] font-bold text-[#7A685E]">
                        当前出战：{petSpeciesDef(petSpecies).name}（{activePetPassive.label}）
                      </div>
                    )}
                  </div>
                );
              })()}

            {(resultModal.kind === "bee" || resultModal.kind === "rebuttal") &&
              resultModal.cleared &&
              resultStoryLines.length > 0 && (
              <div className="mt-4 border-t border-[#EFE3D0] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowStoryReview((v) => !v)}
                    className="text-xs font-extrabold text-[#1E5B94] hover:underline"
                  >
                    {showStoryReview
                      ? "收起本关原文 ▴"
                      : resultModal.kind === "rebuttal"
                        ? "⚖️ 查看本关反驳金句 ▾"
                        : "📖 查看本关英文原文 ▾"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playingStory ? stopStoryPlayback() : startStoryPlayback(ttsMode)
                    }
                    className="rounded-xl bg-[#EAF6EE] px-3 py-1.5 text-xs font-extrabold text-[#1E7A48]"
                  >
                    {playingStory ? "⏸ 暂停朗读" : "🔊 听英文朗读"}
                  </button>
                </div>

                {showStoryReview && (
                  <div className="mt-2.5 space-y-2 text-left">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        aria-pressed={ttsMode === "bilingual"}
                        onClick={() => {
                          setTtsMode("bilingual");
                          setPeekedStoryLines([]);
                          if (playingStory) startStoryPlayback("bilingual");
                        }}
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${
                          ttsMode === "bilingual" ? "bg-[#FFB84D] text-white" : "bg-[#F3E9D8] text-[#7A685E]"
                        }`}
                      >
                        双语
                      </button>
                      <button
                        type="button"
                        aria-pressed={ttsMode === "en"}
                        onClick={() => {
                          setTtsMode("en");
                          setPeekedStoryLines([]);
                          if (playingStory) startStoryPlayback("en");
                        }}
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${
                          ttsMode === "en" ? "bg-[#38BDF8] text-white" : "bg-[#F3E9D8] text-[#7A685E]"
                        }`}
                      >
                        英文
                      </button>
                    </div>
                    {resultStoryLines.map((b, idx) => {
                      const peeked = peekedStoryLines.includes(idx);
                      const showZh = shouldShowStoryLineZh(ttsMode, peeked);
                      return (
                        <div
                          key={idx}
                          className={`rounded-xl px-3 py-2 text-left text-xs transition ${
                            activeLineIdx === idx
                              ? "bg-[#FFF2D6] ring-1 ring-[#F3B352]"
                              : "bg-[#F7EFE2] hover:bg-[#EFE4D2]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => speak(b.en, "en-US")}
                            className="block w-full text-left font-extrabold text-[#2C221E]"
                          >
                            {b.en}
                          </button>
                          <div className="mt-1 flex items-center justify-between gap-2 font-medium text-[#7A685E]">
                            {showZh ? (
                              <span>{b.zh}</span>
                            ) : (
                              <span className="text-[11px] text-[#9A8578]">纯英阅读中</span>
                            )}
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-black text-[#B86814]">
                                {showZh ? `${b.targetWord} · ${b.meaning}` : b.targetWord}
                              </span>
                              {ttsMode === "en" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPeekedStoryLines((prev) =>
                                      prev.includes(idx)
                                        ? prev.filter((i) => i !== idx)
                                        : [...prev, idx],
                                    )
                                  }
                                  className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-black text-[#1E5B94] hover:bg-white"
                                >
                                  {peeked ? "收起译文" : "译"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            </div>

            <div className="shrink-0 space-y-2 border-t border-[#EFE3D0] bg-[#FFFBF2] px-5 py-3.5">
            {shouldShowEyeCareReminder({
              limitMinutes: settings.eyeCareMinutes,
              todayStudySeconds,
              snoozedMinutes: eyeCareSnoozedMinutes,
            }) && (
              <div
                data-eyecare-reminder="true"
                className="rounded-2xl border border-[#BCE5CB] bg-[#EAF6EE] p-3 text-left"
              >
                <div className="text-xs font-black text-[#1E7A48]">
                  👀 护眼休息提醒 · 今日已学习约 {Math.max(1, Math.round(todayStudySeconds / 60))} 分钟
                </div>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-[#356348]">
                  已达家长设定的 {settings.eyeCareMinutes} 分钟护眼时长，建议站起来远眺放松眼睛哦。
                </p>

                {!eyeCareChallengeOpen ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={returnToWorld}
                      className="rounded-xl bg-[#1E7A48] px-3 py-1.5 text-[11px] font-black text-white active:scale-95"
                    >
                      休息一下，回庭院
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEyeCareChallenge(generateParentMathChallenge());
                        setEyeCareAnswerInput("");
                        setEyeCareChallengeError("");
                        setEyeCareChallengeOpen(true);
                      }}
                      className="rounded-xl border border-[#8FD4A9] bg-white px-3 py-1.5 text-[11px] font-black text-[#1E7A48]"
                    >
                      家长验证延时 +10 分钟
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 space-y-1.5 rounded-xl bg-white p-2.5">
                    <div className="text-[11px] font-black text-[#2C221E]">
                      家长算术验证：{eyeCareChallenge?.prompt}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={eyeCareAnswerInput}
                        onChange={(e) => setEyeCareAnswerInput(e.target.value)}
                        placeholder="输入答案"
                        aria-label="家长护眼验证答案"
                        className="w-24 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs font-black text-[#2C221E] outline-none focus:border-[#1E7A48]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            eyeCareChallenge &&
                            verifyParentMathAnswer(eyeCareAnswerInput, eyeCareChallenge.answer)
                          ) {
                            const nextSnooze = addEyeCareSnoozeMinutes(10);
                            setEyeCareSnoozedMinutes(nextSnooze);
                            setEyeCareChallengeOpen(false);
                            setEyeCareChallengeError("");
                          } else {
                            setEyeCareChallengeError("答案不正确，请重新计算");
                          }
                        }}
                        className="rounded-lg bg-[#1E7A48] px-3 py-1 text-[11px] font-black text-white"
                      >
                        确认延时
                      </button>
                    </div>
                    {eyeCareChallengeError && (
                      <div className="text-[11px] font-bold text-[#C23B2B]">
                        {eyeCareChallengeError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {resultModal.cleared && resultModal.stageId !== DAILY_TRIAL_NODE_KEY && (
              <button
                type="button"
                disabled={trialLoading}
                data-daily-trial-cta="result"
                onClick={() => {
                  stopStoryPlayback();
                  void launchDailyTrial();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#C3DFF7] bg-[#F2F8FF] px-3 py-2 text-left transition hover:bg-[#E4F1FF] active:scale-[0.99] disabled:opacity-50"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-black text-[#1E5B94]">
                    ✨ 今日词灵试炼 · {activeCourseTitle}
                  </div>
                  <div className="truncate text-[10px] font-medium text-[#4F6D8A]">
                    从当前教材大词库智能抽词（含 FSRS 到期复习）· 今日 {todayTrialCount} 轮
                  </div>
                </div>
                <span className="shrink-0 rounded-xl bg-[#1E5B94] px-2.5 py-1 text-[11px] font-black text-white">
                  {trialLoading ? "组卷中…" : "开练 →"}
                </span>
              </button>
            )}
            <div className="flex gap-2.5">
              {!resultModal.cleared ? (
                <>
                  <button
                    type="button"
                    onClick={returnToWorld}
                    className="kid-btn-secondary px-4 py-3 text-xs font-black"
                  >
                    返回庭院
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopStoryPlayback();
                      if (resultModal.stageId === DAILY_TRIAL_NODE_KEY) {
                        void launchDailyTrial();
                        return;
                      }
                      if (isChapterTwoTopicNode(resultModal.stageId)) {
                        const slug = resultModal.stageId.slice(CHAPTER_TWO_NODE_PREFIX.length);
                        const matchedUnit = chapter2Units.find((u) => u.topicSlug === slug);
                        if (matchedUnit) {
                          void launchChapterTwoUnit(matchedUnit);
                          return;
                        }
                      }
                      const target = resultModal.kind;
                      const stageToRetry = resultModal.stageId;
                      setResultModal(null);
                      setBeeState(null);
                      setNagState(null);
                      setRebuttalState(null);
                      setRebuttalVerdict(null);
                      setJustInscribed(null);
                      setBeeChargePct(0);
                      setBeeGracePct(100);
                      setLiveBattleCoins(0);
                      setPickedTileIds([]);
                      bridgeRef.current?.toPhaser.emit("start-scene", {
                        scene: target,
                        stageId: stageToRetry,
                        ageTier: activeAgeTier,
                        courseCode: currentCourseCode,
                        petName,
                        weakWords,
                      });
                    }}
                    className="kid-btn-primary flex-1 py-3 text-sm font-black"
                  >
                    再来一局
                  </button>
                </>
              ) : resultModal.stageId === DAILY_TRIAL_NODE_KEY ? (
                <>
                  <button
                    type="button"
                    onClick={returnToWorld}
                    className="kid-btn-secondary px-4 py-3 text-xs font-black"
                  >
                    回庭院
                  </button>
                  <button
                    type="button"
                    disabled={trialLoading}
                    onClick={() => {
                      stopStoryPlayback();
                      void launchDailyTrial();
                    }}
                    className="kid-btn-primary flex-1 py-3 text-sm font-black disabled:opacity-50"
                  >
                    {trialLoading ? "组卷中…" : "🎲 再来一轮新词"}
                  </button>
                </>
              ) : isChapterTwoTopicNode(resultModal.stageId) ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      returnToWorld();
                      setChapterDrawerOpen(true);
                    }}
                    className="kid-btn-secondary px-4 py-3 text-xs font-black"
                  >
                    切换专题
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(chapter2LaunchingSlug)}
                    onClick={() => {
                      stopStoryPlayback();
                      const slug = resultModal.stageId.slice(CHAPTER_TWO_NODE_PREFIX.length);
                      const matchedUnit = chapter2Units.find((u) => u.topicSlug === slug);
                      if (matchedUnit) {
                        void launchChapterTwoUnit(matchedUnit);
                      } else {
                        returnToWorld();
                      }
                    }}
                    className="kid-btn-primary flex-1 py-3 text-sm font-black disabled:opacity-50"
                  >
                    {chapter2LaunchingSlug ? "组卷中…" : "✦ 再练本专题新词"}
                  </button>
                </>
              ) : campaign.currentStage && campaign.currentStage.key !== resultModal.stageId ? (
                <>
                  <button
                    type="button"
                    onClick={returnToWorld}
                    className="kid-btn-secondary px-4 py-3 text-xs font-black"
                  >
                    回庭院
                  </button>
                  <button
                    type="button"
                    onClick={() => launchStage(campaign.currentStage!)}
                    className="kid-btn-primary flex-1 py-3 text-sm font-black"
                  >
                    下一关 ▸
                  </button>
                </>
              ) : resultModal.kind === "bee" && coins >= 60 ? (
                <>
                  <button
                    type="button"
                    onClick={returnToWorld}
                    className="kid-btn-secondary px-4 py-3 text-xs font-black"
                  >
                    回庭院
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      returnToWorld();
                      setWardrobeTab("blindbox");
                      setWardrobeOpen(true);
                    }}
                    className="kid-btn-primary flex-1 py-3 text-sm font-black"
                  >
                    🎁 去拆盲盒
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      stopStoryPlayback();
                      const target = resultModal.kind;
                      const stageToRetry = resultModal.stageId;
                      setResultModal(null);
                      setBeeState(null);
                      setNagState(null);
                      setRebuttalState(null);
                      setRebuttalVerdict(null);
                      setJustInscribed(null);
                      setBeeChargePct(0);
                      setBeeGracePct(100);
                      setLiveBattleCoins(0);
                      setPickedTileIds([]);
                      bridgeRef.current?.toPhaser.emit("start-scene", {
                        scene: target,
                        stageId: stageToRetry,
                        ageTier: activeAgeTier,
                        courseCode: currentCourseCode,
                        petName,
                        weakWords,
                      });
                    }}
                    className="kid-btn-secondary px-4 py-3 text-xs font-black"
                  >
                    再玩一次
                  </button>
                  <button
                    type="button"
                    onClick={returnToWorld}
                    className="kid-btn-primary flex-1 py-3 text-sm font-black"
                  >
                    返回庭院
                  </button>
                </>
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      {/* 8.5 战斗内暂停菜单（绘本暖卡） */}
      {pauseOpen && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setBattlePaused(false)}
        >
          <div
            className="kid-card animate-pop w-full max-w-xs space-y-2.5 rounded-[28px] p-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-game-display text-xl font-black text-[#2C221E]">暂停一下</h3>
            <p className="text-xs font-bold text-[#7A685E]">休息好了随时继续冒险</p>
            <button
              type="button"
              onClick={() => setBattlePaused(false)}
              className="kid-btn-primary w-full py-3 text-sm font-black"
            >
              ▶ 继续冒险
            </button>
            <button
              type="button"
              onClick={returnToWorld}
              className="kid-btn-secondary w-full py-2.5 text-xs font-black"
            >
              返回庭院
            </button>
            <button
              type="button"
              onClick={handleReturnToTitle}
              className="w-full py-1.5 text-xs font-bold text-[#8B766A] hover:text-[#2C221E]"
            >
              回到首页
            </button>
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
        activeAgeTier={activeAgeTier}
        onChangeAgeMode={updateAgeMode}
        onReturnToTitle={screenMode === "playing" ? handleReturnToTitle : undefined}
      />

      {/* 10. 星语世界大地图（序幕通关后解锁） */}
      {overworldOpen && overworldUnlocked && (
        <WorldOverworldOverlay
          campaign={campaign}
          activeAgeTier={activeAgeTier}
          courseCode={currentCourseCode}
          courseTitle={activeCourseTitle}
          todayTrialCount={todayTrialCount}
          chapter2Units={chapter2Units}
          chapter2LaunchingSlug={chapter2LaunchingSlug}
          petSpecies={petSpecies}
          unlockedSpecies={unlockedSpecies}
          weakWords={weakWords}
          onClose={() => setOverworldOpen(false)}
          onEnterLocalMap={handleEnterLocalMapZone}
          onDirectBattle={launchStage}
          onStartRevenge={launchRevengeBattle}
          onStartDailyTrial={() => void launchDailyTrial()}
          onLaunchChapterTwoUnit={(u) => void launchChapterTwoUnit(u)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}
      {/* 11. 庭院搜集单词跟读挑战弹窗 */}
      {activeShardPrompt && (
        <ShardReadAloudModal
          key={activeShardPrompt.shardId}
          word={activeShardPrompt.word}
          meaning={activeShardPrompt.meaning}
          onSuccess={handleShardReadSuccess}
          onCancel={handleShardReadCancel}
        />
      )}
      {/* 12. 语灵英文起名 / 改名弹窗 */}
      <PetNameModal
        open={petNameModalOpen || needsEnglishPetName}
        initialName={petName}
        species={petSpecies}
        required={!isValidEnglishPetName(petName)}
        onSaved={(nextName) => {
          petNameRef.current = nextName;
          setPetName(nextName);
          setPetNamePromptDismissed(true);
          setPetNameModalOpen(false);
          bridgeRef.current?.toPhaser.emit("update-pet-name", { petName: nextName });
          showToast(`✨ 已为语灵取名 ${nextName}！`);
          router.refresh();
        }}
        onClose={() => {
          setPetNamePromptDismissed(true);
          setPetNameModalOpen(false);
        }}
      />
    </div>
  );
}
