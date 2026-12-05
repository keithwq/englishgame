import asyncio
import hashlib
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "audio" / "voices"
MANIFEST_PATH = ROOT / "src" / "lib" / "voiceManifest.ts"

PROFILES = {
    "fox": {"voice": "zh-CN-XiaoyiNeural", "rate": "+6%", "pitch": "+6Hz"},
    "bee": {"voice": "zh-CN-YunxiaNeural", "rate": "+10%", "pitch": "+14Hz"},
    "nag": {"voice": "zh-CN-YunjianNeural", "rate": "+4%", "pitch": "-10Hz"},
    "narrator": {"voice": "zh-CN-XiaoxiaoNeural", "rate": "-2%", "pitch": "+0Hz"},
    "en": {"voice": "en-US-EmmaNeural", "rate": "-4%", "pitch": "+0Hz"},
}

ITEMS: list[tuple[str, str]] = [
    # Narrator cutscenes
    ("narrator", "一阵调皮的夜风吹过月亮钟楼，把魔法故事书里最闪亮的两页吹进了庭院深处……"),
    ("narrator", "深夜十一点，钟楼吹来一阵邪风，把你明天交差的《星语手帐》吹散了整整两页！"),
    ("narrator", "两页发光书页化作星尘飞回月亮钟楼，失窃的《星语手帐·第一章》终于完整重现！"),
    # Fox cutscenes & UI
    ("fox", "呜哇！快看东边花坛，发光的书页掉在那里了！没有书页故事就念不下去啦！"),
    ("fox", "大事不妙！刚才东边花园里闪过金光，第一页肯定掉在那里了，我们快跟过去看看！"),
    ("fox", "小蜜蜂只是吓坏了！点一点右边的花园石路，我们过去用温柔的星光词句安抚它吧！"),
    ("fox", "硬抢肯定会被蛰成包子……沿着石板路往右走，用星光魔法和英文好话哄哄这位守卫吧！"),
    ("fox", "别害怕呀小嗡，我用甜甜的英语星光帮你把故事拼完整，我们交个朋友好不好？"),
    ("fox", "冷静点护蜜队长！看我用精准的星光词句把你安抚成自己人——准备发射！"),
    ("fox", "收到！向左穿过广场石桥，把它的碎碎念全数反弹回去，拿回我们的最后一页！"),
    ("fox", "别废话了阿糊！我的星光魔杖早就饥渴难耐啦，上吧！"),
    ("fox", "第一章通关大吉！现在可以在庭院自由漫步、去衣橱试试新装扮，或者再找他们切磋哦！"),
    ("fox", "准备好出发了吗？星光冒险继续！"),
    ("fox", "全新的星光旅程，出发吧！"),
    # Fox combat/banter
    ("fox", "看招！"),
    ("fox", "星光闪耀！"),
    ("fox", "看我的星光魔法！"),
    ("fox", "咻——命中！"),
    ("fox", "咻——接招吧！"),
    ("fox", "星光反击！"),
    ("fox", "把你的唠叨弹回去！"),
    ("fox", "呜哇，好吵！"),
    ("fox", "哎呀，差点中招！"),
    ("fox", "哇啊，头有点晕！"),
    ("fox", "耶！太棒啦！"),
    ("fox", "嘻嘻，轻轻松松！"),
    ("fox", "走吧，继续冒险！"),
    ("fox", "哇，这身装扮超帅！"),
    ("fox", "嘿嘿，我好看吗？"),
    ("fox", "换上新装备出发！"),
    ("fox", "嗨！欢迎回到星光庭院！"),
    ("fox", "今天想先找谁玩呀？"),
    # Bee cutscenes & combat
    ("bee", "嗡嗡！这片金闪闪的发光叶子落在我蜂蜜罐旁，现在归护蜜大队长保管啦！"),
    ("bee", "嗡哼！你这只小狐狸走近干嘛？别以为戴着发光小法杖我就会把金色书页让给你！"),
    ("bee", "嗡~ 第一页书还给你！不过小心西边石桥，有个紫色大胖子把另一页叼走啦！"),
    ("bee", "嗡！它怕同义英文魔法弹！只要看准它唠叨弹幕的意思，用对应的英文词反击就能弹回去！"),
    ("bee", "嗡嗡~ 谢谢你陪我玩，以后花园东门随时为你敞开，图鉴里也刻上我们的纪念卡啦！"),
    ("bee", "嗡呀！好香的星光！"),
    ("bee", "嗡嗡，好像没那么生气了！"),
    ("bee", "咦，有点喜欢你了！"),
    ("bee", "嗡哼！不是这个词啦！"),
    ("bee", "嗡嗡，再想想看！"),
    ("bee", "嗡嗡！我们是好朋友啦！"),
    # Nag Boss cutscenes & combat
    ("nag", "略略略！最后一页在我手里！想拿回去，先听完我的一百句催眠唠叨！"),
    ("nag", "哼哼！最后这一页归我啦！「怎么还不写作业？」「早餐凉了快吃！」——接招吧！"),
    ("nag", "哎哟哟，真敢找上门来呀？准备好迎接连环唠叨暴击了吗！"),
    ("nag", "接我一记碎碎念！"),
    ("nag", "快听我唠叨！"),
    ("nag", "别想跑！"),
    ("nag", "哎哟！弹回来了！"),
    ("nag", "停停停，头好晕！"),
    ("nag", "哇呀，别念我啦！"),
    ("nag", "呜呜，书页还你，我先撤啦！"),
]

EN_WORDS = [
    "forest", "peaceful", "tranquil",
    "tree", "golden", "attention", "curiosity",
    "angry", "worried", "guard", "defend",
    "share", "gentle", "kindness", "goodwill",
    "friend", "happy", "friendship", "enduring",
    "homework", "breakfast", "practice", "seat", "although", "friendly",
    "despite", "confidence", "accelerate", "distraction", "instantly", "resilient",
]

for w in EN_WORDS:
    ITEMS.append(("en", w))


async def synth_one(sem: asyncio.Semaphore, speaker: str, text: str) -> tuple[str, str]:
    p = PROFILES[speaker]
    digest = hashlib.sha256(f"{p['voice']}|{p['rate']}|{p['pitch']}|{text}".encode("utf-8")).hexdigest()[:12]
    filename = f"{speaker}_{digest}.mp3"
    out_file = OUT_DIR / filename

    if out_file.exists() and out_file.stat().st_size > 256:
        return (f"{speaker}:{text}", f"/audio/voices/{filename}")

    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, p["voice"], rate=p["rate"], pitch=p["pitch"])
                await comm.save(str(out_file))
                if out_file.exists() and out_file.stat().st_size > 256:
                    return (f"{speaker}:{text}", f"/audio/voices/{filename}")
            except Exception as exc:
                if attempt == 2:
                    raise RuntimeError(f"Failed to synthesize {speaker}:{text}: {exc}") from exc
                await asyncio.sleep(0.8 * (attempt + 1))

    raise RuntimeError(f"Empty output for {speaker}:{text}")


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(5)
    deduped = list(dict.fromkeys(ITEMS))
    results = await asyncio.gather(*(synth_one(sem, sp, tx) for sp, tx in deduped))

    manifest = {k: v for k, v in results}
    lines = [
        "// 自动生成的 Edge Neural TTS 预置语音映射（由 scripts/generate-voices.py 维护）",
        f"export const VOICE_MANIFEST: Record<string, string> = {json.dumps(manifest, ensure_ascii=False, indent=2)};",
        "",
    ]
    MANIFEST_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"Generated/verified {len(manifest)} voice clips in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
