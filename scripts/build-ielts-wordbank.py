#!/usr/bin/env python3
"""
Build data/words/ielts.json (2,500-3,500+ real exam vocabulary entries) from local
sources only — zero fabricated translations, zero 250-300 cap:

1. Tier 1 (frequency 1..N): Curated 244 unique entries from prisma/seed-ielts.ts
   (preserving phonetic, meaning, bilingual example/exampleMeaning, and section topic).
2. Tier 2: Union of tmp-cet6.json (1,715 higher-level academic/exam words) and
   data/words/fce.json excluding data/words/primary.json basic words (~1,032 B2 words),
   deduplicated case-insensitively.
3. Enriched using prisma/seed-*.ts curated examples/phonetics and local data/dict/*.json
   (using non-[网络] translations whenever available).
4. Assigns deterministic IELTS thematic `topic` labels compatible with Chapter II
   (`src/game/chapterTwo.ts`).
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

from enrich_wordbanks import (
    DICT_DIR,
    clean_example,
    load_curated_seeds,
    normalize_phonetic,
    pick_example,
)

IELTS_SEED_PATH = Path("prisma/seed-ielts.ts")
PRIMARY_PATH = Path("data/words/primary.json")
FCE_PATH = Path("data/words/fce.json")
CET6_PATH = Path("tmp-cet6.json")
KAOYAN_PATH = Path("tmp-kaoyan.json")
MIDDLE_PATH = Path("data/words/middle.json")
OUTPUT_PATH = Path("data/words/ielts.json")

_FIELD_RE = re.compile(r'(\w+)\s*:\s*"((?:[^"\\]|\\.)*)"')
_VALID_TEXT_RE = re.compile(r"^[A-Za-z][A-Za-z \-'.]{1,48}$")
_CJK_RE = re.compile(r"[\u4e00-\u9fff]")

SEED_SECTION_TOPIC_MAP = {
    "学术与教育": "学术与教育",
    "写作与论文": "学术与教育",
    "环境与社会": "环境与生态",
    "科技与未来": "科技与创新",
    "商业与经济": "经济与商业",
    "健康与生活": "健康与医疗",
    "社会与政府": "社会与治理",
    "语言与沟通": "文化与传媒",
    "城市与交通": "城市与交通",
}

TOPIC_RULES: list[tuple[str, re.Pattern[str]]] = [
    (
        "健康与医疗",
        re.compile(
            r"医|病|药|治疗|手术|症状|诊断|感染|病毒|细菌|免疫|健康|卫生|营养|饮食|睡眠|心理|精神|器官|心脏|血管|血液|呼吸|骨骼|神经|大脑|疲劳|疼痛|伤口|康复|锻炼|肥胖|衰老|癌症|慢性|遗传|基因|clinic|medical|health|disease|symptom|therapy|diet|mental|muscle|nerve",
            re.I,
        ),
    ),
    (
        "环境与生态",
        re.compile(
            r"环境|生态|气候|气象|大气|自然|森林|雨林|海洋|河流|湖泊|山脉|土壤|地质|地震|火山|干旱|洪水|台风|风暴|动物|植物|物种|栖息|鸟|鱼|虫|农|庄稼|肥料|污染|排放|碳|能源|燃料|煤炭|石油|太阳|风能|回收|保护野生|生态系|climate|ecology|environment|species|habitat|pollution|carbon|forest|marine|wildlife",
            re.I,
        ),
    ),
    (
        "科技与创新",
        re.compile(
            r"科技|技术|电脑|计算机|软件|硬件|网络|数字|电子|数据|算法|程序|机器|机械|仪器|装置|设备|发明|专利|实验|激光|卫星|太空|宇宙|天文|物理|化学|辐射|原子|分子|自动化|芯片|电池|工程|材料|实验室|测量|信号|radar|digital|tech|computer|software|device|circuit|robot|satellite|engine|laser",
            re.I,
        ),
    ),
    (
        "经济与商业",
        re.compile(
            r"经济|商业|金融|贸易|市场|公司|企业|银行|货币|税|关税|预算|投资|资本|资产|利润|收益|亏损|债务|贷款|股票|股东|消费|商品|工业|制造|工厂|生产|贸易|出口|进口|零售|批发|合同|交易|价格|成本|通货|通胀|衰退|繁荣|破产|补贴|垄断|雇佣|失业|职业|薪|commerce|economy|finance|market|trade|profit|budget|invest|tax|bank|corporate",
            re.I,
        ),
    ),
    (
        "社会与治理",
        re.compile(
            r"社会|政府|法律|政策|法规|立法|制度|行政|公民|市民|公众|权利|义务|犯罪|违法|司法|法院|法庭|法官|律师|警察|监狱|惩罚|政治|选举|民主|外交|条约|和平|战争|军队|国防|移民|难民|贫困|平等|歧视|偏见|福利|安全|秩序|监督|管理|authority|policy|law|legal|court|crime|government|citizen|public|treaty|justice|welfare",
            re.I,
        ),
    ),
    (
        "城市与交通",
        re.compile(
            r"城市|都市|郊区|农村|城镇|居民|社区|建筑|房屋|住宅|住房|桥梁|隧道|道路|公路|铁路|地铁|机场|航空|港口|码头|船|交通|运输|车辆|汽车|通勤|拥堵|规划|基础设施|旅游|旅行|酒店|车站|广场|街区|urban|city|suburb|traffic|transport|commute|airport|railway|harbour|harbor|housing|bridge|building",
            re.I,
        ),
    ),
    (
        "文化与传媒",
        re.compile(
            r"文化|传媒|新闻|报纸|杂志|广播|电视|出版|媒体|广告|宣传|艺术|绘画|雕塑|音乐|戏剧|电影|舞蹈|文学|诗歌|小说|宗教|神话|传统|习俗|风俗|遗产|语言|词汇|语法|演讲|辩论|修辞|翻译|沟通|交流|风格|节日|celebrat|culture|media|news|art|music|drama|literat|language|tradition|heritage|publish|broadcast",
            re.I,
        ),
    ),
    (
        "学术与教育",
        re.compile(
            r"学术|教育|教学|学校|大学|学院|校园|老师|教授|导师|学生|课程|大纲|教材|作业|考试|成绩|学位|毕业|留学|论文|报告|文献|研究|学者|理论|原理|概念|假设|分析|推理|论证|证据|结论|规律|分类|定义|方法论|哲学|历史|地理|统计|比例|academy|educat|school|college|thesis|research|theory|logic|data|study|lecture|scholar",
            re.I,
        ),
    ),
]
FALLBACK_TOPIC = "学术论证与核心"


def _unescape_js(s: str) -> str:
    return (
        s.replace('\\"', '"')
        .replace("\\'", "'")
        .replace("\\n", " ")
        .replace("\\\\", "\\")
        .strip()
    )


def strip_diacritics(s: str) -> str:
    return "".join(
        ch for ch in unicodedata.normalize("NFKD", s) if not unicodedata.combining(ch)
    )


def clean_text(raw: str) -> str:
    s = strip_diacritics(re.sub(r"\s+", " ", raw.strip()))
    # Strip trailing dictionary notes like "(pl.)" if any
    s = re.sub(r"\s*\([^)]*\)$", "", s).strip()
    if not _VALID_TEXT_RE.match(s):
        return ""
    if "  " in s:
        s = re.sub(r"\s+", " ", s)
    return s


def format_translation(raw_list: list[str]) -> str:
    cleaned: list[str] = []
    for item in raw_list:
        if not isinstance(item, str):
            continue
        t = re.sub(r"\s+", " ", item).strip()
        if not t or not _CJK_RE.search(t):
            continue
        cleaned.append(t)

    if not cleaned:
        return ""

    non_net = [t for t in cleaned if not t.startswith("[网络]")]
    chosen = non_net if non_net else cleaned

    # Keep meaning concise and readable (max 2 translation lines / ~72 chars)
    joined = "；".join(chosen[:2])
    joined = re.sub(r"\s*[；;]\s*", "；", joined).strip("；; ")
    if len(joined) > 80:
        parts = [p.strip() for p in re.split(r"[；;]", joined) if p.strip()]
        acc: list[str] = []
        total_len = 0
        for part in parts:
            if acc and total_len + len(part) + 1 > 80:
                break
            acc.append(part)
            total_len += len(part) + 1
        joined = "；".join(acc) if acc else joined[:80].rstrip("，；、 ")
    return joined


def classify_topic(text: str, meaning: str, example: str = "") -> str:
    haystack = f"{meaning} {text} {example}"
    for topic, pattern in TOPIC_RULES:
        if pattern.search(haystack):
            return topic
    return FALLBACK_TOPIC


def load_ielts_seed() -> list[dict]:
    if not IELTS_SEED_PATH.exists():
        raise FileNotFoundError(IELTS_SEED_PATH)
    entries: list[dict] = []
    seen: set[str] = set()
    current_topic = "学术与教育"

    with open(IELTS_SEED_PATH, encoding="utf-8") as fh:
        for line in fh:
            sec_m = re.search(r"//\s*===\s*(.+?)\s*===", line)
            if sec_m:
                sec_name = sec_m.group(1).strip()
                current_topic = SEED_SECTION_TOPIC_MAP.get(sec_name, sec_name)
                continue
            if "text:" not in line or "meaning:" not in line:
                continue
            fields = {
                m.group(1): _unescape_js(m.group(2)) for m in _FIELD_RE.finditer(line)
            }
            text = clean_text(fields.get("text", ""))
            meaning = (fields.get("meaning") or "").strip()
            if not text or not meaning:
                continue
            key = text.lower()
            if key in seen:
                continue
            seen.add(key)

            item: dict[str, object] = {
                "text": text,
                "meaning": meaning,
                "topic": current_topic,
            }
            ph = normalize_phonetic(fields.get("phonetic", ""))
            ex = clean_example(fields.get("example", ""))
            exm = (fields.get("exampleMeaning") or "").strip()
            if ph:
                item["phonetic"] = ph
            if ex:
                item["example"] = ex
                if exm:
                    item["exampleMeaning"] = exm
            entries.append(item)
    return entries


def load_full_dict() -> dict[str, tuple[int, str, str, list[str]]]:
    """Return lowercase word -> (score, meaning, phonetic, examples)."""
    files = sorted(DICT_DIR.glob("*.json"))
    if not files:
        raise FileNotFoundError(f"No dict chunks under {DICT_DIR}")

    idx: dict[str, tuple[int, str, str, list[str]]] = {}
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
                raw_w = (e.get("word") or "").strip()
                if not raw_w:
                    continue
                meaning = format_translation(e.get("translation") or [])
                if not meaning:
                    continue
                ph = normalize_phonetic(e.get("phonetic") or "")
                raw_exs = e.get("examples") or []
                exs = [clean_example(x) for x in raw_exs if clean_example(x)]
                non_net = any(
                    isinstance(t, str) and not t.strip().startswith("[网络]")
                    for t in (e.get("translation") or [])
                )
                score = (4 if non_net else 1) + (2 if ph else 0) + (2 if exs else 0)

                keys = {raw_w.lower()}
                stripped = strip_diacritics(raw_w).lower()
                if stripped:
                    keys.add(stripped)
                for k in keys:
                    prev = idx.get(k)
                    if prev is None or score > prev[0]:
                        idx[k] = (score, meaning, ph, exs)
    return idx


def load_json(path: Path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def main() -> None:
    print("[1/4] Loading curated seeds & existing wordbanks...")
    _, shared_seed = load_curated_seeds()
    ielts_seed = load_ielts_seed()
    primary_set = {w["text"].strip().lower() for w in load_json(PRIMARY_PATH)}
    middle_set = {w["text"].strip().lower() for w in load_json(MIDDLE_PATH)}
    fce_items: list[dict] = load_json(FCE_PATH)
    cet6_raw: list[str] = [w for w in load_json(CET6_PATH) if isinstance(w, str)]

    print("[2/4] Indexing local data/dict/*.json...")
    dict_idx = load_full_dict()
    print(f"      indexed {len(dict_idx)} dictionary entries with Chinese meanings.")

    print("[3/4] Assembling deduplicated IELTS 2,500-3,500+ wordbank...")
    seen: set[str] = set()
    final_items: list[dict[str, object]] = []

    def add_entry(
        text_raw: str,
        curated_meaning: str = "",
        curated_ph: str = "",
        curated_ex: str = "",
        curated_exm: str = "",
        explicit_topic: str = "",
    ) -> bool:
        text = clean_text(text_raw)
        if not text:
            return False
        key = text.lower()
        if key in seen:
            return False

        seed_rec = shared_seed.get(key)
        dict_rec = dict_idx.get(key)

        meaning = (
            curated_meaning.strip()
            or (dict_rec[1] if dict_rec else "")
        )
        if not meaning or not _CJK_RE.search(meaning):
            return False

        phonetic = (
            normalize_phonetic(curated_ph)
            or (seed_rec.get("phonetic", "") if seed_rec else "")
            or (dict_rec[2] if dict_rec else "")
        )

        example = ""
        example_meaning = ""
        if clean_example(curated_ex):
            example = clean_example(curated_ex)
            example_meaning = curated_exm.strip()
        elif seed_rec and seed_rec.get("example"):
            example = seed_rec["example"]
            example_meaning = seed_rec.get("exampleMeaning", "")
        elif dict_rec and dict_rec[3]:
            example = pick_example(dict_rec[3], text)

        topic = explicit_topic.strip() or classify_topic(text, meaning, example)

        out: dict[str, object] = {
            "text": text,
            "meaning": meaning,
        }
        if phonetic:
            out["phonetic"] = phonetic
        if example:
            out["example"] = example
            if example_meaning:
                out["exampleMeaning"] = example_meaning
        out["topic"] = topic

        seen.add(key)
        final_items.append(out)
        return True

    # Tier 1: curated 244 IELTS words (preserve lowercase/original casing & bilingual examples)
    for item in ielts_seed:
        add_entry(
            str(item["text"]),
            curated_meaning=str(item["meaning"]),
            curated_ph=str(item.get("phonetic", "")),
            curated_ex=str(item.get("example", "")),
            curated_exm=str(item.get("exampleMeaning", "")),
            explicit_topic=str(item.get("topic", "")),
        )

    # Tier 2a: CET-6 exam vocabulary
    for raw_word in cet6_raw:
        add_entry(raw_word.lower())

    # Tier 2b: Cambridge FCE (B2) excluding primary basic words
    for fce in fce_items:
        raw_t = str(fce.get("text", "")).strip()
        if not raw_t or raw_t.lower() in primary_set:
            continue
        # Normalize ALL-CAPS or Titlecase single words unless likely acronym
        normalized_t = raw_t.lower() if raw_t.istitle() else raw_t
        add_entry(
            normalized_t,
            curated_meaning=str(fce.get("meaning", "")),
            curated_ph=str(fce.get("phonetic", "")),
            curated_ex=str(fce.get("example", "")),
            curated_exm=str(fce.get("exampleMeaning", "")),
        )

    # Optional fallback if under 2,500
    if len(final_items) < 2500 and KAOYAN_PATH.exists():
        kaoyan_raw: list[str] = [
            w for w in load_json(KAOYAN_PATH) if isinstance(w, str)
        ]
        for raw_word in kaoyan_raw:
            lw = raw_word.strip().lower()
            if lw in primary_set or lw in middle_set or lw in seen:
                continue
            drec = dict_idx.get(lw)
            if not drec or not drec[2] or not drec[3]:
                continue
            add_entry(lw)
            if len(final_items) >= 2850:
                break

    # Assign contiguous frequency 1..N
    for idx, item in enumerate(final_items, start=1):
        item["frequency"] = idx

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as fh:
        json.dump(final_items, fh, ensure_ascii=False, indent=2)
        fh.write("\n")

    total = len(final_items)
    ph_count = sum(1 for x in final_items if x.get("phonetic"))
    ex_count = sum(1 for x in final_items if x.get("example"))
    exm_count = sum(1 for x in final_items if x.get("exampleMeaning"))
    topic_counts = Counter(str(x["topic"]) for x in final_items)

    print(f"\n[4/4] Wrote {OUTPUT_PATH}: {total} unique IELTS words")
    print(f"      Phonetics:       {ph_count}/{total} ({ph_count/total*100:.1f}%)")
    print(f"      Examples:        {ex_count}/{total} ({ex_count/total*100:.1f}%)")
    print(f"      ExampleMeaning:  {exm_count}/{total}")
    print("      Topics:")
    for topic, cnt in topic_counts.most_common():
        print(f"        - {topic}: {cnt}")


if __name__ == "__main__":
    main()
