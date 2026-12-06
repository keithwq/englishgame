#!/usr/bin/env python3
"""
Enrich data/words/{primary,middle,high,ket,pet,fce}.json with phonetic, example,
and (when available from curated seed files) exampleMeaning.

Data sources (100% local, offline, zero fabricated translations):
1. Curated entries in prisma/seed-*.ts (provides phonetic + example + exampleMeaning).
2. Local endict blocks in data/dict/*.json (provides phonetic + English example).

Does not alter word text, meaning, ordering, or word counts.
"""

from __future__ import annotations

import argparse
import glob
import json
import re
from pathlib import Path

WORDBANK_FILES = [
    ("primary", Path("data/words/primary.json")),
    ("middle", Path("data/words/middle.json")),
    ("high", Path("data/words/high.json")),
    ("ket", Path("data/words/ket.json")),
    ("pet", Path("data/words/pet.json")),
    ("fce", Path("data/words/fce.json")),
]

SEED_FILES = [
    ("primary", Path("prisma/seed-primary.ts")),
    ("middle", Path("prisma/seed-middle.ts")),
    ("ket", Path("prisma/seed-ket.ts")),
    ("pet", Path("prisma/seed-pet.ts")),
    ("fce", Path("prisma/seed-fce.ts")),
    ("toddler", Path("prisma/seed-toddler.ts")),
    ("transition", Path("prisma/seed-transition.ts")),
    ("oxford", Path("prisma/seed-oxford.ts")),
    ("nce", Path("prisma/seed-nce.ts")),
    ("ielts", Path("prisma/seed-ielts.ts")),
]

DICT_DIR = Path("data/dict")

# Matches object literals in prisma/seed-*.ts lines:
# { text: "...", meaning: "...", phonetic: "...", example: "...", exampleMeaning: "...", ... }
_FIELD_RE = re.compile(r'(\w+)\s*:\s*"((?:[^"\\]|\\.)*)"')


def _unescape_js_string(s: str) -> str:
    return (
        s.replace('\\"', '"')
        .replace("\\'", "'")
        .replace("\\n", " ")
        .replace("\\\\", "\\")
        .strip()
    )


def load_curated_seeds() -> tuple[dict[str, dict[str, dict[str, str]]], dict[str, dict[str, str]]]:
    """Return (by_course_code, shared_global) mappings from lowercase text -> curated fields."""
    by_course: dict[str, dict[str, dict[str, str]]] = {}
    shared: dict[str, dict[str, str]] = {}
    total_extracted = 0

    for code, path in SEED_FILES:
        if not path.exists():
            continue
        course_map: dict[str, dict[str, str]] = {}
        with open(path, encoding="utf-8") as fh:
            for line in fh:
                if "text:" not in line or "phonetic:" not in line:
                    continue
                fields = {m.group(1): _unescape_js_string(m.group(2)) for m in _FIELD_RE.finditer(line)}
                text = fields.get("text", "").strip()
                if not text:
                    continue
                key = text.lower()
                entry: dict[str, str] = {}
                ph = normalize_phonetic(fields.get("phonetic", ""))
                ex = clean_example(fields.get("example", ""))
                exm = fields.get("exampleMeaning", "").strip()
                if ph:
                    entry["phonetic"] = ph
                if ex:
                    entry["example"] = ex
                    if exm:
                        entry["exampleMeaning"] = exm
                if not entry:
                    continue
                total_extracted += 1
                course_map.setdefault(key, entry)
                shared.setdefault(key, entry)
        by_course[code] = course_map

    print(f"[seeds] extracted {total_extracted} curated entries across {len(by_course)} files ({len(shared)} unique)")
    return by_course, shared


def normalize_phonetic(raw: str) -> str:
    if not raw:
        return ""
    s = raw.strip()
    if "|" in s:
        parts = [p.strip() for p in s.split("|") if p.strip()]
        s = parts[0] if parts else ""
    s = s.strip("/[] \t\r\n")
    if not s:
        return ""
    # Reject control characters or replacement chars
    if any(ord(ch) < 32 or ch == "\ufffd" for ch in s):
        return ""
    return f"/{s}/"


