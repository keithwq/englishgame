// 纯领域数据：分龄独立主线关卡题库（校园时间循环 / 高中悬疑推理 / 雅思环球实战）+ 高龄向「逻辑反驳战」题库

export type LevelCodeKey = "primary" | "ket" | "middle" | "high";

export type TierBeatLevelRaw = {
  en: string;
  zh: string;
  cue: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
  distractors: [string, string, string];
};

export type TierBeatRaw = {
  beeBubble: string;
  beeBubbleEn: string;
  narrationEn: string;
  chargeMs: number;
  levels: Record<LevelCodeKey, TierBeatLevelRaw>;
};

export type TierWaveRaw = {
  id: string;
  nagBubble: string;
  nagBubbleEn: string;
  meaningHint: string;
  correctWord: string;
  distractors: [string, string, string];
  speed: number;
};

export type RebuttalRoundRaw = {
  id: string;
  tag: string;
  opponentBubble: string;
  opponentBubbleEn: string;
  claimEn: string;
  claimZh: string;
  flawHint: string;
  counterEn: string;
  counterZh: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
  verdictZh: string;
  distractors: [string, string, string];
  timeLimitMs: number;
};

// ============================================================================
// 一、初中校园主线新增关卡：ch1_cp_hallway（走廊宵禁潜行 · 对手：查寝橘猫）
// ============================================================================

export const CP_HALLWAY_BEATS: TierBeatRaw[] = [
  {
    beeBubble: "喵！熄灯铃都响过十分钟了，谁在二楼长廊踮着脚偷溜？",
    beeBubbleEn: "Meow! Ten minutes past lights-out—who is sneaking down the second-floor corridor?",
    narrationEn: "Nightfall: A silent school passage after the evening bell.",
    chargeMs: 12000,
    levels: {
      primary: { en: "The long hall becomes very dark at night.", zh: "夜晚的漫长走廊变得黑漆漆的。", cue: "校园 · 教室外连接各间屋子的长走廊", targetWord: "hall", phonetic: "/hɔːl/", meaning: "走廊；大厅", distractors: ["park", "lake", "farm"] },
      ket: { en: "After lights-out, the school corridor stays completely silent.", zh: "熄灯之后，教学楼走廊彻底安静了下来。", cue: "校园 · 两旁排满教室门的狭长通道", targetWord: "corridor", phonetic: "/ˈkɒrɪdɔː(r)/", meaning: "走廊", distractors: ["calendar", "cucumber", "computer"] },
      middle: { en: "After curfew, the deserted corridor stretched into deep shadow.", zh: "宵禁之后，空无一人的走廊延伸向深沉夜色。", cue: "校园 · 宿舍或教学楼规定的夜间禁止外出时段", targetWord: "curfew", phonetic: "/ˈkɜːfjuː/", meaning: "宵禁", distractors: ["rescue", "review", "nephew"] },
      high: { en: "Under strict curfew, the dimly lit corridor echoed with faint footsteps.", zh: "在严格宵禁下，昏暗走廊里回响着细碎脚步声。", cue: "形容词 · 光线昏暗、若隐若现地", targetWord: "dimly", phonetic: "/ˈdɪmli/", meaning: "昏暗地", distractors: ["firmly", "calmly", "purely"] },
    },
  },
  {
    beeBubble: "哼，我爪里的手电筒一扫，储物柜旁边那个影子别想躲！",
    beeBubbleEn: "Hmph, once my beam sweeps past those lockers, that shadow has nowhere to hide!",
    narrationEn: "Patrol: A bright portable lamp sweeping across the metal doors.",
    chargeMs: 12000,
    levels: {
      primary: { en: "{pet} hides behind a tall blue door.", zh: "{pet}躲在了一扇高高的蓝门后面。", cue: "动作 · 蹲下身躲藏不被人发现", targetWord: "hide", phonetic: "/haɪd/", meaning: "躲藏", distractors: ["sing", "swim", "cook"] },
      ket: { en: "A bright flashlight beam sweeps past the metal locker.", zh: "一道明亮的手电筒光束扫过金属储物柜。", cue: "物件 · 夜晚巡逻时拿在手里照明的小灯筒", targetWord: "flashlight", phonetic: "/ˈflæʃlaɪt/", meaning: "手电筒", distractors: ["moonlight", "breakfast", "backpack"] },
      middle: { en: "{pet} ducked behind a locker to dodge the sweeping beam.", zh: "{pet}矮身躲进储物柜后，避开了扫过的光束。", cue: "动词 · 敏捷地闪身躲开", targetWord: "dodge", phonetic: "/dɒdʒ/", meaning: "躲避", distractors: ["judge", "lodge", "bridge"] },
      high: { en: "{pet} crouched beside a locker to evade the sweeping spotlight.", zh: "{pet}蹲在储物柜旁，巧妙避开了横扫而来的强光。", cue: "动词 · 机警地规避搜查或追踪", targetWord: "evade", phonetic: "/ɪˈveɪd/", meaning: "躲避；规避", distractors: ["invade", "divide", "decide"] },
    },
  },
  {
    beeBubble: "耳朵灵得很！刚才是谁翻笔记本的声音？给我交出来检查！",
    beeBubbleEn: "Sharp ears hear everything! Who just flipped those study notes? Hand them over!",
    narrationEn: "Sound: A tiny noise breaking the hushed hallway air.",
    chargeMs: 12500,
    levels: {
      primary: { en: "We keep quiet and take one deep breath.", zh: "我们保持安静，深深吸了一口气。", cue: "形容词 · 一点声音都不发出", targetWord: "quiet", phonetic: "/ˈkwaɪət/", meaning: "安静的", distractors: ["funny", "heavy", "sunny"] },
      ket: { en: "Even a soft whisper could wake the patrol cat.", zh: "哪怕是一声轻轻的耳语，都可能惊动巡逻猫。", cue: "动作/名词 · 压低嗓音悄悄说话", targetWord: "whisper", phonetic: "/ˈwɪspə(r)/", meaning: "低语；悄悄说", distractors: ["weather", "window", "winner"] },
      middle: { en: "Holding our breath, we stayed motionless until the patrol passed.", zh: "我们屏住呼吸一动不动，直到巡逻的身影走远。", cue: "状态 · 像雕像一样纹丝不动", targetWord: "motionless", phonetic: "/ˈməʊʃnləs/", meaning: "一动不动的", distractors: ["careless", "helpless", "homeless"] },
      high: { en: "Barely breathing, we remained inconspicuous behind the bulletin board.", zh: "我们几乎屏住呼吸，不显眼地隐蔽在公告栏后。", cue: "形容词 · 毫不显眼、不易被人察觉的", targetWord: "inconspicuous", phonetic: "/ˌɪnkənˈspɪkjuəs/", meaning: "不显眼的", distractors: ["continuous", "suspicious", "generous"] },
    },
  },
  {
    beeBubble: "等等……你胸口别着学生会值日徽章？说清楚你在找什么！",
    beeBubbleEn: "Wait... why are you wearing a student duty badge? Explain what you're up to!",
    narrationEn: "Excuse: Showing official approval to walk in the evening.",
    chargeMs: 13000,
    levels: {
      primary: { en: "I show my school card and tell the reason.", zh: "我出示学生证，说清了来这里的理由。", cue: "名词 · 解释为什么这么做的原因", targetWord: "reason", phonetic: "/ˈriːzn/", meaning: "理由；原因", distractors: ["season", "lesson", "person"] },
      ket: { en: "I explain that our teacher gave us special permission.", zh: "我解释说，是老师给了我们特别许可。", cue: "校园 · 经过同意才能外出的许可", targetWord: "permission", phonetic: "/pəˈmɪʃn/", meaning: "许可；准许", distractors: ["decision", "vacation", "question"] },
      middle: { en: "I politely presented my duty pass to verify our errand.", zh: "我礼貌地出示了值日证，用来核实我们的任务。", cue: "动词 · 出示凭证核查真伪", targetWord: "verify", phonetic: "/ˈverɪfaɪ/", meaning: "核实；证实", distractors: ["terrify", "simplify", "satisfy"] },
      high: { en: "I calmly produced our faculty pass to legitimize our late presence.", zh: "我镇定地亮出教务通行证，证明夜间留校合规。", cue: "动词 · 使某项行动具有正当合法依据", targetWord: "legitimize", phonetic: "/lɪˈdʒɪtɪmaɪz/", meaning: "使合法化；证明正当", distractors: ["criticize", "memorize", "organize"] },
    },
  },
  {
    beeBubble: "算你证件齐全！快去走廊尽头的教室门前准备应考吧，喵！",
    beeBubbleEn: "Fine, your pass checks out! Hurry down to the classroom before the test starts, meow!",
    narrationEn: "Clearance: Slipping past the checkpoint toward the test room.",
    chargeMs: 12500,
    levels: {
      primary: { en: "{pet} waves goodbye and walks down the hall.", zh: "{pet}挥手告别，沿着走廊稳步向前走去。", cue: "动作 · 朝前方的考场大步走去", targetWord: "walk", phonetic: "/wɔːk/", meaning: "走；步行", distractors: ["fall", "sleep", "cry"] },
      ket: { en: "The cat nods and lets us pass through the gate.", zh: "橘猫点点头，放我们穿过了走廊关卡。", cue: "动作 · 顺利通过检查关卡", targetWord: "pass", phonetic: "/pɑːs/", meaning: "通过", distractors: ["push", "pull", "pick"] },
      middle: { en: "With a reluctant nod, the guard granted us passage.", zh: "宿管猫不太情愿地点头，准许我们继续通行。", cue: "动词 · 正式同意给予通行", targetWord: "grant", phonetic: "/ɡrɑːnt/", meaning: "准许；授予", distractors: ["guard", "guess", "greet"] },
      high: { en: "Satisfied with the pass, the cat escorted us toward the testing hall.", zh: "核验无误后，橘猫亲自护送我们走向考场大门。", cue: "动词 · 护送陪同前往某地", targetWord: "escort", phonetic: "/ɪˈskɔːt/", meaning: "护送；陪同", distractors: ["export", "report", "resort"] },
    },
  },
];

