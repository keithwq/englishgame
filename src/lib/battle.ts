// 关卡战斗规则：生命值 / 星级 / 宠物出战技能
// 服务端与客户端共用同一套规则，保证结算与表现一致。

import { PET_SPECIES } from "./constants";

export const BASE_HEARTS = 3;

export type BattleSkill = { key: string; name: string; desc: string; icon: string };

export type BattlePet = {
  emoji: string;
  name: string;
  level: number;
  extraHearts: number; // 额外生命
  shield: number; // 护盾次数：挡下一次失误
  hint: number; // 灵光提示：显示当前单词
  hints: number; // 兼容旧组件（hint 的别名）
  slow: number; // 时缓：本词限时 +8 秒
  skills: BattleSkill[];
};

type PetInput = { species: string; name: string; level: number; mood?: number };

/** 宠物随等级解锁战斗技能，等级越高出战越强 */
export function petBattleKit(pet: PetInput): BattlePet {
  const species = PET_SPECIES.find((s) => s.key === pet.species) ?? PET_SPECIES[0];
  const extraHearts = pet.level >= 4 ? 1 : 0;
  const shield = 1;
  const hint = (pet.level >= 3 ? 1 : 0) + ((pet.mood ?? 0) >= 80 ? 1 : 0);
  const slow = pet.level >= 5 ? 1 : 0;

  const skills: BattleSkill[] = [
    { key: "companion", name: "出战陪伴", desc: "陪你一起闯关", icon: "🐾" },
    { key: "shield", name: "守护护盾", desc: "挡下一次失误", icon: "🛡️" },
  ];
  if (hint > 0) skills.push({ key: "hint", name: "灵光提示", desc: "显示当前单词", icon: "💡" });
  if (slow > 0) skills.push({ key: "slow", name: "时缓", desc: "本词限时 +8 秒", icon: "⏳" });
  if (extraHearts > 0) skills.push({ key: "hearts", name: "额外生命", desc: "本局多 1 颗心", icon: "❤️" });

  return {
    emoji: species.emoji, name: pet.name, level: pet.level,
    extraHearts, shield, hint, hints: hint, slow, skills,
  };
}

export function maxHeartsFor(pet: Pick<BattlePet, "extraHearts">) {
  return BASE_HEARTS + (pet.extraHearts ?? 0);
}

/** 星级：按通关时剩余生命评定 */
export function starsFor(heartsLeft: number, heartsMax: number, cleared: boolean): number {
  if (!cleared || heartsLeft <= 0) return 0;
  if (heartsLeft >= heartsMax) return 3;
  if (heartsLeft >= heartsMax - 1) return 2;
  return 1;
}

/** 通关奖励：星越多，XP / 金币 / 宠物经验越高 */
export function battleRewards(correct: number, stars: number, cleared: boolean) {
  if (!cleared) {
    return { xp: correct * 3, coins: 0, petExp: 5 };
  }
  return {
    xp: correct * 8 + stars * 15,
    coins: correct * 2 + stars * 5,
    petExp: 15 + stars * 10,
  };
}

/** 宠物升级计算（与 gamification.petExpForLevel 保持一致） */
export function petExpForLevel(level: number): number {
  return 100 * level;
}

export function applyPetExp(level: number, exp: number, gain: number) {
  let newLevel = level;
  let newExp = exp + gain;
  while (newExp >= petExpForLevel(newLevel)) {
    newExp -= petExpForLevel(newLevel);
    newLevel++;
  }
  return { level: newLevel, exp: newExp, leveledUp: newLevel > level };
}
