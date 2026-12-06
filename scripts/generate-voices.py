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
    "fox_en": {"voice": "en-US-AnaNeural", "rate": "+4%", "pitch": "+6Hz"},
    "bee_en": {"voice": "en-US-JennyNeural", "rate": "+8%", "pitch": "+10Hz"},
    "nag_en": {"voice": "en-US-GuyNeural", "rate": "+4%", "pitch": "-8Hz"},
    "narrator_en": {"voice": "en-US-AriaNeural", "rate": "-2%", "pitch": "+0Hz"},
    "en": {"voice": "en-US-EmmaNeural", "rate": "-4%", "pitch": "+0Hz"},
}

ITEMS: list[tuple[str, str]] = [
    # Narrator cutscenes & prologue
    ("narrator", "星海钟楼之上，珍藏着维系庭院微光的《星语编年史》。每一句英文，都是一枚点亮星空的咒语。"),
    ("narrator", "就在今夜十一点，一阵邪风卷过月亮钟楼——最珍贵的星语书页被吹散进庭院深处，落入了护蜜小嗡与絮叨怪阿糊手中……"),
    ("narrator", "书页残缺，星光正在熄灭。唤醒与你心意相通的语灵伙伴，把遗失的英文重新刻回书页，第一章由此启程！"),
    ("narrator", "夜风散去，两页发光的《星语编年史》飘落在了月亮庭院的东西两侧……"),
    ("narrator", "一阵邪风散去，原本属于月亮钟楼的两页《星语编年史》，正一东一西散落在庭院里！"),
    ("narrator", "两页《星语编年史》化作流光飞回月亮钟楼，庭院的星辉再次亮彻夜空！"),
    # Fox cutscenes & UI
    ("fox", "快看东边花坛！第一页书掉在草丛边发着金光呢，我们快过去寻回它吧！"),
    ("fox", "快看东边花坛！那道金光一定就是第一页《星语编年史》，我们赶紧过去找回来！"),
    ("fox", "哈哈，小蜜蜂好像把它当成树叶护起来啦！向右走到花坛边，跟它好好解释清楚吧！"),
    ("fox", "小嗡好像误以为我们要抢它的蜂蜜罐了！顺着石板路往东走，当面和它把书页的事说清楚！"),
    ("fox", "别误会呀小嗡！我们不是来抢蜂蜜的，那是从钟楼《星语编年史》里被风吹落的书页。"),
    ("fox", "别误会呀护蜜队长！我们绝不动你的蜂蜜罐，只是来寻回从月亮钟楼吹落的《星语编年史》。"),
    ("fox", "一言为定！看我们一句句把星语补全，证明给你看，顺便交个朋友！"),
    ("fox", "一言为定！等我把每一行英文星语重新点亮，你就知道我没骗你啦！"),
    ("fox", "谢谢提醒，小嗡！我们这就去西边石桥，把最后一页夺回来！"),
    ("fox", "少得意啦阿糊！不管你念叨什么，我们都能用精准的英文星光全数弹回去——把书页交出来！"),
    ("fox", "第一章圆满落幕！星语世界的大地图已经开启，接下来一起探索更多奇境吧！"),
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
    ("bee", "嗡！谁在靠近我的蜂蜜罐？刚刚飘进花坛里的闪亮金页，我可正替大伙看着呢！"),
    ("bee", "嗡！站住！你这只小语灵别想靠近我的蜂蜜罐，还有我刚捡到的发光金页！"),
    ("bee", "哼，凭什么信你？上面的英文都被夜风吹糊了——真要是你的书，就当面把残缺的星语点亮给我看！"),
    ("bee", "嗡~ 书页真的重新发光了！刚才错怪你们啦，第一页还给你，我们以后就是好朋友！"),
    ("bee", "嗡！小心阿糊的唠叨弹幕！听清它念叨的意思，用对应的英文词打回去，就能把它的魔音弹飞！"),
    ("bee", "嗡嗡~ 你们的星语魔法太厉害啦！我也加入你的语灵图鉴，以后随时陪你一起冒险！"),
    ("bee", "嗡呀！这行英文居然真的点亮了！"),
    ("bee", "嗡嗡……好香的星光，好像真是编年史！"),
    ("bee", "咦，念得好准！我对你有点刮目相看啦！"),
    ("bee", "嗡呀！好香的星光！"),
    ("bee", "嗡嗡，好像没那么生气了！"),
    ("bee", "咦，有点喜欢你了！"),
    ("bee", "嗡哼！不是这个词啦！"),
    ("bee", "嗡嗡，再想想看！"),
    ("bee", "嗡嗡！我们是好朋友啦！"),
    # Nag Boss cutscenes & combat
    ("nag", "嘿嘿，别高兴太早！西边石桥上还有一页被我阿糊捡到了——想拿回去，先顶住我的碎碎念魔音吧！"),
    ("nag", "哼哼，别庆祝太早！西边石桥上最后一页正捏在我阿糊手里——想拿回去，先接住我的连环催眠唠叨！"),
    ("nag", "哎哟，真敢走上石桥呀？我的连环碎碎念可不会手下留情，看你顶不顶得住！"),
    ("nag", "哎哟！我的唠叨弹回来啦！"),
    ("nag", "停停停，别用英文反击我，头好晕！"),
    ("nag", "哇呀，这句太准了，挡不住啦！"),
    ("nag", "接我一记碎碎念！"),
    ("nag", "快听我唠叨！"),
    ("nag", "别想跑！"),
    ("nag", "哎哟！弹回来了！"),
    ("nag", "停停停，头好晕！"),
    ("nag", "哇呀，别念我啦！"),
    ("nag", "呜呜，书页还你，我先撤啦！"),
    # English Prologue & Cutscenes
    ("narrator_en", "High atop the Starlight Clocktower rests the Starlight Chronicle, keeping our courtyard glowing. Every English sentence is a spell that lights the night sky."),
    ("narrator_en", "At eleven o'clock tonight, a fierce wind swept past the Moon Clocktower, scattering two precious pages into the hands of Honeyguard Bee and Nagster Ahu."),
    ("narrator_en", "With missing pages, the starlight is fading. Awaken a Lexipet partner in tune with your heart, inscribe the lost English back, and begin Chapter One!"),
    ("narrator_en", "As the night breeze fades, two glowing pages of the Starlight Chronicle rest across the eastern and western courtyard."),
    ("narrator_en", "As the gust fades, two lost pages of the Starlight Chronicle are scattered across the eastern and western courtyard!"),
    ("narrator_en", "Both pages of the Starlight Chronicle soared back to the Moon Clocktower, lighting up the courtyard sky once more!"),
    ("fox_en", "Look at the eastern flowerbed! The first glowing page landed by the grass—let's go bring it back!"),
    ("fox_en", "Look over at the eastern flowerbed! That golden glow must be page one of the Starlight Chronicle—let's go find it!"),
    ("fox_en", "Haha, the little bee thinks it's a treasure leaf! Walk east to the flowerbed and let's explain gently!"),
    ("fox_en", "The little bee thinks we're after its honey! Walk east along the stone path and clear up the misunderstanding face to face!"),
    ("fox_en", "Don't get us wrong, little bee! We aren't here for honey—that is a lost page from the Clocktower's Starlight Chronicle."),
    ("fox_en", "Easy there, Captain! We have zero interest in your honey—we only came to reclaim that page of the Starlight Chronicle."),
    ("fox_en", "Deal! Watch us mend every starlight line to prove it—and become friends along the way!"),
    ("fox_en", "Deal! Once we light up every missing English word, you'll see we mean business!"),
    ("fox_en", "Thanks for the tip, Bee! Let's head over to the western stone bridge and take back the final page!"),
    ("fox_en", "Don't get cocky, Nagster! Whatever you mutter, we'll bounce it right back with starlight words—hand over the page!"),
    ("fox_en", "Chapter One is complete! The Starlight World Overworld is now open—let's explore new realms together!"),
    ("fox_en", "Ready to set off? Let the starlight adventure continue!"),
    ("fox_en", "Take this!"),
    ("fox_en", "Starlight shine!"),
    ("fox_en", "Watch my starlight magic!"),
    ("fox_en", "Direct hit!"),
    ("fox_en", "Whoa, too loud!"),
    ("fox_en", "Ouch, that startled me!"),
    ("fox_en", "Whoa, I'm dizzy!"),
    ("fox_en", "Yay! Awesome!"),
    ("fox_en", "Hehe, easy breezy!"),
    ("fox_en", "Let's keep going!"),
    ("fox_en", "Hi! Welcome back to the Starlight Courtyard!"),
    ("fox_en", "Who should we visit first today?"),
    ("bee_en", "Bzz! Who's creeping near my honey jar? I'm guarding this shiny golden leaf that just drifted into my flowerbed!"),
    ("bee_en", "Bzz! Halt! Don't come any closer to my honey jar—or this shiny golden leaf I just found!"),
    ("bee_en", "Hmph, why should I believe you? The English lines are smudged by the wind—if it's really your book, light the missing words back up right here!"),
    ("bee_en", "Bzz~ The page really lit up again! Sorry I doubted you—here is page one back, my new friend!"),
    ("bee_en", "Bzz! Watch out for Nagster's chatter bubbles! Spot what it's nagging about and fire the matching English word back!"),
    ("bee_en", "Bzz~ Your starlight magic was amazing! I've joined your Lexipet Codex—count me in for future adventures!"),
    ("bee_en", "Whoa! That English line really lit right up!"),
    ("bee_en", "Bzz... Such sweet starlight—maybe it is your chronicle!"),
    ("bee_en", "Ooh, spot on! I'm starting to trust you!"),
    ("bee_en", "Bzz! That starlight smells sweet!"),
    ("bee_en", "Bzz, maybe I'm not so mad now!"),
    ("bee_en", "Ooh, I kinda like you!"),
    ("bee_en", "Bzz! Wrong magic word!"),
    ("bee_en", "Bzz, try thinking again!"),
    ("bee_en", "Bzz! We're good friends now!"),
    ("nag_en", "Hehe, don't celebrate yet! I picked up the last page by the western stone bridge—survive my sleepy chatter if you want it!"),
    ("nag_en", "Heh heh, not so fast! The last page is right here in my hands at the western bridge—catch my nonstop chatter barrage!"),
    ("nag_en", "Oh my, brave enough to step onto my stone bridge? My chatter storm shows no mercy—let's see you block it!"),
    ("nag_en", "Ouch! My own chatter bounced right back!"),
    ("nag_en", "Stop, stop, quit countering me—I'm dizzy!"),
    ("nag_en", "Whoa, direct hit—I can't block that!"),
    ("nag_en", "Catch my nagging chatter!"),
    ("nag_en", "Listen to this!"),
    ("nag_en", "Don't run away!"),
    ("nag_en", "Ouch! It bounced back!"),
    ("nag_en", "Stop, stop, I'm dizzy!"),
    ("nag_en", "Whoa, quit echoing me!"),
    ("nag_en", "Fine, take the page back, I'm out!"),
    # Stage 1 question bubbles & narrations (zh + en)
    ("bee", "嗡！你说这是你的书？先证明给我看，第一句写的是哪儿！"),
    ("bee", "哼，蒙对一句算你厉害！那枝头挂着的东西你又认得吗？"),
    ("bee", "别往蜜罐凑！先读明白这一行里是谁在发脾气！"),
    ("bee", "咦……书页的星光暖暖的，你递过来的心意是什么呀？"),
    ("bee", "嗡~ 我好像真的不生气了……快把最后一句也点亮吧！"),
    ("bee_en", "Bzz! Claim this is your book? Prove it—where does line one begin?"),
    ("bee_en", "Hmph, lucky guess! What about the shining sight up in the branches?"),
    ("bee_en", "Step back from my honey! See who is fuming in line three first!"),
    ("bee_en", "Huh... the page feels so warm. What kind gift are you offering me?"),
    ("bee_en", "Bzz~ I guess I'm not mad anymore... light up the final line too!"),
    ("narrator_en", "Lost Page, Line 1: Tall woods and soft birdsong begin the tale."),
    ("narrator_en", "Lost Page, Line 2: A glowing hive high above draws the eye."),
    ("narrator_en", "Lost Page, Line 3: The little keeper darts out to protect its hive."),
    ("narrator_en", "Lost Page, Line 4: Offering a sweet gift with a warm heart."),
    ("narrator_en", "Lost Page, Line 5: Two companions walking side by side under the stars."),
]