// ============================================================================
// 二、初中校园终战 BOSS：ch2_cp_proctor（毒舌监考官 · 考场反击弹幕战）
// ============================================================================

export const CP_PROCTOR_WAVES: Record<"basic" | "advanced", TierWaveRaw[]> = {
  basic: [
    { id: "cp1", nagBubble: "发卷前先把「铅笔」削好！", nagBubbleEn: "Sharpen your wooden writing tool before the paper arrives!", meaningHint: "铅笔", correctWord: "pencil", distractors: ["picnic", "planet", "pocket"], speed: 46 },
    { id: "cp2", nagBubble: "审题要看清「规则」再动笔!", nagBubbleEn: "Read every exam instruction before writing a single word!", meaningHint: "规则", correctWord: "rule", distractors: ["role", "mile", "sale"], speed: 50 },
    { id: "cp3", nagBubble: "别犯那种粗心的「错误」!", nagBubbleEn: "Stop making that silly careless slip on simple items!", meaningHint: "错误", correctWord: "mistake", distractors: ["message", "milkshake", "midnight"], speed: 54 },
    { id: "cp4", nagBubble: "先在「草稿」纸上列好提纲!", nagBubbleEn: "Outline your essay on scrap paper before copying it!", meaningHint: "草稿", correctWord: "draft", distractors: ["craft", "drift", "shaft"], speed: 58 },
    { id: "cp5", nagBubble: "最后五分钟赶紧「检查」一遍!", nagBubbleEn: "Five minutes left—go back over every single answer now!", meaningHint: "检查", correctWord: "check", distractors: ["cheer", "chase", "chest"], speed: 62 },
    { id: "cp6", nagBubble: "稳住！拿到满分就给你「表扬」!", nagBubbleEn: "Stay steady—score full marks and earn genuine admiration!", meaningHint: "表扬", correctWord: "praise", distractors: ["price", "prize", "place"], speed: 65 },
  ],
  advanced: [
    { id: "cpa1", nagBubble: "审题必须绝对「专注」!", nagBubbleEn: "Keep your mind completely locked on the prompt!", meaningHint: "专注", correctWord: "focus", distractors: ["bonus", "locus", "status"], speed: 50 },
    { id: "cpa2", nagBubble: "别被选项里的干扰词「误导」!", nagBubbleEn: "Never let those sneaky trap choices trick your judgment!", meaningHint: "误导", correctWord: "mislead", distractors: ["misread", "misfire", "mismatch"], speed: 54 },
    { id: "cpa3", nagBubble: "每道阅读都要找到原文「依据」!", nagBubbleEn: "Anchor every reading choice in clear textual proof!", meaningHint: "依据；证据", correctWord: "evidence", distractors: ["incident", "accident", "audience"], speed: 58 },
    { id: "cpa4", nagBubble: "时间紧张更要冷静「分配」!", nagBubbleEn: "Budget your minutes wisely when the clock ticks down!", meaningHint: "分配", correctWord: "allocate", distractors: ["advocate", "hesitate", "decorate"], speed: 62 },
    { id: "cpa5", nagBubble: "收卷前把拼写「精确」核对!", nagBubbleEn: "Verify every letter with total exactness before time runs out!", meaningHint: "精确度", correctWord: "accuracy", distractors: ["curiosity", "capacity", "urgency"], speed: 66 },
    { id: "cpa6", nagBubble: "好！这场校园循环你彻底「突破」了!", nagBubbleEn: "Bravo—you just shattered this endless test loop for good!", meaningHint: "突破", correctWord: "breakthrough", distractors: ["background", "earthquake", "playground"], speed: 70 },
  ],
};

// ============================================================================
// 三、高中推理主线新增关卡：ch1_yt_crime_scene（停摆现场勘查 · 档案室证人）
// ============================================================================

