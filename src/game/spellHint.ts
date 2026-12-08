// 纯领域层：拼写题「💡 提示」自动填字与字母池禁用状态协调（无 React / Phaser 依赖）

import type { SpellTile } from "./campaign";

export type ReconcileSpellParams = {
  targetWord: string;
  spellHoles: number[];
  spellTiles: SpellTile[];
  autoFilledIndices: number[];
  pickedTileIds: number[];
};

export type ReconcileSpellResult = {
  remainingHoles: number[];
  autoFilledTileIds: number[];
  sanitizedPickedTileIds: number[];
};

/**
 * 按字母多重集语义计算被提示消耗的字母块 ID，并同步裁剪玩家已选序列，
 * 确保提示自动填入的字母在字母池中立即禁用且不误删同字母其他块。
 */
export function reconcileSpellSelection(params: ReconcileSpellParams): ReconcileSpellResult {
  const { targetWord, spellHoles, spellTiles, autoFilledIndices, pickedTileIds } = params;
  const autoSet = new Set(autoFilledIndices);
  const remainingHoles = spellHoles.filter((idx) => !autoSet.has(idx));

  const pickedSet = new Set(pickedTileIds);
  const consumedTileIds = new Set<number>();
  const autoFilledTileIds: number[] = [];

  for (const idx of autoFilledIndices) {
    const ch = targetWord[idx]?.toLowerCase();
    if (!ch) continue;

    // 优先占用未被玩家手动点选的同字符块，避免打断玩家已选进度
    let matched = spellTiles.find(
      (t) =>
        t.ch.toLowerCase() === ch &&
        !consumedTileIds.has(t.id) &&
        !pickedSet.has(t.id),
    );

    if (!matched) {
      matched = spellTiles.find(
        (t) => t.ch.toLowerCase() === ch && !consumedTileIds.has(t.id),
      );
    }

    if (matched) {
      consumedTileIds.add(matched.id);
      autoFilledTileIds.push(matched.id);
    }
  }

  const sanitizedPickedTileIds = pickedTileIds
    .filter((id) => !consumedTileIds.has(id))
    .slice(0, remainingHoles.length);

  return {
    remainingHoles,
    autoFilledTileIds,
    sanitizedPickedTileIds,
  };
}

/** 用当前手动选择与保留空位构造提交给战斗场景的完整拼写单词 */
export function buildSubmittedSpellWord(
  targetWord: string,
  remainingHoles: number[],
  spellTiles: SpellTile[],
  pickedTileIds: number[],
): string {
  const chars = targetWord.split("");
  remainingHoles.forEach((holeIdx, k) => {
    const tile = spellTiles.find((t) => t.id === pickedTileIds[k]);
    if (tile) chars[holeIdx] = tile.ch;
  });
  return chars.join("");
}

/** 按单词长度自适应拼写字母槽尺寸，确保长词（>=10 字母）单行完整展示不折行 */
export function getSpellSlotSizing(wordLength: number): {
  slotClass: string;
  rowClass: string;
} {
  if (wordLength >= 12) {
    return {
      slotClass: "h-7 w-6 rounded-lg text-xs",
      rowClass: "flex flex-nowrap items-center justify-center gap-0.5",
    };
  }
  if (wordLength >= 10) {
    return {
      slotClass: "h-8 w-7 rounded-lg text-sm",
      rowClass: "flex flex-nowrap items-center justify-center gap-1",
    };
  }
  return {
    slotClass: "h-9 w-8 rounded-xl text-base",
    rowClass: "flex flex-wrap items-center justify-center gap-1.5",
  };
}

export type FindKeyboardSpellTileParams = {
  key: string;
  spellTiles: SpellTile[];
  autoFilledTileIds: number[];
  pickedTileIds: number[];
};

/** 根据键盘按键（a-z）在字母池中找出首个未禁用且未被选中的同字符字母块 */
export function findKeyboardSpellTile(
  params: FindKeyboardSpellTileParams,
): SpellTile | null {
  const { key, spellTiles, autoFilledTileIds, pickedTileIds } = params;
  if (!/^[a-z]$/i.test(key)) return null;
  const target = key.toLowerCase();
  const autoSet = new Set(autoFilledTileIds);
  const pickedSet = new Set(pickedTileIds);
  return (
    spellTiles.find(
      (t) =>
        t.ch.toLowerCase() === target &&
        !autoSet.has(t.id) &&
        !pickedSet.has(t.id),
    ) ?? null
  );
}

/** 判断事件源是否为文本输入控件，避免键盘拼写监听拦截弹窗打字 */
export function isTextInputTarget(
  target: { tagName?: string; isContentEditable?: boolean } | null | undefined,
): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = (target.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}
