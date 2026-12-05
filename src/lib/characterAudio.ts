import { getGameSettings } from "./gameSettings";
import {
  getVoiceAudioUrl,
  playNeuralAudio,
  speakWithBrowserFallback,
  stopSpeaking,
  type VoiceSpeakerKey,
} from "./tts";

export type CharacterSpeaker = "fox" | "bee" | "nag" | "narrator";

type FallbackVoiceProfile = {
  pitch: number;
  rate: number;
};

const FALLBACK_PROFILES: Record<CharacterSpeaker, FallbackVoiceProfile> = {
  fox: { pitch: 1.32, rate: 1.12 },
  bee: { pitch: 1.48, rate: 1.18 },
  nag: { pitch: 0.82, rate: 1.06 },
  narrator: { pitch: 1.0, rate: 1.02 },
};

const CHARACTER_LINES: Record<string, Record<string, string[]>> = {
  fox: {
    cast: ["看招！", "星光闪耀！", "看我的星光魔法！", "咻——命中！"],
    hurt: ["呜哇，好吵！", "哎呀，差点中招！", "哇啊，头有点晕！"],
    happy: ["耶！太棒啦！", "嘻嘻，轻轻松松！", "走吧，继续冒险！"],
    dress: ["哇，这身装扮超帅！", "嘿嘿，我好看吗？", "换上新装备出发！"],
    greet: ["嗨！欢迎回到星光庭院！", "今天想先找谁玩呀？"],
  },
  bee: {
    hit: ["嗡呀！好香的星光！", "嗡嗡，好像没那么生气了！", "咦，有点喜欢你了！"],
    miss: ["嗡哼！不是这个词啦！", "嗡嗡，再想想看！"],
    happy: ["嗡嗡！我们是好朋友啦！"],
  },
  nag: {
    cast: ["接我一记碎碎念！", "快听我唠叨！", "别想跑！"],
    hit: ["哎哟！弹回来了！", "停停停，头好晕！", "哇呀，别念我啦！"],
    defeat: ["呜呜，书页还你，我先撤啦！"],
  },
};

const cursorMap = new Map<string, number>();
let speechToken = 0;

/** 轮询拾取角色性格台词，避免连续两次重复同一句 */
export function pickCharacterLine(speaker: CharacterSpeaker, mood: string): string {
  const bank = CHARACTER_LINES[speaker]?.[mood];
  if (!bank || bank.length === 0) return "";
  const key = `${speaker}:${mood}`;
  const idx = cursorMap.get(key) ?? 0;
  cursorMap.set(key, (idx + 1) % bank.length);
  return bank[idx] ?? bank[0];
}

function playCharacterClip(speaker: CharacterSpeaker, text: string, interrupt: boolean) {
  const url = getVoiceAudioUrl(speaker as VoiceSpeakerKey, text);
  const profile = FALLBACK_PROFILES[speaker] ?? FALLBACK_PROFILES.narrator;
  playNeuralAudio(url, {
    interrupt,
    onError: () =>
      speakWithBrowserFallback(text, "zh-CN", {
        pitch: profile.pitch,
        rate: profile.rate,
      }),
  });
}

export function speakCharacterLine(
  speaker: CharacterSpeaker,
  text: string,
  opts: { interrupt?: boolean } = {},
) {
  const clean = text.trim();
  if (!clean || !getGameSettings().voiceEnabled) return;
  if (typeof window === "undefined") return;

  const { interrupt = true } = opts;
  speechToken += 1;
  playCharacterClip(speaker, clean, interrupt);
}

/** 先播放高自然度美音英文词句，完成后紧接对应角色神经网络中文反应 */
export function speakEnglishThenReaction(
  enText: string,
  reactionSpeaker: CharacterSpeaker,
  reactionText: string,
) {
  if (typeof window === "undefined") return;
  const cleanEn = enText.trim();
  const cleanZh = reactionText.trim();
  if (!cleanEn) return;

  const myToken = ++speechToken;
  stopSpeaking();

  const triggerReaction = () => {
    if (myToken !== speechToken || !getGameSettings().voiceEnabled || !cleanZh) return;
    playCharacterClip(reactionSpeaker, cleanZh, false);
  };

  const enUrl = getVoiceAudioUrl("en", cleanEn);
  playNeuralAudio(enUrl, {
    interrupt: false,
    onEnd: triggerReaction,
    onError: () => {
      speakWithBrowserFallback(cleanEn, "en-US", {
        rate: 0.92,
        onDone: triggerReaction,
      });
    },
  });
}