export const YT_CRIME_SCENE_BEATS: TierBeatRaw[] = [
  {
    beeBubble: "封锁线外别乱踩！既然自称侦探，先看清大厅里被谁动过手脚！",
    beeBubbleEn: "Stay behind the tape! If you claim to be an investigator, spot what was tampered with first!",
    narrationEn: "Archive: Checking an untouched hall where something valuable vanished.",
    chargeMs: 12000,
    levels: {
      primary: { en: "Someone moved a heavy box in the room.", zh: "有人在房间里挪动了一个重箱子。", cue: "动作 · 把东西从原来的位置搬开", targetWord: "move", phonetic: "/muːv/", meaning: "移动", distractors: ["cook", "wash", "jump"] },
      ket: { en: "Notice the muddy footprint near the archive cabinet.", zh: "注意看档案柜旁边那个带泥的脚印。", cue: "侦探 · 鞋子踩在地上留下的痕迹", targetWord: "footprint", phonetic: "/ˈfʊtprɪnt/", meaning: "脚印", distractors: ["fingerprint", "birthday", "postcard"] },
      middle: { en: "Someone entered the locked archive without leaving a trace.", zh: "有人闯入了上锁的档案馆，却几乎没留下痕迹。", cue: "侦探 · 犯罪或闯入现场留下的蛛丝马迹", targetWord: "trace", phonetic: "/treɪs/", meaning: "痕迹", distractors: ["trade", "train", "trick"] },
      high: { en: "The sealed archive showed subtle signs of deliberate intrusion.", zh: "密封档案馆内露出了蓄意闯入的细微迹象。", cue: "名词 · 未经允许强行潜入", targetWord: "intrusion", phonetic: "/ɪnˈtruːʒn/", meaning: "闯入；入侵", distractors: ["illusion", "conclusion", "inclusion"] },
    },
  },
  {
    beeBubble: "我是昨晚最后一个锁门的证人，我的口供哪儿会有毛病？",
    beeBubbleEn: "I was the last witness locking up last night—what flaw could my account possibly have?",
    narrationEn: "Testimony: Comparing the witness account against the security log.",
    chargeMs: 12000,
    levels: {
      primary: { en: "The man says he saw nobody last night.", zh: "那个人声称自己昨晚谁也没看见。", cue: "时间 · 太阳落山后的夜晚", targetWord: "night", phonetic: "/naɪt/", meaning: "夜晚", distractors: ["apple", "chair", "horse"] },
      ket: { en: "The guard's story does not match the camera record.", zh: "值班员的说法和监控记录对不上。", cue: "动词 · 两份信息相互吻合一致", targetWord: "match", phonetic: "/mætʃ/", meaning: "匹配；吻合", distractors: ["catch", "watch", "teach"] },
      middle: { en: "One detail in the witness statement seemed clearly false.", zh: "目击者证词中的一处细节显得明显虚假。", cue: "名词 · 案情调查中的书面或口头陈述", targetWord: "statement", phonetic: "/ˈsteɪtmənt/", meaning: "陈述；证词", distractors: ["apartment", "instrument", "agreement"] },
      high: { en: "A glaring discrepancy emerged between his testimony and the logbook.", zh: "他的证词与登记簿之间出现了一处刺眼的矛盾差异。", cue: "名词 · 两份记录之间不一致的出入", targetWord: "discrepancy", phonetic: "/dɪˈskrepənsi/", meaning: "差异；矛盾", distractors: ["efficiency", "frequency", "emergency"] },
    },
  },
  {
    beeBubble: "监控刚好在十一点断电三分钟，你拿什么证明有人篡改了记录？",
    beeBubbleEn: "The cameras went dark for three minutes at eleven—how can you prove anyone altered the log?",
    narrationEn: "Blackout: Inspecting a suspicious three-minute gap in the digital clock.",
    chargeMs: 12500,
    levels: {
      primary: { en: "The lights went out for three minutes.", zh: "大厅里的灯光熄灭了整整三分钟。", cue: "名词 · 控制电灯开关与亮度的光线", targetWord: "light", phonetic: "/laɪt/", meaning: "灯光", distractors: ["bread", "water", "shirt"] },
      ket: { en: "That sudden power cut looks very strange to us.", zh: "那次突然停电在我们看来实在太可疑了。", cue: "形容词 · 异于寻常、让人起疑的", targetWord: "strange", phonetic: "/streɪndʒ/", meaning: "奇怪的；可疑的", distractors: ["strong", "straight", "simple"] },
      middle: { en: "A deliberate power failure looked far too convenient to be random.", zh: "一场精准卡点的断电，巧合得不像是随机事故。", cue: "形容词 · 经过事先算计、蓄意为之的", targetWord: "deliberate", phonetic: "/dɪˈlɪbərət/", meaning: "故意的；蓄意的", distractors: ["separate", "accurate", "desperate"] },
      high: { en: "That timed outage provided the suspect with a fabricated alibi.", zh: "那次卡点断电恰好为嫌疑人制造了伪造的不在场证明。", cue: "名词 · 证明自己案发时不在现场的证据", targetWord: "alibi", phonetic: "/ˈæləbaɪ/", meaning: "不在场证明", distractors: ["agenda", "criteria", "dilemma"] },
    },
  },
  {
    beeBubble: "别光嘴上说！把现场最硬核的那件物证指出来给我瞧瞧！",
    beeBubbleEn: "Talk is cheap! Point straight to the one piece of hard physical proof on the floor!",
    narrationEn: "Discovery: Spotting a metallic object dropped beside the desk.",
    chargeMs: 13000,
    levels: {
      primary: { en: "{pet} picks up a silver key near the desk.", zh: "{pet}在书桌旁捡起了一把银钥匙。", cue: "物件 · 用来打开门锁的金属钥匙", targetWord: "key", phonetic: "/kiː/", meaning: "钥匙", distractors: ["cup", "hat", "map"] },
      ket: { en: "{pet} discovers a broken watch lying under the table.", zh: "{pet}在桌底发现了一块摔碎表盘的手表。", cue: "动词 · 经过仔细搜寻后发现", targetWord: "discover", phonetic: "/dɪˈskʌvə(r)/", meaning: "发现", distractors: ["discuss", "deliver", "develop"] },
      middle: { en: "{pet} uncovered a hidden magnetic badge beneath the carpet.", zh: "{pet}在地毯下翻出了一枚隐藏的磁卡徽章。", cue: "动词 · 揭开并查出掩盖在下面的物证", targetWord: "uncover", phonetic: "/ʌnˈkʌvə(r)/", meaning: "揭露；发现", distractors: ["recover", "deliver", "consider"] },
      high: { en: "{pet} retrieved an encrypted drive that proved decisive in the case.", zh: "{pet}起获了一枚对全案起决定作用的加密硬盘。", cue: "形容词 · 一锤定音、起决定性作用的", targetWord: "decisive", phonetic: "/dɪˈsaɪsɪv/", meaning: "决定性的", distractors: ["defensive", "expensive", "sensitive"] },
    },
  },
  {
    beeBubble: "唔……连那枚加密硬盘都被你找出来了，钟楼暗码长廊的门为你敞开！",
    beeBubbleEn: "Ugh... you even found that encrypted drive. The Cipher Gallery awaits your next move!",
    narrationEn: "Lead: Tracing the suspect's route toward the upper clocktower.",
    chargeMs: 12500,
    levels: {
      primary: { en: "Now we know who took the clock part.", zh: "现在我们知道是谁拿走了钟表零件。", cue: "动词 · 掌握并了解事情的真相", targetWord: "know", phonetic: "/nəʊ/", meaning: "知道", distractors: ["blow", "grow", "show"] },
      ket: { en: "The trail leads straight toward the upper tower.", zh: "所有踪迹直指上方的钟楼大厅。", cue: "名词 · 调查后顺着往前追踪的痕迹", targetWord: "trail", phonetic: "/treɪl/", meaning: "踪迹；小径", distractors: ["train", "treat", "trick"] },
      middle: { en: "Every clue points straight to the mastermind inside the tower.", zh: "所有线索都直指钟楼内部的幕后主使。", cue: "动词 · 明确指向某个目标", targetWord: "point", phonetic: "/pɔɪnt/", meaning: "指向", distractors: ["paint", "print", "plant"] },
      high: { en: "This breakthrough exposes the motive behind the entire conspiracy.", zh: "这一突破彻底揭开了整场阴谋背后的真实动机。", cue: "名词 · 促使人采取行动的内在动机", targetWord: "motive", phonetic: "/ˈməʊtɪv/", meaning: "动机", distractors: ["native", "active", "notice"] },
    },
  },
];

