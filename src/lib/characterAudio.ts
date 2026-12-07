import { getGameSettings, type VoiceLanguage } from "./gameSettings";
import {
  getVoiceAudioUrl,
  langForSpeaker,
  playNeuralAudio,
  playVoiceSequence,
  stopSpeaking,
  type VoiceSpeakerKey,
} from "./tts";

export type CharacterSpeaker = "fox" | "bee" | "nag" | "narrator";

export function enSpeakerFor(speaker: CharacterSpeaker): VoiceSpeakerKey {
  switch (speaker) {
    case "fox":
      return "fox_en";
    case "bee":
      return "bee_en";
    case "nag":
      return "nag_en";
    default:
      return "narrator_en";
  }
}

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

const CHARACTER_LINES_EN: Record<string, Record<string, string[]>> = {
  fox: {
    cast: ["Take this!", "Starlight shine!", "Watch my starlight magic!", "Direct hit!"],
    hurt: ["Whoa, too loud!", "Ouch, that startled me!", "Whoa, I'm dizzy!"],
    happy: ["Yay! Awesome!", "Hehe, easy breezy!", "Let's keep going!"],
    dress: ["Whoa, this outfit looks awesome!", "Hehe, do I look cool?", "Geared up and ready!"],
    greet: ["Hi! Welcome back to the Starlight Courtyard!", "Who should we visit first today?"],
  },
  bee: {
    hit: ["Bzz! That starlight smells sweet!", "Bzz, maybe I'm not so mad now!", "Ooh, I kinda like you!"],
    miss: ["Bzz! Wrong magic word!", "Bzz, try thinking again!"],
    happy: ["Bzz! We're good friends now!"],
  },
  nag: {
    cast: ["Catch my nagging chatter!", "Listen to this!", "Don't run away!"],
    hit: ["Ouch! It bounced back!", "Stop, stop, I'm dizzy!", "Whoa, quit echoing me!"],
    defeat: ["Fine, take the page back, I'm out!"],
  },
};

const ZH_TO_EN_QUIP = new Map<string, string>();
for (const speakerKey of Object.keys(CHARACTER_LINES)) {
  const moodsZh = CHARACTER_LINES[speakerKey] ?? {};
  const moodsEn = CHARACTER_LINES_EN[speakerKey] ?? {};
  for (const moodKey of Object.keys(moodsZh)) {
    const arrZh = moodsZh[moodKey] ?? [];
    const arrEn = moodsEn[moodKey] ?? [];
    arrZh.forEach((zh, i) => {
      const en = arrEn[i];
      if (zh && en) {
        ZH_TO_EN_QUIP.set(`${speakerKey}:${zh}`, en);
      }
    });
  }
}

const cursorMap = new Map<string, number>();
let speechToken = 0;

/** 轮询拾取角色性格台词，避免连续两次重复同一句 */
export function pickCharacterLine(
  speaker: CharacterSpeaker,
  mood: string,
  lang?: VoiceLanguage,
): string {
  const effectiveLang = lang ?? getGameSettings().voiceLang;
  const bank =
    effectiveLang === "en"
      ? CHARACTER_LINES_EN[speaker]?.[mood] ?? CHARACTER_LINES[speaker]?.[mood]
      : CHARACTER_LINES[speaker]?.[mood];
  if (!bank || bank.length === 0) return "";
  const key = `${speaker}:${mood}`;
  const idx = cursorMap.get(key) ?? 0;
  cursorMap.set(key, (idx + 1) % bank.length);
  return bank[idx] ?? bank[0];
}

function playCharacterClip(speaker: VoiceSpeakerKey, text: string, interrupt: boolean) {
  const url = getVoiceAudioUrl(speaker, text);
  playNeuralAudio(url, {
    interrupt,
    fallback: { text, lang: langForSpeaker(speaker) },
  });
}

export function speakDialogue(
  speaker: CharacterSpeaker,
  line: { zh: string; en?: string },
  opts: { interrupt?: boolean; langOverride?: VoiceLanguage; onEnd?: () => void } = {},
): () => void {
  if (typeof window === "undefined") {
    opts.onEnd?.();
    return () => {};
  }
  const settings = getGameSettings();
  if (!settings.voiceEnabled) {
    opts.onEnd?.();
    return () => {};
  }

  const lang = opts.langOverride ?? settings.voiceLang;
  const zh = line.zh.trim();
  const en = line.en?.trim() ?? "";
  const enSpk = enSpeakerFor(speaker);

  const segments: { speaker: VoiceSpeakerKey; text: string }[] = [];
  if (lang === "en") {
    if (en) segments.push({ speaker: enSpk, text: en });
    else if (zh) segments.push({ speaker, text: zh });
  } else if (lang === "bilingual") {
    if (en) segments.push({ speaker: enSpk, text: en });
    if (zh) segments.push({ speaker, text: zh });
  } else {
    if (zh) segments.push({ speaker, text: zh });
    else if (en) segments.push({ speaker: enSpk, text: en });
  }

  if (segments.length === 0) {
    opts.onEnd?.();
    return () => {};
  }

  speechToken += 1;
  return playVoiceSequence(segments, {
    interrupt: opts.interrupt ?? true,
    gapMs: 160,
    onEnd: opts.onEnd,
  });
}

