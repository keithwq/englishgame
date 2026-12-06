#!/usr/bin/env python3
"""用 endict 中英字典解析英文 PDF 词表 + 查释义"""
import json, re, os, sys
from pathlib import Path

DICT_DIR = Path("data/dict")

def build_index():
    idx = {}
    for f in sorted(DICT_DIR.iterdir()):
        try:
            with open(f, encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if not line: continue
                    try: e = json.loads(line)
                    except: continue
                    w = e.get("word", "").lower()
                    t = e.get("translation", [])
                    if w and t and w not in idx:
                        idx[w] = t[0].strip()
        except: pass
    return idx

def extract_english_words(parsed_json):
    d = json.load(open(parsed_json, encoding="utf-8-sig"))
    full = ""
    for p in d.get("pages", []):
        full += p.get("text", "") + "\n"
    words, seen = [], set()
    for line in full.split("\n"):
        line = line.strip()
        if not line: continue
        skip = ["VOCABULARY LIST", "Cambridge", "Introduction",
                "Vocabulary List", "Examination", "©", "www."]
        if any(s in line for s in skip): continue
        m = re.match(r"^([A-Za-z][A-Za-z\-/'\s]*?)(?:\s|$)", line)
        if not m: continue
        w = m.group(1).strip()
        w_low = w.lower()
        if len(w) < 2 or w_low in seen: continue
        seen.add(w_low); words.append(w)
    return words

def lookup_and_save(en_words, idx, output):
    result, miss = [], 0
    for w in en_words:
        key = w.lower()
        if key in idx:
            result.append({"text": w, "meaning": idx[key]})
        else:
            miss += 1
    Path(output).parent.mkdir(parents=True, exist_ok=True)
    with open(output, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    return len(result), miss

if __name__ == "__main__":
    print("building dict index...")
    idx = build_index()
    print(f"indexed {len(idx)} words")

    pairs = [
        ("ket-parsed.json", "data/words/ket.json"),
        ("pet-parsed.json", "data/words/pet.json"),
        ("fce-parsed.json", "data/words/fce.json"),
    ]
    for parsed, out in pairs:
        if not os.path.exists(parsed):
            print(f"skip {parsed} (not found)")
            continue
        en = extract_english_words(parsed)
        hit, miss = lookup_and_save(en, idx, out)
        label = Path(out).stem.upper()
        print(f"{label}: {len(en)} extracted, hit {hit}, miss {miss}")