// ============================================================================
// 四、高中推理专属新玩法：ch2_yt_rebuttal（控辩交锋 · 逻辑反驳战）
// ============================================================================

export const YT_REBUTTAL_ROUNDS: RebuttalRoundRaw[] = [
  {
    id: "ytr1",
    tag: "时间线矛盾",
    opponentBubble: "“证人声称十一点见过嫌疑人在广场散步——这完全合情合理！”",
    opponentBubbleEn: "The witness claims she saw the suspect strolling outside at eleven—totally plausible!",
    claimEn: "The guard's entry log shows the suspect never left the archive between 10:45 and 11:30, so the plaza sighting cannot stand.",
    claimZh: "门禁记录显示嫌疑人 10:45 至 11:30 从未离开档案馆，因此广场目击证言无法成立。",
    flawHint: "两份记录在时间上互相冲突打架，选出意为「与……相矛盾/反驳」的动词！",
    counterEn: "The entry log directly contradicts the witness's plaza sighting.",
    counterZh: "门禁记录直接与目击者的广场目击证言相矛盾。",
    targetWord: "contradict",
    phonetic: "/ˌkɒntrəˈdɪkt/",
    meaning: "反驳；与……矛盾",
    verdictZh: "contradict 表示“与……相矛盾/反驳”；contribute(贡献)、construct(建造)、convince(说服)均不符合冲突语境。",
    distractors: ["contribute", "construct", "convince"],
    timeLimitMs: 19000,
  },
  {
    id: "ytr2",
    tag: "无据臆测",
    opponentBubble: "“既然走廊没监控，那就一定是你们自己弄丢了密钥！”",
    opponentBubbleEn: "Since there are no cameras there, you obviously lost the master key yourselves!",
    claimEn: "The prosecutor offers zero physical proof for blaming you—this accusation rests on pure guesswork.",
    claimZh: "控方拿不出任何物证就归咎于你，这项指控纯粹建立在臆测之上。",
    flawHint: "对方指控毫无事实依据，选出意为「毫无根据的、空穴来风的」形容词！",
    counterEn: "Your accusation is completely unfounded without any evidence.",
    counterZh: "没有任何证据支撑，你的指控完全是毫无根据的。",
    targetWord: "unfounded",
    phonetic: "/ʌnˈfaʊndɪd/",
    meaning: "毫无根据的",
    verdictZh: "unfounded(un + found 基础)意为“没有事实根据的”；unavoidable(不可避免)、unforgettable(难忘)、unfamiliar(不熟悉)均不表达无据。",
    distractors: ["unavoidable", "unforgettable", "unfamiliar"],
    timeLimitMs: 19000,
  },
  {
    id: "ytr3",
    tag: "证据佐证",
    opponentBubble: "“光凭一份匿名纸条就想洗清嫌疑？未免太天真了！”",
    opponentBubbleEn: "Hoping one anonymous note clears your name? How naive!",
    claimEn: "One standalone memo is weak unless independent digital logs back up the exact same timeline.",
    claimZh: "单凭一份孤立便条说服力有限，除非有独立的电子日志为同一时间线提供佐证。",
    flawHint: "需要另外的独立物证来印证支持同一个事实，选出意为「佐证；证实」的动词！",
    counterEn: "The server logs corroborate our timeline down to the second.",
    counterZh: "服务器日志精确到秒地佐证了我们的时间线。",
    targetWord: "corroborate",
    phonetic: "/kəˈrɒbəreɪt/",
    meaning: "佐证；证实",
    verdictZh: "corroborate 专指用独立新证据“佐证/印证”已有陈述；collaborate(合作)、celebrate(庆祝)、compensate(补偿)词义完全不同。",
    distractors: ["collaborate", "celebrate", "compensate"],
    timeLimitMs: 20000,
  },
  {
    id: "ytr4",
    tag: "伪造拆穿",
    opponentBubble: "“这份签收单字迹工整、印章清晰，怎么可能有假？”",
    opponentBubbleEn: "This receipt looks neat and stamped—how could it possibly be fake?",
    claimEn: "The ink date is two days newer than the printer model itself, proving someone made up this document.",
    claimZh: "墨水检测日期比那台打印机出厂还晚两天，证明有人刻意编造了这份文件。",
    flawHint: "对方提交了人为捏造的假文件，选出意为「伪造；捏造」的动词！",
    counterEn: "Someone clearly fabricated this receipt after the blackout.",
    counterZh: "显然有人在停电之后伪造了这张签收单。",
    targetWord: "fabricate",
    phonetic: "/ˈfæbrɪkeɪt/",
    meaning: "伪造；捏造",
    verdictZh: "fabricate 指“捏造假文件/假证词”；facilitate(促进)、fascinate(迷住)、fluctuate(波动)均非伪造。",
    distractors: ["facilitate", "fascinate", "fluctuate"],
    timeLimitMs: 19000,
  },
  {
    id: "ytr5",
    tag: "公正裁量",
    opponentBubble: "“本庭的裁决向来只听控方首席的意见，你服不服？”",
    opponentBubbleEn: "This bench always sides with the senior prosecutor—do you accept that?",
    claimEn: "A fair tribunal must weigh evidence from both sides without favoring either party.",
    claimZh: "公正的法庭必须不偏不倚地权衡双方证据，不能偏袒任何一方。",
    flawHint: "驳斥偏袒，选出意为「公正的；不偏不倚的」核心形容词！",
    counterEn: "Every ruling in this hall must remain strictly impartial.",
    counterZh: "礼堂里的每一项裁决都必须保持绝对公正不偏。",
    targetWord: "impartial",
    phonetic: "/ɪmˈpɑːʃl/",
    meaning: "公正的；不偏袒的",
    verdictZh: "impartial(im-不 + partial偏心)意为“公正无私的”；impatient(不耐烦)、improper(不当)、identical(完全相同)均不表公正。",
    distractors: ["impatient", "improper", "identical"],
    timeLimitMs: 19000,
  },
];

