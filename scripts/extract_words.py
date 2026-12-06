#!/usr/bin/env python3
"""从带中文释义的 PDF 词表提取词对 → JSON
用法: python scripts/extract_words.py <parsed.json> <output.json>
parsed.json 由 pdf-monster 的 analyze_pdf.py 生成（UTF-8 BOM）
"""
import json, re, sys

POS_MARKERS = {
    "vt.", "vi.", "v.", "aux.", "n.", "a.", "ad.", "adv.",
    "prep.", "conj.", "pron.", "num.", "art.", "int.", "interj.",
    "pron", "prep", "conj", "art", "num", "adj.", "modal", "phr.",
    "adj", "adv", "n", "v",
}

def strip_pos(text: str) -> str:
    text = re.sub(r"\s+[&]\s*[a-zA-Z]{1,4}\.\s*", "；", text)
    text = re.sub(r"\s+[a-zA-Z]{1,4}\.\s*", "；", text)
    text = re.sub(r"^[；]+|[；]+$", "", text)
    text = re.sub(r"\[.*?\]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def extract(parsed_json_path: str, output_path: str) -> int:
    with open(parsed_json_path, encoding="utf-8-sig") as f:
        data = json.load(f)

    full_text = ""
    for p in data.get("pages", []):
        full_text += p.get("text", "") + "\n"

    words = []
    seen = set()
    for line in full_text.split("\n"):
        line = line.strip()
        if not line:
            continue
        # 跳过页眉页脚和纯字母行
        if any(x in line for x in ["高考英语", "核心词汇", "词汇表", "版权所有", "盗版必究"]):
            continue
        if re.match(r"^[A-Z]$", line) and len(line) == 1:
            continue

        # 匹配开头的单词（可能是短语如 ice cream / a bit）
        # 支持格式: "1. word /phonetic/ (pos) 中文" 或 "word /phonetic/ (pos.) 中文"
        m = re.match(r"^\s*\d*\.\s*([A-Za-z][A-Za-z\-/'\s]*?)(?:\s*/|\s*\[|\s*\(|/\[|$)", line)
        if not m:
            # 备选: word 开头 + 空格 + 音标/词性
            m = re.match(r"^([A-Za-z][A-Za-z\-/'\s]*?)(?:\s+/|\s*\[|\s*\(|$)", line)
        if not m:
            continue

        word = m.group(1).strip()
        # 清理尾部的词性标记粘连（如 "drink /driŋk/ (n.)" 提取 "drink"）
        word = re.sub(r"\s*\(.+$", "", word).strip()
        if not word or len(word) < 1:
            continue
        if word.lower() in {"vt", "vi", "art", "num", "pron", "prep", "conj"}:
            continue
        if word in seen:
            continue
        seen.add(word)

        rest = line[m.end():]
        # 跳过音标 [...] 或 /.../
        rest = re.sub(r"^\[.*?\]\s*", "", rest)
        rest = re.sub(r"^/.*?/\s*", "", rest)
        # 跳过序号
        rest = re.sub(r"^\d+\.\s*", "", rest)
        meaning = strip_pos(rest.strip())

        if meaning and any("\u4e00" <= c <= "\u9fff" for c in meaning):
            words.append({"text": word, "meaning": meaning})

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False, indent=2)
    return len(words)

if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python extract_words.py <parsed.json> <output.json>", file=sys.stderr)
        sys.exit(1)
    n = extract(sys.argv[1], sys.argv[2])
    print(f"✓ 提取 {n} 词 → {sys.argv[2]}")
