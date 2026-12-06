export const PET_ENGLISH_NAME_PRESETS = [
  "Lumi",
  "Milo",
  "Coco",
  "Sunny",
  "Luna",
  "Spark",
  "Pip",
  "Mochi",
] as const;

export const DEFAULT_ENGLISH_NAME_BY_SPECIES: Record<string, string> = {
  fox: "Lumi",
  dragon: "Spark",
  cat: "Milo",
};

export const ENGLISH_PET_NAME_ERROR =
  "请给语灵起一个 2–16 个字母的英文名（如 Lumi、Milo）";

export function defaultEnglishPetName(species?: string): string {
  return DEFAULT_ENGLISH_NAME_BY_SPECIES[species ?? "fox"] ?? "Lumi";
}

export function normalizeEnglishPetName(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, " ");
  if (!collapsed) return "";
  if (collapsed === collapsed.toLowerCase()) {
    return collapsed.replace(/(^|[-\s'])([a-z])/g, (_, sep: string, ch: string) => {
      return `${sep}${ch.toUpperCase()}`;
    });
  }
  return collapsed;
}

export function isValidEnglishPetName(raw: string): boolean {
  const normalized = normalizeEnglishPetName(raw);
  if (normalized.length < 2 || normalized.length > 16) return false;
  if (!/^[A-Za-z][A-Za-z '-]{1,15}$/.test(normalized)) return false;
  return /[A-Za-z]$/.test(normalized);
}