// ============================================================================
// 五、雅思环球实战主线关卡 1：ch1_gl_airport（国际枢纽 · 入境与行程应急）
// ============================================================================

export const GL_AIRPORT_BEATS: TierBeatRaw[] = [
  {
    beeBubble: "请出示登机牌与申报单——你的行李似乎被送去了另一座航站楼！",
    beeBubbleEn: "Boarding pass and customs form, please—your luggage may have been routed to another terminal!",
    narrationEn: "Departure Gate: Locating the right check-in counter at an international hub.",
    chargeMs: 12000,
    levels: {
      primary: { en: "We wait for our plane inside the big airport.", zh: "我们在大机场里等待起飞的飞机。", cue: "交通 · 飞机起降与乘机的大楼", targetWord: "airport", phonetic: "/ˈeəpɔːt/", meaning: "机场", distractors: ["station", "garden", "kitchen"] },
      ket: { en: "Every passenger must check their boarding pass at the gate.", zh: "每位乘客都必须在登机口核对登机牌。", cue: "旅行 · 乘坐飞机或火车的旅客", targetWord: "passenger", phonetic: "/ˈpæsɪndʒə(r)/", meaning: "乘客", distractors: ["manager", "teenager", "stranger"] },
      middle: { en: "International flights depart from the newly built southern terminal.", zh: "国际航班从新建的南航站楼准时起飞。", cue: "航空 · 机场办理登机与到达的航站楼", targetWord: "terminal", phonetic: "/ˈtɜːmɪnl/", meaning: "航站楼", distractors: ["festival", "hospital", "material"] },
      high: { en: "Due to dense fog, our connecting flight faced an unexpected itinerary change.", zh: "受浓雾影响，我们的联程航班遭遇了意外的行程变更。", cue: "雅思旅行 · 详细记录航程与日程的行程单", targetWord: "itinerary", phonetic: "/aɪˈtɪnərəri/", meaning: "行程单", distractors: ["inventory", "territory", "directory"] },
    },
  },
  {
    beeBubble: "边检通道排队很长，请准确说明你本次入境的访问事由。",
    beeBubbleEn: "The border queue is moving fast—state the exact purpose of your stay clearly.",
    narrationEn: "Customs Desk: Answering routine entry questions politely and clearly.",
    chargeMs: 12000,
    levels: {
      primary: { en: "I bring my blue passport for the long trip.", zh: "我带着蓝色护照踏上这趟长途旅行。", cue: "证件 · 出国旅行必备的身份小本子", targetWord: "passport", phonetic: "/ˈpɑːspɔːt/", meaning: "护照", distractors: ["postcard", "notebook", "homework"] },
      ket: { en: "The officer checks our visa before stamping the page.", zh: "边检官在盖章前仔细核对我们的签证。", cue: "出境 · 准许入境某国的官方签证", targetWord: "visa", phonetic: "/ˈviːzə/", meaning: "签证", distractors: ["sofa", "menu", "coin"] },
      middle: { en: "All travelers must declare any restricted items at customs.", zh: "所有旅客在海关都必须申报受限携带物品。", cue: "动词 · 向海关如实申报物品", targetWord: "declare", phonetic: "/dɪˈkleə(r)/", meaning: "申报；声明", distractors: ["deliver", "describe", "decrease"] },
      high: { en: "I am attending an international symposium on sustainable urban planning.", zh: "我此行是受邀参加一场关于可持续城市规划的国际专题研讨会。", cue: "雅思学术 · 专家学者齐聚的专业研讨会", targetWord: "symposium", phonetic: "/sɪmˈpəʊziəm/", meaning: "专题研讨会", distractors: ["stadium", "museum", "curriculum"] },
    },
  },
  {
    beeBubble: "转机时间只剩二十五分钟了，行李挂失柜台要怎么高效沟通？",
    beeBubbleEn: "Only twenty-five minutes before boarding—how will you sort out that missing bag quickly?",
    narrationEn: "Baggage Claim: Filing an urgent report at the lost suitcase counter.",
    chargeMs: 12500,
    levels: {
      primary: { en: "My yellow bag is missing near the belt.", zh: "我的黄色行李袋在传送带旁不见了。", cue: "形容词 · 找不到了、丢失了", targetWord: "missing", phonetic: "/ˈmɪsɪŋ/", meaning: "丢失的", distractors: ["morning", "reading", "singing"] },
      ket: { en: "We fill in a form to track our delayed luggage.", zh: "我们填写表格来追踪延误的行李。", cue: "旅行 · 出行携带的大小行李箱包总称", targetWord: "luggage", phonetic: "/ˈlʌɡɪdʒ/", meaning: "行李", distractors: ["message", "village", "cabbage"] },
      middle: { en: "The airline promised to compensate passengers for delayed bags.", zh: "航空公司承诺为延误行李的旅客提供赔偿。", cue: "动词 · 对损失给予赔付补偿", targetWord: "compensate", phonetic: "/ˈkɒmpenseɪt/", meaning: "赔偿；补偿", distractors: ["celebrate", "concentrate", "communicate"] },
      high: { en: "The ground staff agreed to expedite delivery directly to our hotel.", zh: "地勤人员同意加快流程，将行李直接派送至我们下榻的酒店。", cue: "动词 · 加快处理或推进速度", targetWord: "expedite", phonetic: "/ˈekspədaɪt/", meaning: "加快；加速办理", distractors: ["hesitate", "illustrate", "emigrate"] },
    },
  },
  {
    beeBubble: "下一班接驳航班刚取消，柜台提出两种改签方案——你选哪句来交涉？",
    beeBubbleEn: "The next shuttle flight was just canceled—negotiate the best rebooking option right now!",
    narrationEn: "Rebooking: Requesting a fair replacement seat without added fees.",
    chargeMs: 13000,
    levels: {
      primary: { en: "Please help us change to the next flight.", zh: "请帮我们改签到下一班飞机。", cue: "动词 · 更换或调整原来的安排", targetWord: "change", phonetic: "/tʃeɪndʒ/", meaning: "更换；改变", distractors: ["choose", "check", "clean"] },
      ket: { en: "Could you offer a direct flight at no extra cost?", zh: "请问您能免费为我们安排直飞航班吗？", cue: "形容词 · 无需额外增加费用或数量的", targetWord: "extra", phonetic: "/ˈekstrə/", meaning: "额外的", distractors: ["exact", "empty", "early"] },
      middle: { en: "We requested an alternative route that arrives before noon.", zh: "我们申请了一条能在中午前抵达的替代航线。", cue: "形容词 · 可供替代选择的", targetWord: "alternative", phonetic: "/ɔːlˈtɜːnətɪv/", meaning: "替代的；备选的", distractors: ["attractive", "collective", "protective"] },
      high: { en: "Given the carrier delay, waiving the transfer fee is entirely justified.", zh: "鉴于系承运方延误，免除改签手续费完全合情合理。", cue: "动词 · 主动免除费用或限制", targetWord: "waive", phonetic: "/weɪv/", meaning: "免除；放弃收取", distractors: ["weave", "carve", "serve"] },
    },
  },
  {
    beeBubble: "沟通精准又得体！这是加急登机凭证，峰会研讨大厅见！",
    beeBubbleEn: "Crisp and diplomatic! Here is your priority pass—see you at the summit seminar hall!",
    narrationEn: "Boarding: Priority clearance granted after smooth negotiation.",
    chargeMs: 12500,
    levels: {
      primary: { en: "Everything is ready and we walk to gate nine.", zh: "一切妥当，我们走向九号登机口。", cue: "机场 · 旅客排队登机的大门", targetWord: "gate", phonetic: "/ɡeɪt/", meaning: "登机口；大门", distractors: ["cake", "kite", "lake"] },
      ket: { en: "Our smooth communication saved almost two hours.", zh: "顺畅的沟通帮我们足足省下了近两个小时。", cue: "名词 · 彼此之间的交流沟通", targetWord: "communication", phonetic: "/kəˌmjuːnɪˈkeɪʃn/", meaning: "沟通；交流", distractors: ["celebration", "information", "invitation"] },
      middle: { en: "Polite persistence helped us secure the final priority seat.", zh: "礼貌而坚定的沟通帮我们争取到了最后一张优先座位。", cue: "名词 · 面对困难不轻易放弃的坚持", targetWord: "persistence", phonetic: "/pəˈsɪstəns/", meaning: "坚持", distractors: ["resistance", "existence", "assistance"] },
      high: { en: "With boarding confirmed, our transit proved remarkably seamless.", zh: "登机手续确认完毕，整段中转衔接得格外顺畅无缝。", cue: "形容词 · 毫无阻滞、无缝衔接的", targetWord: "seamless", phonetic: "/ˈsiːmləs/", meaning: "无缝的；顺畅的", distractors: ["ceaseless", "reckless", "priceless"] },
    },
  },
];

