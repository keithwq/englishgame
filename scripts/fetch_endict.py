#!/usr/bin/env python3
"""批量下载 endict dict 块 + 生成考分级词库"""
import urllib.request, os, json, sys
from pathlib import Path

DICT_DIR = Path("data/dict")
DICT_DIR.mkdir(parents=True, exist_ok=True)

BASE = "https://raw.githubusercontent.com/ismartcoding/endict/main/dict"
VOCAB_BASE = "https://raw.githubusercontent.com/ismartcoding/endict/main/vocabulary"

STEP = sys.argv[1] if len(sys.argv) > 1 else "all"

def download_dict_blocks(count=608):
    existing = set(f.name for f in DICT_DIR.iterdir())
    for i in range(1, count + 1):
        name = f"{i:04d}.json"
        if name in existing:
            continue
        try:
            urllib.request.urlretrieve(f"{BASE}/{name}", DICT_DIR / name)
        except Exception as e:
            print(f"FAIL {name}: {e}", file=sys.stderr)
    total = len(list(DICT_DIR.iterdir()))
    print(f"dict blocks: {total}")

def build_dict_index():
    """把所有 dict 块合并成 word -> (translation, phonetic) 映射"""
    index = {}
    for f in DICT_DIR.iterdir():
        with open(f, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                try:
                    entry = json.loads(line)
                except json.JSONDecodeError:
                    continue
                word = entry.get("word", "").lower()
                trans = entry.get("translation", [])
                phonetic = entry.get("phonetic", "")
                if word and trans:
                    # translation 是数组，取第一个（通常最核心）
                    meaning = trans[0] if trans else ""
                    # 清理词性标记如 [网络] [v] 等
                    meaning = __import__("re").sub(r"^\[.*?\]\s*", "", meaning).strip()
                    index[word] = {"meaning": meaning, "phonetic": phonetic}
    print(f"indexed {len(index)} words")
    return index

def build_vocab(vocab_name: str, output: str, index: dict):
    """用 vocabulary 词列表 + dict 映射 → 输出 JSON"""
    try:
        data = urllib.request.urlopen(f"{VOCAB_BASE}/{vocab_name}.json").read()
        words = json.loads(data.decode("utf-8"))
    except Exception as e:
        print(f"FAIL vocab {vocab_name}: {e}", file=sys.stderr)
        return

    result = []
    missing = 0
    for w in words:
        key = w.lower()
        if key in index:
            e = index[key]
            result.append({"text": w, "meaning": e["meaning"]})
        else:
            missing += 1
            result.append({"text": w, "meaning": ""})

    Path(output).parent.mkdir(parents=True, exist_ok=True)
    with open(output, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    covered = len(result) - missing
    print(f"{vocab_name}: {len(words)} 词, 命中 {covered}, 缺失 {missing} → {output}")

if STEP == "dict":
    download_dict_blocks()
elif STEP == "build":
    idx = build_dict_index()
    # 生成所有有词列表的分级
    pairs = [
        ("xiaoxue", "data/words/primary.json"),
        ("chuzhong", "data/words/middle.json"),
        ("gaozhong", "data/words/gaozhong_from_endict.json"),  # 对比用
        ("cet4", "data/words/cet4.json"),
        ("cet6", "data/words/cet6.json"),
    ]
    for v, o in pairs:
        build_vocab(v, o, idx)
elif STEP == "all":
    download_dict_blocks()
    idx = build_dict_index()
    for v, o in [
        ("xiaoxue", "data/words/primary.json"),
        ("chuzhong", "data/words/middle.json"),
        ("cet4", "data/words/cet4.json"),
    ]:
        build_vocab(v, o, idx)
else:
    print("Usage: python fetch_endict.py [dict|build|all]", file=sys.stderr)