EN_WORDS = [
    # Stage 1 & Courtyard shards
    "star", "moon", "honey", "lantern", "meadow", "breeze",
    "sparkle", "whisper", "courage", "starlight", "serenity", "harmony",
    "comet", "brook", "willow",
    "forest", "peaceful", "tranquil",
    "tree", "golden", "attention", "curiosity",
    "angry", "worried", "guard", "defend",
    "share", "gentle", "kindness", "goodwill",
    "friend", "happy", "friendship", "enduring",
    # Campaign stage target words
    "light", "bridge", "candy", "basket", "sparkling", "nectar", "smile", "dance", "thank", "gratitude", "luminous",
    "illuminate", "disperse", "shimmer", "span",
    "clock", "alarm", "slumber", "book", "rescue", "assignment", "outside", "backpack", "dash", "sprint",
    "watch", "speed", "surge", "bell", "threshold", "precision",
    "stop", "freeze", "suddenly", "mysteriously", "stairs", "clue", "critical", "indispensable",
    "truth", "compare", "analyze", "deduce", "speech", "evidence", "converge", "hypothesis", "check", "logic", "expose", "premise",
    "library", "riddle", "entrance", "enigma", "question", "message", "challenge", "paradox",
    "ready", "assurance", "open", "cheerful", "await", "eccentric", "solve", "triumph", "lucid",
    # Boss waves
    "homework", "breakfast", "practice", "seat", "although", "friendly",
    "despite", "confidence", "accelerate", "distraction", "instantly", "resilient",
    "opinion", "argument", "perspective", "assumption", "compelling", "inquiry",
    # Stage 1 English sentences (static zero-latency synthesis)
    "小语 walks into a quiet forest.",
    "小语 steps into a sunny forest in the morning.",
    "At dawn, 小语 wandered into a peaceful forest.",
    "At dawn, 小语 ventured into an ancient tranquil forest.",
    "It sees a golden hive on a tree.",
    "It notices a shining golden hive high above.",
    "A gleaming hive high above caught its attention.",
    "A radiant hive suspended above captured its curiosity.",
    "A little bee flies out and feels angry.",
    "A plump bee buzzes out and looks worried.",
    "A protective bee darted out to guard its home.",
    "A vigilant bee emerged swiftly to defend its treasure.",
    "小语 shares a sweet leaf with the bee.",
    "小语 gently offers a drop of sweet dew.",
    "Instead of fighting, 小语 offered a blossom with kindness.",
    "小语 extended a glowing petal as a gesture of goodwill.",
    "Now they are good friends under the stars.",
    "Soon they become happy friends in the moonlight.",
    "From that night on, their friendship shone brightly.",
    "Beneath the starlit canopy, an enduring bond was forged.",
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
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(text, p["voice"], rate=p["rate"], pitch=p["pitch"])
                await comm.save(str(out_file))
                if out_file.exists() and out_file.stat().st_size > 256:
                    await asyncio.sleep(0.15)
                    return (f"{speaker}:{text}", f"/audio/voices/{filename}")
            except Exception as exc:
                if attempt == 4:
                    raise RuntimeError(f"Failed to synthesize {speaker}:{text}: {exc}") from exc
                await asyncio.sleep(1.2 * (attempt + 1))

    raise RuntimeError(f"Empty output for {speaker}:{text}")


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(2)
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