// ============================================================================
// 六、雅思环球实战主线关卡 2：ch1_gl_seminar（海外研讨会 · 论文开题质询）
// ============================================================================

export const GL_SEMINAR_BEATS: TierBeatRaw[] = [
  {
    beeBubble: "欢迎来到学术研讨厅。先用一句话点出你这份研究的核心空白！",
    beeBubbleEn: "Welcome to the seminar hall. State the core gap your paper addresses in one sentence!",
    narrationEn: "Opening: Framing a clear research question before the academic panel.",
    chargeMs: 12000,
    levels: {
      primary: { en: "Our group reads many books for the study.", zh: "我们小组为这项研究阅读了很多书籍。", cue: "名词 · 认真学习或调查的研究", targetWord: "study", phonetic: "/ˈstʌdi/", meaning: "研究；学习", distractors: ["story", "party", "candy"] },
      ket: { en: "This project aims to solve a common traffic problem.", zh: "这个项目旨在解决一个常见的交通难题。", cue: "名词 · 有计划开展的课题项目", targetWord: "project", phonetic: "/ˈprɒdʒekt/", meaning: "项目；课题", distractors: ["product", "present", "promise"] },
      middle: { en: "Previous surveys largely overlooked rural energy demand.", zh: "以往的调研在很大程度上忽视了乡村能源需求。", cue: "动词 · 未能注意到而忽略过去", targetWord: "overlook", phonetic: "/ˌəʊvəˈlʊk/", meaning: "忽视；忽略", distractors: ["overcome", "undertake", "understand"] },
      high: { en: "Existing literature reveals a striking discrepancy in long-term climate models.", zh: "现有文献揭示出长期气候模型之间存在显著分歧。", cue: "雅思学术 · 某领域已发表的学术文献总称", targetWord: "literature", phonetic: "/ˈlɪtrətʃə(r)/", meaning: "学术文献；著作", distractors: ["temperature", "architecture", "agriculture"] },
    },
  },
  {
    beeBubble: "等等，你的实验样本只有三十人——如何说服评审团它具备代表性？",
    beeBubbleEn: "Hold on, your pilot sample is only thirty participants—how do you defend its validity?",
    narrationEn: "Methodology: Defending sampling size and fairness control under review.",
    chargeMs: 12500,
    levels: {
      primary: { en: "We ask thirty students from three different schools.", zh: "我们询问了来自三所不同学校的三十名学生。", cue: "形容词 · 互不相同的、多样的", targetWord: "different", phonetic: "/ˈdɪfrənt/", meaning: "不同的", distractors: ["difficult", "delicious", "dangerous"] },
      ket: { en: "We collect clean data from three age groups.", zh: "我们从三个年龄段采集了可靠数据。", cue: "科研 · 调查统计得到的原始数据", targetWord: "data", phonetic: "/ˈdeɪtə/", meaning: "数据", distractors: ["date", "gate", "rate"] },
      middle: { en: "Random selection helped reduce bias across every sample group.", zh: "随机抽样帮助我们在各样本组中减少了偏差。", cue: "名词 · 倾向于某一方的不客观偏差", targetWord: "bias", phonetic: "/ˈbaɪəs/", meaning: "偏差；偏见", distractors: ["basis", "bonus", "chaos"] },
      high: { en: "Triangulating qualitative interviews with census figures strengthens validity.", zh: "将质性访谈与人口普查数据三角互证，可显著增强效度。", cue: "名词 · 研究结果站得住脚的效度/有效性", targetWord: "validity", phonetic: "/vəˈlɪdəti/", meaning: "有效性；效度", distractors: ["variety", "velocity", "vicinity"] },
    },
  },
  {
    beeBubble: "就算数据真实，相关性也不等于因果——你凭什么断定 A 导致了 B？",
    beeBubbleEn: "Even with clean numbers, association is not causation—what backs your causal claim?",
    narrationEn: "Analysis: Separating mere statistical overlap from genuine effect.",
    chargeMs: 13000,
    levels: {
      primary: { en: "Warm weather helps the green plants grow fast.", zh: "温暖的天气帮助绿色植物快速生长。", cue: "名词 · 晴雨冷暖的天气变化", targetWord: "weather", phonetic: "/ˈweðə(r)/", meaning: "天气", distractors: ["teacher", "brother", "sweater"] },
      ket: { en: "Heavy rain is the main cause of the wet road.", zh: "大雨是路面湿滑的主要原因。", cue: "名词 · 引发某种结果的起因", targetWord: "cause", phonetic: "/kɔːz/", meaning: "原因", distractors: ["pause", "sauce", "house"] },
      middle: { en: "Controlled experiments confirm a direct link between sleep and focus.", zh: "对照实验证实了睡眠与专注度之间的直接关联。", cue: "名词 · 两件事物之间的联系", targetWord: "link", phonetic: "/lɪŋk/", meaning: "关联；联系", distractors: ["list", "line", "lock"] },
      high: { en: "Longitudinal tracking distinguishes genuine causation from mere correlation.", zh: "纵向追踪研究能够将真正的因果关系与单纯的相关性区分开来。", cue: "名词 · 两个变量同步变化的相关性", targetWord: "correlation", phonetic: "/ˌkɒrəˈleɪʃn/", meaning: "相关性", distractors: ["cooperation", "conservation", "constitution"] },
    },
  },
  {
    beeBubble: "同行评审指出了一个外部变量干扰，你的结论打算怎么修正边界？",
    beeBubbleEn: "Peer reviewers flagged an external factor—how will you refine your conclusion?",
    narrationEn: "Revision: Qualifying claims carefully to satisfy peer review.",
    chargeMs: 13000,
    levels: {
      primary: { en: "We check our report again and fix two lines.", zh: "我们重新检查了报告，修改了两处内容。", cue: "动词 · 把写错或不妥的地方改好", targetWord: "fix", phonetic: "/fɪks/", meaning: "修正；修理", distractors: ["mix", "six", "box"] },
      ket: { en: "Our final report clearly notes the main limit.", zh: "我们的终稿清晰注明了主要局限性。", cue: "名词 · 研究范围或能力的限制边界", targetWord: "limit", phonetic: "/ˈlɪmɪt/", meaning: "限制", distractors: ["pilot", "habit", "visit"] },
      middle: { en: "We must revise the claim to reflect seasonal variations.", zh: "我们必须修订论断，以体现季节波动带来的影响。", cue: "动词 · 根据反馈修改完善文稿", targetWord: "revise", phonetic: "/rɪˈvaɪz/", meaning: "修订；修改", distractors: ["review", "remind", "remain"] },
      high: { en: "We tempered our projection to account for unforeseen macroeconomic shifts.", zh: "我们审慎调校了预测边界，以纳入不可预见的宏观经济波动。", cue: "形容词 · 事先未能预料到的", targetWord: "unforeseen", phonetic: "/ˌʌnfɔːˈsiːn/", meaning: "未预见到的", distractors: ["unbroken", "unspoken", "unwritten"] },
    },
  },
  {
    beeBubble: "论点严谨、边界清晰！这篇开题报告全票通过，去准备商业谈判圆桌吧！",
    beeBubbleEn: "Rigorous and well-bounded! Your proposal passes unanimously—head to the negotiation table!",
    narrationEn: "Approval: Winning full-panel endorsement from the academic board.",
    chargeMs: 12500,
    levels: {
      primary: { en: "All teachers smile and clap for our good work.", zh: "所有老师都微笑着为我们的出色成果鼓掌。", cue: "动作 · 双手相拍表示赞许祝贺", targetWord: "clap", phonetic: "/klæp/", meaning: "鼓掌", distractors: ["drop", "stop", "snap"] },
      ket: { en: "Every judge gives positive support to our final plan.", zh: "每一位评委都对我们的最终方案给予肯定支持。", cue: "名词 · 赞同并给予帮助的支持", targetWord: "support", phonetic: "/səˈpɔːt/", meaning: "支持", distractors: ["report", "export", "import"] },
      middle: { en: "The committee reached complete agreement on funding the trial.", zh: "委员会就资助这项试验达成了完全一致。", cue: "名词 · 各方共同认可的一致意见", targetWord: "agreement", phonetic: "/əˈɡriːmənt/", meaning: "一致；协议", distractors: ["argument", "achievement", "amusement"] },
      high: { en: "The panel delivered a unanimous endorsement of our empirical framework.", zh: "评审团对我们的实证研究框架给予了一致背书通过。", cue: "形容词 · 全体一致通过的", targetWord: "unanimous", phonetic: "/juːˈnænɪməs/", meaning: "全体一致的", distractors: ["anonymous", "ambiguous", "continuous"] },
    },
  },
];