export function speakQuestionPrompt(
  prompt: {
    enemySpeaker: CharacterSpeaker;
    dialogueZh: string;
    dialogueEn?: string;
    narrationZh?: string;
    narrationEn?: string;
  },
  opts: { interrupt?: boolean; langOverride?: VoiceLanguage; onEnd?: () => void } = {},
): () => void {
  if (typeof window === "undefined") {
    opts.onEnd?.();
    return () => {};
  }
  const settings = getGameSettings();
  if (!settings.voiceEnabled) {
    opts.onEnd?.();
    return () => {};
  }

  const lang = opts.langOverride ?? settings.voiceLang;
  const dZh = prompt.dialogueZh.trim();
  const dEn = prompt.dialogueEn?.trim() ?? "";
  const nZh = prompt.narrationZh?.trim() ?? "";
  const nEn = prompt.narrationEn?.trim() ?? "";
  const enemyEn = enSpeakerFor(prompt.enemySpeaker);

  const segments: { speaker: VoiceSpeakerKey; text: string }[] = [];
  if (lang === "en") {
    if (dEn || dZh) {
      segments.push({ speaker: dEn ? enemyEn : prompt.enemySpeaker, text: dEn || dZh });
    }
    if (nEn) {
      segments.push({ speaker: "narrator_en", text: nEn });
    } else if (nZh) {
      segments.push({ speaker: "narrator", text: nZh });
    }
  } else if (lang === "bilingual") {
    if (nZh || nEn) {
      if (dEn) segments.push({ speaker: enemyEn, text: dEn });
      else if (dZh) segments.push({ speaker: prompt.enemySpeaker, text: dZh });
      if (nZh) segments.push({ speaker: "narrator", text: nZh });
      else if (nEn) segments.push({ speaker: "narrator_en", text: nEn });
    } else {
      if (dEn) segments.push({ speaker: enemyEn, text: dEn });
      if (dZh) segments.push({ speaker: prompt.enemySpeaker, text: dZh });
    }
  } else {
    if (dZh) segments.push({ speaker: prompt.enemySpeaker, text: dZh });
    else if (dEn) segments.push({ speaker: enemyEn, text: dEn });
    if (nZh) segments.push({ speaker: "narrator", text: nZh });
    else if (nEn) segments.push({ speaker: "narrator_en", text: nEn });
  }

  if (segments.length === 0) {
    opts.onEnd?.();
    return () => {};
  }

  speechToken += 1;
  return playVoiceSequence(segments, {
    interrupt: opts.interrupt ?? true,
    gapMs: 180,
    onEnd: opts.onEnd,
  });
}

export function speakCharacterLine(
  speaker: CharacterSpeaker,
  text: string,
  opts: { interrupt?: boolean } = {},
) {
  const clean = text.trim();
  const settings = getGameSettings();
  if (!clean || !settings.voiceEnabled) return;
  if (typeof window === "undefined") return;

  const { interrupt = true } = opts;
  speechToken += 1;
  if (settings.voiceLang === "en") {
    const mappedEn = ZH_TO_EN_QUIP.get(`${speaker}:${clean}`);
    if (mappedEn) {
      playCharacterClip(enSpeakerFor(speaker), mappedEn, interrupt);
      return;
    }
    if (/^[A-Za-z0-9\s.,!?'";:\-—]+$/.test(clean)) {
      playCharacterClip(enSpeakerFor(speaker), clean, interrupt);
      return;
    }
  }
  playCharacterClip(speaker, clean, interrupt);
}

/** 先播放高自然度美音英文词句，完成后紧接对应角色神经网络反应（支持中/英/双语反应） */
export function speakEnglishThenReaction(
  enText: string,
  reactionSpeaker: CharacterSpeaker,
  reactionLine: string | { zh: string; en?: string },
) {
  if (typeof window === "undefined") return;
  const cleanEn = enText.trim();
  const reactionObj =
    typeof reactionLine === "string"
      ? { zh: reactionLine.trim(), en: ZH_TO_EN_QUIP.get(`${reactionSpeaker}:${reactionLine.trim()}`) }
      : { zh: reactionLine.zh.trim(), en: reactionLine.en?.trim() };
  if (!cleanEn) return;

  const myToken = ++speechToken;
  stopSpeaking();

  const triggerReaction = () => {
    const settings = getGameSettings();
    if (myToken !== speechToken || !settings.voiceEnabled) return;
    const mappedEn =
      reactionObj.en || ZH_TO_EN_QUIP.get(`${reactionSpeaker}:${reactionObj.zh}`);
    if (settings.voiceLang === "en" && mappedEn) {
      playCharacterClip(enSpeakerFor(reactionSpeaker), mappedEn, false);
      return;
    }
    if (reactionObj.zh) {
      playCharacterClip(reactionSpeaker, reactionObj.zh, false);
    } else if (mappedEn) {
      playCharacterClip(enSpeakerFor(reactionSpeaker), mappedEn, false);
    }
  };

  const enUrl = getVoiceAudioUrl("en", cleanEn);
  playNeuralAudio(enUrl, {
    interrupt: false,
    fallback: { text: cleanEn, lang: "en-US" },
    onEnd: triggerReaction,
    onError: triggerReaction,
  });
}