def clean_example(raw: str) -> str:
    if not raw:
        return ""
    s = re.sub(r"\s+", " ", str(raw)).strip()
    if not s or any(ord(ch) < 32 or ch == "\ufffd" for ch in s):
        return ""
    return s


def pick_example(examples: list[str], target_word: str) -> str:
    cleaned = [clean_example(x) for x in examples]
    cleaned = [x for x in cleaned if len(x) >= 4]
    if not cleaned:
        return ""

    word_clean = re.sub(r"\s*\(.*?\)", "", target_word).strip().lower()
    word_pat = None
    if word_clean:
        word_pat = re.compile(r"\b" + re.escape(word_clean), re.IGNORECASE)

    def rank(ex: str) -> tuple[int, int, int]:
        contains = 0 if (word_pat and word_pat.search(ex)) else 1
        in_sweet_spot = 0 if 20 <= len(ex) <= 120 else 1
        # Prefer shortest sentence inside sweet spot, or closest to 60 chars
        return (contains, in_sweet_spot, len(ex))

    return min(cleaned, key=rank)


def load_dict_index() -> tuple[dict[str, tuple[int, str, list[str]]], dict[str, tuple[int, str, list[str]]]]:
    dict_idx: dict[str, tuple[int, str, list[str]]] = {}
    dict_sw: dict[str, tuple[int, str, list[str]]] = {}

    files = sorted(DICT_DIR.glob("*.json"))
    if not files:
        raise FileNotFoundError(f"No dict JSON files found in {DICT_DIR}")

    for fp in files:
        with open(fp, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                try:
                    e = json.loads(line)
                except json.JSONDecodeError:
                    continue
                w = (e.get("word") or "").strip()
                if not w:
                    continue
                ph = normalize_phonetic(e.get("phonetic") or "")
                raw_exs = e.get("examples") or []
                exs = [clean_example(x) for x in raw_exs if clean_example(x)]
                if not ph and not exs:
                    continue
                score = (2 if ph else 0) + (2 if exs else 0) + (1 if e.get("translation") else 0)

                k = w.lower()
                prev = dict_idx.get(k)
                if prev is None or score > prev[0]:
                    dict_idx[k] = (score, ph, exs)

                sw = (e.get("sw") or "").strip().lower()
                if sw:
                    prev_sw = dict_sw.get(sw)
                    if prev_sw is None or score > prev_sw[0]:
                        dict_sw[sw] = (score, ph, exs)

    print(f"[dict] indexed {len(dict_idx)} words with phonetic/examples from {len(files)} blocks")
    return dict_idx, dict_sw


def lookup_dict(
    word: str,
    dict_idx: dict[str, tuple[int, str, list[str]]],
    dict_sw: dict[str, tuple[int, str, list[str]]],
) -> tuple[str, str]:
    tl = word.strip().lower()
    if not tl:
        return "", ""

    candidates: list[str] = [tl]
    no_parens = re.sub(r"\s*\(.*?\)", "", tl).strip()
    no_trail = re.sub(r"[/,;:.!?]+$", "", no_parens).strip()
    for variant in (no_parens, no_trail):
        if variant and variant not in candidates:
            candidates.append(variant)
        if "/" in variant:
            for part in variant.split("/"):
                p = part.strip()
                if p and p not in candidates:
                    candidates.append(p)
        if "," in variant:
            for part in variant.split(","):
                p = part.strip()
                if p and p not in candidates:
                    candidates.append(p)

    best_ph = ""
    best_ex = ""

    for cand in candidates:
        rec = dict_idx.get(cand)
        if not rec:
            continue
        _, ph, exs = rec
        if ph and not best_ph:
            best_ph = ph
        if exs and not best_ex:
            best_ex = pick_example(exs, cand)
        if best_ph and best_ex:
            return best_ph, best_ex

    # Safe sw fallback only when original phrase contains hyphen, apostrophe, or space
    if any(ch in no_trail for ch in ("-", "'", " ")):
        sw_key = re.sub(r"[^a-z0-9]", "", no_trail)
        rec = dict_sw.get(sw_key)
        if rec:
            _, ph, exs = rec
            if ph and not best_ph:
                best_ph = ph
            if exs and not best_ex:
                best_ex = pick_example(exs, no_trail)

    return best_ph, best_ex


def summarize(words: list[dict]) -> tuple[int, int, int, int]:
    total = len(words)
    ph = sum(1 for w in words if (w.get("phonetic") or "").strip())
    ex = sum(1 for w in words if (w.get("example") or "").strip())
    exm = sum(1 for w in words if (w.get("exampleMeaning") or "").strip())
    return total, ph, ex, exm


def enrich_wordbanks(dry_run: bool = False) -> None:
    by_course_seed, shared_seed = load_curated_seeds()
    dict_idx, dict_sw = load_dict_index()

    grand_total = 0
    grand_before = [0, 0, 0]
    grand_after = [0, 0, 0]

    print("\n=== 词库音标与例句补全统计 ===")
    print(f"{'课程':<10} {'词数':>6} | {'补全前(音标/例句/中译)':<24} | {'补全后(音标 / 例句 / 中译)':<34}")
    print("-" * 86)

    for code, path in WORDBANK_FILES:
        with open(path, encoding="utf-8") as fh:
            items: list[dict] = json.load(fh)

        t0, ph0, ex0, exm0 = summarize(items)
        grand_total += t0
        grand_before[0] += ph0
        grand_before[1] += ex0
        grand_before[2] += exm0

        course_seeds = by_course_seed.get(code, {})
        enriched_items: list[dict] = []

        for item in items:
            text = item["text"]
            meaning = item["meaning"]
            key = text.strip().lower()

            cur_ph = normalize_phonetic(item.get("phonetic") or "")
            cur_ex = clean_example(item.get("example") or "")
            cur_exm = (item.get("exampleMeaning") or "").strip()

            seed_rec = course_seeds.get(key) or shared_seed.get(key)
            dict_ph, dict_ex = lookup_dict(text, dict_idx, dict_sw)

            final_ph = cur_ph or (seed_rec.get("phonetic", "") if seed_rec else "") or dict_ph

            # Keep example and exampleMeaning strictly paired when sourced from seed
            final_ex = ""
            final_exm = ""
            if cur_ex:
                final_ex = cur_ex
                final_exm = cur_exm
            elif seed_rec and seed_rec.get("example"):
                final_ex = seed_rec["example"]
                final_exm = seed_rec.get("exampleMeaning", "")
            elif dict_ex:
                final_ex = dict_ex

            out: dict[str, object] = {
                "text": text,
                "meaning": meaning,
            }
            if final_ph:
                out["phonetic"] = final_ph
            if final_ex:
                out["example"] = final_ex
                if final_exm:
                    out["exampleMeaning"] = final_exm
            if "frequency" in item and item["frequency"] is not None:
                out["frequency"] = item["frequency"]

            enriched_items.append(out)

        assert len(enriched_items) == len(items), f"Count mismatch for {code}"

        if not dry_run:
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(enriched_items, fh, ensure_ascii=False, indent=2)
                fh.write("\n")

        t1, ph1, ex1, exm1 = summarize(enriched_items)
        grand_after[0] += ph1
        grand_after[1] += ex1
        grand_after[2] += exm1

        before_str = f"{ph0}/{ex0}/{exm0}"
        after_str = f"{ph1} ({ph1/t1*100:.1f}%) / {ex1} ({ex1/t1*100:.1f}%) / {exm1}"
        print(f"{code:<10} {t1:>6} | {before_str:<24} | {after_str}")

    print("-" * 86)
    print(
        f"{'TOTAL':<10} {grand_total:>6} | "
        f"{grand_before[0]}/{grand_before[1]}/{grand_before[2]:<18} | "
        f"{grand_after[0]} ({grand_after[0]/grand_total*100:.1f}%) / "
        f"{grand_after[1]} ({grand_after[1]/grand_total*100:.1f}%) / {grand_after[2]}"
    )

    if dry_run:
        print("\n[dry-run] no files written.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Enrich JSON wordbanks from local seeds and endict.")
    parser.add_argument("--dry-run", action="store_true", help="Report stats without modifying files.")
    args = parser.parse_args()
    enrich_wordbanks(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