// ============================================================================
// 七、雅思环球实战新玩法：ch2_gl_negotiation（跨国圆桌 · 商业立场反驳战）
// ============================================================================

export const GL_REBUTTAL_ROUNDS: RebuttalRoundRaw[] = [
  {
    id: "glr1",
    tag: "短视决策反驳",
    opponentBubble: "“砍掉全部研发预算，明年财报利润率立刻就能好看三个点！”",
    opponentBubbleEn: "Slash the entire R&D budget and next year's profit margin jumps overnight!",
    claimEn: "Cutting long-term research funding saves cash today, yet starves tomorrow's core products and backfires badly.",
    claimZh: "削减长期研发投入虽能短期省钱，却会断送未来核心产品，最终适得其反。",
    flawHint: "对方方案不仅无效反而带来更糟后果，选出意为「适得其反的」核心词！",
    counterEn: "Slashing research budgets is deeply counterproductive in the long run.",
    counterZh: "从长远来看，砍掉研发预算是极其适得其反的。",
    targetWord: "counterproductive",
    phonetic: "/ˌkaʊntəprəˈdʌktɪv/",
    meaning: "适得其反的",
    verdictZh: "counterproductive(counter反向 + productive产生)意为“适得其反的”；comprehensive(全面的)、competitive(有竞争力的)、conservative(保守的)均无此意。",
    distractors: ["comprehensive", "competitive", "conservative"],
    timeLimitMs: 20000,
  },
  {
    id: "glr2",
    tag: "风险缓释对策",
    opponentBubble: "“供应链永远存在不确定性，所以我们干脆什么预案都别做了！”",
    opponentBubbleEn: "Supply chains always carry uncertainty, so why bother building contingency plans?",
    claimEn: "While global shipping risks cannot vanish entirely, smart backup sourcing can sharply lessen the damage.",
    claimZh: "尽管全球航运风险无法彻底消失，灵活的备用采购却能大幅减轻损失。",
    flawHint: "我们无法消灭风险但可以缓解减轻损害，选出雅思高频动词「减轻；缓和」！",
    counterEn: "Dual-sourcing helps mitigate supply disruption across regions.",
    counterZh: "双轨采购有助减轻跨区域供应链中断带来的冲击。",
    targetWord: "mitigate",
    phonetic: "/ˈmɪtɪɡeɪt/",
    meaning: "减轻；缓和",
    verdictZh: "mitigate 是雅思环境与商业高频词，意为“减轻/缓和(风险或危害)”；imitate(模仿)、irritate(激怒)、hesitate(犹豫)语义无关。",
    distractors: ["imitate", "irritate", "hesitate"],
    timeLimitMs: 19000,
  },
  {
    id: "glr3",
    tag: "环保长期主义",
    opponentBubble: "“先把森林和淡水资源透支换产值，环保以后再说！”",
    opponentBubbleEn: "Drain local timber and water for quick output now—worry about ecology later!",
    claimEn: "Depleting non-renewable ecosystems destroys future supply, whereas green operations stay viable for decades.",
    claimZh: "透支不可再生生态会摧毁未来供应，而绿色运营才能维持数十年的生机。",
    flawHint: "反驳掠夺式开发，选出雅思核心形容词「可持续的」！",
    counterEn: "True growth requires a sustainable model rather than short-term extraction.",
    counterZh: "真正的增长需要可持续模式，而非短视的掠夺式开采。",
    targetWord: "sustainable",
    phonetic: "/səˈsteɪnəbl/",
    meaning: "可持续的",
    verdictZh: "sustainable 意为“可持续的”；substantial(大量的)、susceptible(易受影响的)、superficial(肤浅的)均不匹配环保长期主义。",
    distractors: ["substantial", "susceptible", "superficial"],
    timeLimitMs: 19000,
  },
  {
    id: "glr4",
    tag: "数据隐私合规",
    opponentBubble: "“把用户数据采集条款写得晦涩点、藏在角落里不就省事了？”",
    opponentBubbleEn: "Bury those data-tracking clauses in fine print so nobody bothers reading them!",
    claimEn: "Hiding privacy policies triggers regulatory fines and ruins trust; clear, open disclosure is essential.",
    claimZh: "隐藏隐私条款会招致监管重罚并摧毁信任，清晰公开的披露至关重要。",
    flawHint: "驳斥暗箱操作，选出意为「透明公开的」核心商务词汇！",
    counterEn: "Our platform must stay fully transparent about how user data is handled.",
    counterZh: "我们的平台必须对用户数据处理方式保持完全透明。",
    targetWord: "transparent",
    phonetic: "/trænsˈpærənt/",
    meaning: "透明的；公开的",
    verdictZh: "transparent 在商业与合规语境中意为“公开透明的”；temporary(临时的)、tremendous(巨大的)、traditional(传统的)均不合题意。",
    distractors: ["temporary", "tremendous", "traditional"],
    timeLimitMs: 19000,
  },
  {
    id: "glr5",
    tag: "转型紧迫论证",
    opponentBubble: "“照旧沿用二十年前的手工老办法，照样稳稳当当！”",
    opponentBubbleEn: "Stick with twenty-year-old manual routines—why change a comfortable habit?",
    claimEn: "Rapid AI and green-energy shifts are happening at a scale never seen in history before.",
    claimZh: "人工智能与绿色能源转型正在以历史上前所未见的规模席卷而来。",
    flawHint: "说明当今变革规模之空前，选出雅思高分形容词「史无前例的」！",
    counterEn: "Industry faces an unprecedented wave of technological transition.",
    counterZh: "整个行业正面临一场史无前例的技术转型浪潮。",
    targetWord: "unprecedented",
    phonetic: "/ʌnˈpresɪdentɪd/",
    meaning: "史无前例的",
    verdictZh: "unprecedented(un + precedent先例)意为“前所未有的”；unpredictable(不可预测)、uncomfortable(不舒服)、unintentional(无意的)均非“无先例”。",
    distractors: ["unpredictable", "uncomfortable", "unintentional"],
    timeLimitMs: 20000,
  },
];

// ============================================================================
// 八、雅思环球终战 BOSS：ch2_gl_summit（峰会首席评审 · 终极议题交锋）
// ============================================================================

export const GL_SUMMIT_WAVES: Record<"basic" | "advanced", TierWaveRaw[]> = {
  basic: [
    { id: "gl1", nagBubble: "城市规划必须优先保护「环境」!", nagBubbleEn: "Urban growth must protect the natural world around us!", meaningHint: "环境", correctWord: "environment", distractors: ["entertainment", "equipment", "experiment"], speed: 48 },
    { id: "gl2", nagBubble: "用真实统计支撑你的「报告」!", nagBubbleEn: "Support your briefing with verified official figures!", meaningHint: "报告", correctWord: "report", distractors: ["resort", "export", "import"], speed: 52 },
    { id: "gl3", nagBubble: "跨国项目需要高效「合作」!", nagBubbleEn: "Cross-border teams succeed only through joint effort!", meaningHint: "合作", correctWord: "cooperate", distractors: ["celebrate", "decorate", "separate"], speed: 56 },
    { id: "gl4", nagBubble: "用精准英文提出明确「建议」!", nagBubbleEn: "Deliver a practical recommendation to the council!", meaningHint: "建议", correctWord: "suggestion", distractors: ["situation", "population", "collection"], speed: 60 },
    { id: "gl5", nagBubble: "公共政策必须保持公平「平衡」!", nagBubbleEn: "Public policy needs an even hand between growth and care!", meaningHint: "平衡", correctWord: "balance", distractors: ["distance", "instance", "sentence"], speed: 64 },
    { id: "gl6", nagBubble: "最后关头展示你的国际「视野」!", nagBubbleEn: "Show broad worldwide awareness on the closing panel!", meaningHint: "视野；视角", correctWord: "vision", distractors: ["version", "session", "mission"], speed: 68 },
  ],
  advanced: [
    { id: "gla1", nagBubble: "全球减排需要长期「承诺」!", nagBubbleEn: "Global climate goals demand binding multi-year pledges!", meaningHint: "承诺；投入", correctWord: "commitment", distractors: ["comment", "component", "compartment"], speed: 54 },
    { id: "gla2", nagBubble: "识别政策落地的潜在「障碍」!", nagBubbleEn: "Identify every practical hurdle blocking policy rollout!", meaningHint: "障碍", correctWord: "obstacle", distractors: ["spectacle", "miracle", "article"], speed: 58 },
    { id: "gla3", nagBubble: "确保清洁能源方案「可行」!", nagBubbleEn: "Prove your clean-energy blueprint can actually work at scale!", meaningHint: "可行的", correctWord: "feasible", distractors: ["flexible", "visible", "sensible"], speed: 62 },
    { id: "gla4", nagBubble: "在多重危机中保持「韧性」!", nagBubbleEn: "Build systems strong enough to recover from sharp shocks!", meaningHint: "韧性；恢复力", correctWord: "resilience", distractors: ["reliance", "relevance", "resistance"], speed: 66 },
    { id: "gla5", nagBubble: "用实证逻辑达成多方「共识」!", nagBubbleEn: "Bridge opposing delegations to reach shared agreement!", meaningHint: "共识", correctWord: "consensus", distractors: ["concept", "conflict", "context"], speed: 70 },
    { id: "gla6", nagBubble: "终极评定：立足「全球」格局!", nagBubbleEn: "Final verdict: speak with a truly worldwide outlook!", meaningHint: "全球的", correctWord: "global", distractors: ["local", "verbal", "formal"], speed: 74 },
  ],
};
