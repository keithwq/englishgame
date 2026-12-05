// 纯领域层：v9 三档分龄大地图、生活化非暴力 BOSS 副本、多等级故事剧本注入

export type AgeTier = "fairytale" | "campus" | "youth";
export type AgeModePref = "auto" | AgeTier;
export type BossMechanic = "soothe" | "nag" | "riddle";
export type LevelBand = "primary" | "ket" | "middle" | "high";

export const AGE_TIER_META: Record<
  AgeTier,
  {
    key: AgeTier;
    name: string;
    badge: string;
    workLabel: string;
    desc: string;
    mapImage: string;
  }
> = {
  fairytale: {
    key: "fairytale",
    name: "启蒙童话",
    badge: "低幼童话绘本风",
    workLabel: "双语有声童话绘本",
    desc: "温暖明亮童话故事，温和引导、不含尖锐吐槽",
    mapImage: "/game-art/v9/map-fairytale.svg",
  },
  campus: {
    key: "campus",
    name: "少年吐槽",
    badge: "生活吐槽短剧风",
    workLabel: "吐槽情景短剧",
    desc: "家庭与校园生活槽点，用反唠叨与谜语幽默通关",
    mapImage: "/game-art/v9/map-campus.svg",
  },
  youth: {
    key: "youth",
    name: "青春进阶",
    badge: "学院推理辩论风",
    workLabel: "英文迷你推理档案",
    desc: "海滨学院悬疑推理与辩论交锋，告别低幼感",
    mapImage: "/game-art/v9/map-mystery.svg",
  },
};

export function resolveAgeTier(courseCode: string, ageMode?: string | null): AgeTier {
  if (ageMode === "fairytale" || ageMode === "campus" || ageMode === "youth") {
    return ageMode;
  }
  if (courseCode === "primary") return "fairytale";
  if (courseCode === "high") return "youth";
  return "campus";
}

export function normalizeLevelBand(courseCode: string): LevelBand {
  if (courseCode === "primary" || courseCode === "ket" || courseCode === "middle" || courseCode === "high") {
    return courseCode;
  }
  return "ket";
}

export type BossDef = {
  key: string;
  name: string;
  title: string;
  image: string;
  mechanic: BossMechanic;
  mechanicName: string;
  meterLabel: string;
  introQuote: string;
  defeatQuote: string;
  roastBio: string;
  coinReward: number;
};

export const BOSS_CATALOG: Record<string, BossDef> = {
  boss_bee: {
    key: "boss_bee",
    name: "护蜜小蜜蜂",
    title: "金罐守卫",
    image: "/game-art/v9/boss-bee.svg",
    mechanic: "soothe",
    mechanicName: "顺毛哄宠大作战",
    meterLabel: "开心呼噜值",
    introQuote: "嗡嗡！谁准你靠近我的蜂蜜罐？除非你能说出我最想要的英文宝贝！",
    defeatQuote: "嗡~ 原来你是来交朋友的！这勺蜂蜜分你一半，森林路我让开啦！",
    roastBio: "表面鼓着腮帮子守蜜罐，其实只要一句甜甜的英文问候就能哄得团团转。",
    coinReward: 35,
  },
  boss_cat: {
    key: "boss_cat",
    name: "拆家大橘猫",
    title: "沙发统治者",
    image: "/game-art/v9/boss-cat.svg",
    mechanic: "soothe",
    mechanicName: "顺毛哄宠大作战",
    meterLabel: "呼噜满足度",
    introQuote: "喵呜！毛线球归我，沙发归我！答对本喵点名的东西才准出门！",
    defeatQuote: "呼噜呼噜……算你识相，本喵今天心情好，放你和语灵过去吧！",
    roastBio: "家里真正的幕后老板，最擅长在周六早上踩肚子和把作业本推下桌。",
    coinReward: 40,
  },
  boss_teacher: {
    key: "boss_teacher",
    name: "班主任李老师",
    title: "连珠炮大师",
    image: "/game-art/v9/boss-teacher.svg",
    mechanic: "nag",
    mechanicName: "反向唠叨战",
    meterLabel: "老师剩余耐心",
    introQuote: "我看你们今天怎么这么悠闲？词汇记牢了吗？句型会接吗？听我再唠叨三分钟！",
    defeatQuote: "停停停！你这英文接梗比我还流利……行吧，作业免写一行，赶紧往前冲！",
    roastBio: "口头禅是“我就讲最后两分钟”，唯一能让她收住话头的只有你流利的英文反击。",
    coinReward: 50,
  },
  boss_principal: {
    key: "boss_principal",
    name: "谜语老校长",
    title: "钟楼守门人",
    image: "/game-art/v9/boss-principal.svg",
    mechanic: "riddle",
    mechanicName: "谜语大擂台",
    meterLabel: "校长服气值",
    introQuote: "哈哈，想穿过钟楼操场？先接住我这卷压箱底的生活英文谜语再说！",
    defeatQuote: "哎呀呀，竟然连我的终极脑筋急转弯都答上来了！校园大门敞开！",
    roastBio: "口袋里永远揣着金色谜语卷轴，最喜欢在走廊转角突然考人一个冷知识。",
    coinReward: 60,
  },
  boss_examiner: {
    key: "boss_examiner",
    name: "首席辩论考官",
    title: "计时器女王",
    image: "/game-art/v9/boss-examiner.svg",
    mechanic: "riddle",
    mechanicName: "高能辩论交锋",
    meterLabel: "考官认可度",
    introQuote: "秒表已经按下。别用背模板那一套来糊弄我，用精准的逻辑和词汇说服全场！",
    defeatQuote: "精彩的反驳。论据扎实、用词精准——满分通过，礼堂的荣耀属于你们！",
    roastBio: "手持金色秒表从不拖泥带水，表面毒舌严格，遇到真本事时却会第一个鼓掌。",
    coinReward: 70,
  },
};

export type StoryVocab = {
  word: string;
  phonetic: string;
  meaning: string;
};

export type StoryLineVariant = {
  en: string;
  zh: string;
  targetWord: string; // 本幕需要孩子在句子中拼出或点选补全的重点词
  vocab: StoryVocab;
};

export type StoryLineTemplate = {
  sceneHint: string; // 场景小提示
  levels: Partial<Record<LevelBand, StoryLineVariant>> & { ket: StoryLineVariant };
};

export type AdventureNodeDef = {
  key: string;
  worldKey: AgeTier;
  zoneIndex: number;
  zoneTitle: string;
  kind: "story" | "boss";
  title: string;
  subtitle: string;
  x: number; // 地图横向百分比 12-88
  y: number; // 地图纵向百分比 8-92（从下往上推进，所以第 1 关 y 较大）
  coinReward: number;
  bossKey?: string;
  zoneBoss?: boolean;
  storyLines?: StoryLineTemplate[];
};

export type AdventureWorldDef = {
  key: AgeTier;
  title: string;
  mapImage: string;
  zones: { index: number; title: string; subtitle: string }[];
  nodes: AdventureNodeDef[];
};

function line(
  sceneHint: string,
  primary: StoryLineVariant,
  ket: StoryLineVariant,
  middle?: StoryLineVariant,
  high?: StoryLineVariant,
): StoryLineTemplate {
  return {
    sceneHint,
    levels: {
      primary,
      ket,
      middle: middle ?? ket,
      high: high ?? middle ?? ket,
    },
  };
}

export const ADVENTURE_WORLDS: Record<AgeTier, AdventureWorldDef> = {
  fairytale: {
    key: "fairytale",
    title: "阳光童话森林",
    mapImage: "/game-art/v9/map-fairytale.svg",
    zones: [
      { index: 0, title: "蜂蜜草甸", subtitle: "林间小屋与金色大树" },
      { index: 1, title: "彩虹小溪", subtitle: "晶莹溪水与花园小院" },
    ],
    nodes: [
      {
        key: "ft_bee_story",
        worldKey: "fairytale",
        zoneIndex: 0,
        zoneTitle: "蜂蜜草甸",
        kind: "story",
        title: "林间初遇小蜜蜂",
        subtitle: "5 个童话分镜 · 解锁有声绘本",
        x: 34,
        y: 84,
        coinReward: 25,
        storyLines: [
          line(
            "清晨，语灵推开木屋门走进安静的森林。",
            { en: "{pet} walks into a quiet forest.", zh: "{pet}走进了一片安静的森林。", targetWord: "forest", vocab: { word: "forest", phonetic: "/ˈfɒrɪst/", meaning: "森林" } },
            { en: "{pet} steps into a sunny forest in the morning.", zh: "清晨，{pet}走进了阳光洒满的森林。", targetWord: "forest", vocab: { word: "forest", phonetic: "/ˈfɒrɪst/", meaning: "森林" } },
            { en: "At dawn, {pet} wandered into a peaceful forest.", zh: "黎明时分，{pet}漫步走进了一片宁静的森林。", targetWord: "peaceful", vocab: { word: "peaceful", phonetic: "/ˈpiːsfl/", meaning: "宁静的" } },
          ),
          line(
            "抬头一看，大树枝上挂着一只闪闪发亮的蜂巢。",
            { en: "It sees a golden hive on a tree.", zh: "它看见大树上挂着一个金色的蜂巢。", targetWord: "tree", vocab: { word: "tree", phonetic: "/triː/", meaning: "树" } },
            { en: "It notices a shining golden hive high on the oak tree.", zh: "它发现橡树高处挂着一个闪亮的金色蜂巢。", targetWord: "golden", vocab: { word: "golden", phonetic: "/ˈɡəʊldən/", meaning: "金色的" } },
            { en: "High among the branches, a gleaming hive caught its attention.", zh: "高高的树枝间，一座泛着微光的蜂巢吸引了它的注意。", targetWord: "attention", vocab: { word: "attention", phonetic: "/əˈtenʃn/", meaning: "注意" } },
          ),
          line(
            "一只小蜜蜂飞出来，鼓着脸颊看起来有点生气。",
            { en: "A little bee flies out and feels angry.", zh: "一只小蜜蜂飞了出来，看起来有些生气。", targetWord: "angry", vocab: { word: "angry", phonetic: "/ˈæŋɡri/", meaning: "生气的" } },
            { en: "A plump little bee buzzes out and looks worried.", zh: "一只圆滚滚的小蜜蜂嗡嗡飞出来，显得很警惕。", targetWord: "worried", vocab: { word: "worried", phonetic: "/ˈwʌrid/", meaning: "担心的" } },
            { en: "A protective bee darted out to guard its treasure.", zh: "一只尽职的小蜜蜂冲出来守护它的宝贝。", targetWord: "guard", vocab: { word: "guard", phonetic: "/ɡɑːd/", meaning: "守卫" } },
          ),
          line(
            "语灵没有吵架，而是递上一片甜甜的花瓣露水。",
            { en: "{pet} shares a sweet leaf with the bee.", zh: "{pet}把一片甜甜的叶子分享给小蜜蜂。", targetWord: "share", vocab: { word: "share", phonetic: "/ʃeə(r)/", meaning: "分享" } },
            { en: "{pet} gently offers a drop of sweet dew to the bee.", zh: "{pet}温柔地向小蜜蜂递上一滴甜甜的露水。", targetWord: "gentle", vocab: { word: "gentle", phonetic: "/ˈdʒentl/", meaning: "温柔的" } },
            { en: "Instead of arguing, {pet} offered a fresh blossom with kindness.", zh: "{pet}没有争执，而是善意地递上了一朵鲜花。", targetWord: "kindness", vocab: { word: "kindness", phonetic: "/ˈkaɪndnəs/", meaning: "善意" } },
          ),
          line(
            "暖阳下，小蜜蜂笑了，两个小伙伴约定常来玩。",
            { en: "Now they are good friends under the sun.", zh: "现在它们成了阳光下的好朋友。", targetWord: "friend", vocab: { word: "friend", phonetic: "/frend/", meaning: "朋友" } },
            { en: "Soon they become happy friends singing in the meadow.", zh: "很快，它们成了在草甸上唱歌的好朋友。", targetWord: "happy", vocab: { word: "happy", phonetic: "/ˈhæpi/", meaning: "快乐的" } },
            { en: "From that moment, their friendship blossomed across the meadow.", zh: "从那一刻起，它们的友谊在草甸上绽放。", targetWord: "friendship", vocab: { word: "friendship", phonetic: "/ˈfrendʃɪp/", meaning: "友谊" } },
          ),
        ],
      },
      {
        key: "ft_picnic_story",
        worldKey: "fairytale",
        zoneIndex: 0,
        zoneTitle: "蜂蜜草甸",
        kind: "story",
        title: "草地野餐篮",
        subtitle: "4 个童话分镜 · 解锁有声绘本",
        x: 68,
        y: 69,
        coinReward: 25,
        storyLines: [
          line(
            "午后风儿吹过，草地上铺开了格子野餐布。",
            { en: "We put a red blanket on the grass.", zh: "我们在草地上铺了一块红毯子。", targetWord: "grass", vocab: { word: "grass", phonetic: "/ɡrɑːs/", meaning: "草地" } },
            { en: "We spread a bright picnic blanket on the soft grass.", zh: "我们在柔软的草地上铺开了鲜艳的野餐垫。", targetWord: "picnic", vocab: { word: "picnic", phonetic: "/ˈpɪknɪk/", meaning: "野餐" } },
          ),
          line(
            "篮子里装着刚烤好的小面包和甜苹果。",
            { en: "There are sweet apples in the basket.", zh: "篮子里装着甜甜的苹果。", targetWord: "apple", vocab: { word: "apple", phonetic: "/ˈæpl/", meaning: "苹果" } },
            { en: "Warm bread and crisp apples fill the wicker basket.", zh: "热乎乎的面包和脆苹果装满了藤编篮。", targetWord: "basket", vocab: { word: "basket", phonetic: "/ˈbɑːskɪt/", meaning: "篮子" } },
          ),
          line(
            "小蝴蝶闻着香味落在了果汁杯边上。",
            { en: "A blue butterfly sits on the cup.", zh: "一只蓝蝴蝶停在了杯子上。", targetWord: "cup", vocab: { word: "cup", phonetic: "/kʌp/", meaning: "杯子" } },
            { en: "A curious butterfly lands beside the orange juice.", zh: "一只好奇的蝴蝶落在了橙汁旁边。", targetWord: "orange", vocab: { word: "orange", phonetic: "/ˈɒrɪndʒ/", meaning: "橙子；橙汁" } },
          ),
          line(
            "大家举杯欢呼，森林里回荡着笑声。",
            { en: "Everyone smiles and enjoys the warm day.", zh: "大家都笑了起来，享受温暖的一天。", targetWord: "smile", vocab: { word: "smile", phonetic: "/smaɪl/", meaning: "微笑" } },
            { en: "Everyone laughs together and celebrates the lovely afternoon.", zh: "大家一起欢笑，享受着美妙的下午。", targetWord: "celebrate", vocab: { word: "celebrate", phonetic: "/ˈselɪbreɪt/", meaning: "庆祝" } },
          ),
        ],
      },
      {
        key: "ft_boss_bee",
        worldKey: "fairytale",
        zoneIndex: 0,
        zoneTitle: "蜂蜜草甸",
        kind: "boss",
        title: "金罐大蜜蜂",
        subtitle: "守关副本 · 顺毛哄宠大作战",
        x: 42,
        y: 53,
        coinReward: 35,
        bossKey: "boss_bee",
        zoneBoss: true,
      },
      {
        key: "ft_kitten_story",
        worldKey: "fairytale",
        zoneIndex: 1,
        zoneTitle: "彩虹小溪",
        kind: "story",
        title: "溪边小铃铛",
        subtitle: "4 个童话分镜 · 解锁有声绘本",
        x: 68,
        y: 38,
        coinReward: 25,
        storyLines: [
          line(
            "跨过小桥，清澈的小溪水哗啦啦唱着歌。",
            { en: "Clear water runs down the little river.", zh: "清澈的水沿着小河哗哗流淌。", targetWord: "water", vocab: { word: "water", phonetic: "/ˈwɔːtə(r)/", meaning: "水" } },
            { en: "Crystal water sparkles along the winding stream.", zh: "晶莹的溪水沿着蜿蜒的小溪闪烁着微光。", targetWord: "stream", vocab: { word: "stream", phonetic: "/striːm/", meaning: "小溪" } },
          ),
          line(
            "石头后面探出一只系着铃铛的小猫。",
            { en: "A cute cat wears a silver bell.", zh: "一只可爱的小猫戴着银色铃铛。", targetWord: "bell", vocab: { word: "bell", phonetic: "/bel/", meaning: "铃铛" } },
            { en: "A playful kitten hides behind a smooth river stone.", zh: "一只调皮的小猫正躲在光滑的河石后面。", targetWord: "kitten", vocab: { word: "kitten", phonetic: "/ˈkɪtn/", meaning: "小猫" } },
          ),
          line(
            "它不小心把彩色羽毛掉进了浅水里。",
            { en: "{pet} helps pick up the bright feather.", zh: "{pet}帮忙捡起了亮晶晶的羽毛。", targetWord: "help", vocab: { word: "help", phonetic: "/help/", meaning: "帮助" } },
            { en: "{pet} carefully rescues the floating colorful feather.", zh: "{pet}小心翼翼地捞起了漂浮的彩色羽毛。", targetWord: "careful", vocab: { word: "careful", phonetic: "/ˈkeəfl/", meaning: "小心的" } },
          ),
          line(
            "小猫开心地摇了摇尾巴，送出一颗星光糖。",
            { en: "The cat says thank you with a big hug.", zh: "小猫大声道谢并送上大大的拥抱。", targetWord: "thank", vocab: { word: "thank", phonetic: "/θæŋk/", meaning: "感谢" } },
            { en: "Grateful and joyful, the kitten gives a glowing star candy.", zh: "小猫又感激又开心，送出了一颗发光星星糖。", targetWord: "grateful", vocab: { word: "grateful", phonetic: "/ˈɡreɪtfl/", meaning: "感激的" } },
          ),
        ],
      },
      {
        key: "ft_rainbow_story",
        worldKey: "fairytale",
        zoneIndex: 1,
        zoneTitle: "彩虹小溪",
        kind: "story",
        title: "彩虹桥的约定",
        subtitle: "4 个童话分镜 · 解锁有声绘本",
        x: 32,
        y: 23,
        coinReward: 25,
        storyLines: [
          line(
            "小雨滴停下来后，天空架起一道七色彩虹。",
            { en: "A bright rainbow shines in the blue sky.", zh: "明亮的彩虹挂在蓝天上。", targetWord: "sky", vocab: { word: "sky", phonetic: "/skaɪ/", meaning: "天空" } },
            { en: "After a gentle shower, a bright rainbow arches overhead.", zh: "一阵微雨后，一道明亮的彩虹高挂在头顶。", targetWord: "rainbow", vocab: { word: "rainbow", phonetic: "/ˈreɪnbəʊ/", meaning: "彩虹" } },
          ),
          line(
            "森林里的小动物们纷纷跑上彩虹桥。",
            { en: "Many little birds fly near the bridge.", zh: "许多小鸟飞到小桥附近。", targetWord: "bridge", vocab: { word: "bridge", phonetic: "/brɪdʒ/", meaning: "桥" } },
            { en: "Friends gather along the bridge to watch the colors.", zh: "小伙伴们聚集在桥边欣赏绚丽的色彩。", targetWord: "gather", vocab: { word: "gather", phonetic: "/ˈɡæðə(r)/", meaning: "聚集" } },
          ),
          line(
            "{pet}许下愿望：每天都要学到一个新词。",
            { en: "{pet} learns a new word every morning.", zh: "{pet}每天早晨都会学会一个新单词。", targetWord: "learn", vocab: { word: "learn", phonetic: "/lɜːn/", meaning: "学习" } },
            { en: "{pet} promises to discover new stories every day.", zh: "{pet}许下约定，每天都要发现新的故事。", targetWord: "discover", vocab: { word: "discover", phonetic: "/dɪˈskʌvə(r)/", meaning: "发现" } },
          ),
          line(
            "夕阳染红云朵，新的冒险就在前方等着你。",
            { en: "Tomorrow brings another fun adventure.", zh: "明天还有更有趣的冒险在等着我们。", targetWord: "adventure", vocab: { word: "adventure", phonetic: "/ədˈventʃə(r)/", meaning: "冒险" } },
            { en: "With bright dreams ahead, tomorrow brings a brand-new journey.", zh: "怀着闪亮的梦想，明天将开启全新的旅程。", targetWord: "journey", vocab: { word: "journey", phonetic: "/ˈdʒɜːni/", meaning: "旅程" } },
          ),
        ],
      },
      {
        key: "ft_boss_cat",
        worldKey: "fairytale",
        zoneIndex: 1,
        zoneTitle: "彩虹小溪",
        kind: "boss",
        title: "糖果守门喵",
        subtitle: "终章副本 · 顺毛哄宠大作战",
        x: 56,
        y: 11,
        coinReward: 40,
        bossKey: "boss_cat",
        zoneBoss: true,
      },
    ],
  },

  campus: {
    key: "campus",
    title: "阳光生活大暴走",
    mapImage: "/game-art/v9/map-campus.svg",
    zones: [
      { index: 0, title: "温馨家里", subtitle: "周末被窝与沙发领地" },
      { index: 1, title: "街角公园", subtitle: "奶茶摊与狂奔早八路" },
      { index: 2, title: "钟楼校园", subtitle: "食堂大战与走廊巡查" },
    ],
    nodes: [
      {
        key: "cp_morning_story",
        worldKey: "campus",
        zoneIndex: 0,
        zoneTitle: "温馨家里",
        kind: "story",
        title: "周六早起灾难",
        subtitle: "4 幕吐槽短剧 · 谁关了我的闹钟",
        x: 32,
        y: 88,
        coinReward: 25,
        storyLines: [
          line(
            "闹钟第 5 次响起，但被子的引力突然变成十倍。",
            { en: "The clock rings loud next to my bed.", zh: "闹钟在我的床边大声响了起来。", targetWord: "clock", vocab: { word: "clock", phonetic: "/klɒk/", meaning: "闹钟" } },
            { en: "My alarm rings five times, yet the blanket holds me tight.", zh: "闹钟响了五遍，可被子把我死死封印在床上。", targetWord: "alarm", vocab: { word: "alarm", phonetic: "/əˈlɑːm/", meaning: "闹钟" } },
            { en: "Despite five loud alarms, gravity on my pillow felt ten times stronger.", zh: "尽管闹钟响了五轮，枕头上的重力依然强了十倍。", targetWord: "despite", vocab: { word: "despite", phonetic: "/dɪˈspaɪt/", meaning: "尽管" } },
          ),
          line(
            "{pet}叼着拖鞋在床边催促，眼神写着“快迟到了”。",
            { en: "{pet} brings my shoes and waits by the door.", zh: "{pet}叼来我的鞋子在门口等着。", targetWord: "door", vocab: { word: "door", phonetic: "/dɔː(r)/", meaning: "门" } },
            { en: "{pet} drops my slippers and stares like a strict coach.", zh: "{pet}甩下拖鞋，眼神像严厉的教练一样盯着我。", targetWord: "strict", vocab: { word: "strict", phonetic: "/strɪkt/", meaning: "严格的" } },
            { en: "{pet} stared at me urgently as if every second counted.", zh: "{pet}焦急地盯着我，仿佛每一秒都关乎生死。", targetWord: "urgently", vocab: { word: "urgently", phonetic: "/ˈɜːdʒəntli/", meaning: "焦急地" } },
          ),
          line(
            "老妈端着热牛奶推门进来，开启早晨温馨碎碎念。",
            { en: "Mom says good morning with warm milk.", zh: "妈妈端着热牛奶道早安。", targetWord: "milk", vocab: { word: "milk", phonetic: "/mɪlk/", meaning: "牛奶" } },
            { en: "Mom opens the door and reminds me about breakfast.", zh: "妈妈推门进来，开始提醒我吃早饭。", targetWord: "breakfast", vocab: { word: "breakfast", phonetic: "/ˈbrekfəst/", meaning: "早餐" } },
            { en: "Mom walked in with breakfast and launched her classic morning lecture.", zh: "老妈端着早饭推门而入，正式开启经典早间演讲。", targetWord: "lecture", vocab: { word: "lecture", phonetic: "/ˈlektʃə(r)/", meaning: "说教；讲座" } },
          ),
          line(
            "我三秒穿好袜子，决定先逃离客厅再去应对挑战！",
            { en: "I put on my coat and run outside.", zh: "我穿上外套冲出了家门。", targetWord: "outside", vocab: { word: "outside", phonetic: "/ˌaʊtˈsaɪd/", meaning: "外面" } },
            { en: "I grab my backpack and dash into the bright morning.", zh: "我一把抓起书包，冲进了灿烂的清晨。", targetWord: "backpack", vocab: { word: "backpack", phonetic: "/ˈbækpæk/", meaning: "双肩包" } },
            { en: "I grabbed my backpack and dashed out before round two began.", zh: "趁第二轮唠叨还没开始，我抓起书包夺门而出。", targetWord: "dash", vocab: { word: "dash", phonetic: "/dæʃ/", meaning: "猛冲" } },
          ),
        ],
      },
      {
        key: "cp_sofa_story",
        worldKey: "campus",
        zoneIndex: 0,
        zoneTitle: "温馨家里",
        kind: "story",
        title: "沙发毛线阴谋",
        subtitle: "4 幕吐槽短剧 · 谁动了作业本",
        x: 68,
        y: 78,
        coinReward: 25,
        storyLines: [
          line(
            "客厅的毛线球滚了一地，像刚经历过一场小型台风。",
            { en: "A yellow ball rolls under the sofa.", zh: "一个黄色毛线球滚到了沙发下面。", targetWord: "sofa", vocab: { word: "sofa", phonetic: "/ˈsəʊfə/", meaning: "沙发" } },
            { en: "Colorful yarn covers the living room floor like a messy web.", zh: "五颜六色的毛线铺满客厅地板，像一张大网。", targetWord: "messy", vocab: { word: "messy", phonetic: "/ˈmesi/", meaning: "凌乱的" } },
            { en: "Tangled yarn stretched across the floor as if a tiny storm had hit.", zh: "纠缠的毛线横贯地板，活像刚刚刮过一场小型龙卷风。", targetWord: "tangled", vocab: { word: "tangled", phonetic: "/ˈtæŋɡld/", meaning: "纠缠的" } },
          ),
          line(
            "最离谱的是，英语作业本正被大橘猫当成枕头。",
            { en: "My English notebook is under the big cat.", zh: "我的英语笔记本正压在大猫身下。", targetWord: "notebook", vocab: { word: "notebook", phonetic: "/ˈnəʊtbʊk/", meaning: "笔记本" } },
            { en: "Even worse, the orange cat uses my homework as a pillow!", zh: "更离谱的是，那只大橘猫居然把我的作业当枕头！", targetWord: "pillow", vocab: { word: "pillow", phonetic: "/ˈpɪləʊ/", meaning: "枕头" } },
            { en: "Unbelievably, the cheeky cat treated my essay as a royal cushion.", zh: "令人难以置信的是，这只厚脸皮的猫把我的作文当成了御用软垫。", targetWord: "cushion", vocab: { word: "cushion", phonetic: "/ˈkʊʃn/", meaning: "坐垫；软垫" } },
          ),
          line(
            "{pet}悄悄绕到侧面，用一根逗猫棒成功吸引注意。",
            { en: "{pet} uses a funny toy to play with it.", zh: "{pet}拿出一个搞笑玩具逗它玩。", targetWord: "funny", vocab: { word: "funny", phonetic: "/ˈfʌni/", meaning: "搞笑的" } },
            { en: "{pet} waves a shiny feather toy as a clever trick.", zh: "{pet}挥动闪亮的羽毛棒，使出了机智一招。", targetWord: "clever", vocab: { word: "clever", phonetic: "/ˈklevə(r)/", meaning: "聪明的" } },
            { en: "{pet} devised a brilliant distraction with a feather wand.", zh: "{pet}用一根羽毛棒策划了一次绝妙的声东击西。", targetWord: "distraction", vocab: { word: "distraction", phonetic: "/dɪˈstrækʃn/", meaning: "分散注意力" } },
          ),
          line(
            "趁它转身扑玩具，我一把抢回差点阵亡的作业本！",
            { en: "I get my book back and feel safe.", zh: "我抢回了本子，终于松了一口气。", targetWord: "safe", vocab: { word: "safe", phonetic: "/seɪf/", meaning: "安全的" } },
            { en: "I rescue my homework just in time without a single scratch!", zh: "我及时救回了作业，居然连一道抓痕都没有！", targetWord: "rescue", vocab: { word: "rescue", phonetic: "/ˈreskjuː/", meaning: "营救" } },
            { en: "I recovered my assignment intact, avoiding a total disaster.", zh: "我完好无损地抢回了作业，成功避免了一场灾难。", targetWord: "disaster", vocab: { word: "disaster", phonetic: "/dɪˈzɑːstə(r)/", meaning: "灾难" } },
          ),
        ],
      },
      {
        key: "cp_boss_cat",
        worldKey: "campus",
        zoneIndex: 0,
        zoneTitle: "温馨家里",
        kind: "boss",
        title: "拆家大橘猫",
        subtitle: "家里 BOSS · 顺毛哄宠大作战",
        x: 44,
        y: 66,
        coinReward: 40,
        bossKey: "boss_cat",
        zoneBoss: true,
      },
      {
        key: "cp_milktea_story",
        worldKey: "campus",
        zoneIndex: 1,
        zoneTitle: "街角公园",
        kind: "story",
        title: "奶茶与小蜜蜂",
        subtitle: "4 幕吐槽短剧 · 半糖去冰保卫战",
        x: 28,
        y: 55,
        coinReward: 25,
        storyLines: [
          line(
            "刚买到心爱的珍珠奶茶，阳光下幸福感直接拉满。",
            { en: "I buy a sweet cup of milk tea.", zh: "我买了一杯甜甜的奶茶。", targetWord: "sweet", vocab: { word: "sweet", phonetic: "/swiːt/", meaning: "甜的" } },
            { en: "Nothing beats holding an iced milk tea on a sunny weekend.", zh: "阳光周末里，没有什么比捧着冰奶茶更快乐了。", targetWord: "weekend", vocab: { word: "weekend", phonetic: "/ˌwiːkˈend/", meaning: "周末" } },
            { en: "Holding a chilled pearl tea in the park felt like pure happiness.", zh: "在公园里捧着一杯冰珍珠奶茶，简直就是纯粹的快乐。", targetWord: "happiness", vocab: { word: "happiness", phonetic: "/ˈhæpinəs/", meaning: "幸福" } },
          ),
          line(
            "谁知刚坐上长椅，一只蜜蜂就绕着杯盖疯狂转圈。",
            { en: "A busy bee flies near my drink.", zh: "一只忙碌的小蜜蜂飞到了我的饮料旁边。", targetWord: "drink", vocab: { word: "drink", phonetic: "/drɪŋk/", meaning: "饮料" } },
            { en: "Suddenly, a curious bee circles around my straw non-stop!", zh: "突然，一只好奇的蜜蜂围着我的吸管转个不停！", targetWord: "suddenly", vocab: { word: "suddenly", phonetic: "/ˈsʌdənli/", meaning: "突然" } },
            { en: "Out of nowhere, a persistent bee hovered around the cup lid.", zh: "不知从哪冒出一只执着的小蜜蜂，死死盘旋在杯盖上方。", targetWord: "persistent", vocab: { word: "persistent", phonetic: "/pəˈsɪstənt/", meaning: "执着的" } },
          ),
          line(
            "看来全糖加波霸的香气已经精准传遍整个花坛。",
            { en: "The sugar smells nice to the little bee.", zh: "糖的香味对小蜜蜂来说太香了。", targetWord: "sugar", vocab: { word: "sugar", phonetic: "/ˈʃʊɡə(r)/", meaning: "糖" } },
            { en: "Clearly, extra sugar attracts every bee in the park.", zh: "很明显，加糖的香味把全公园的蜜蜂都吸引过来了。", targetWord: "attract", vocab: { word: "attract", phonetic: "/əˈtrækt/", meaning: "吸引" } },
            { en: "Apparently, the rich aroma of brown sugar drew every bee nearby.", zh: "显然，浓郁的黑糖香气把附近的蜜蜂全招来了。", targetWord: "aroma", vocab: { word: "aroma", phonetic: "/əˈrəʊmə/", meaning: "香气" } },
          ),
          line(
            "{pet}在花朵旁留下一滴糖水，和平签下停战协议。",
            { en: "We share a drop and stay good friends.", zh: "我们分了一滴糖水，成了和平好友。", targetWord: "peace", vocab: { word: "peace", phonetic: "/piːs/", meaning: "和平" } },
            { en: "{pet} leaves a sweet drop on a petal to make a fair deal.", zh: "{pet}在花瓣上留了一滴糖水，达成了公平交易。", targetWord: "fair", vocab: { word: "fair", phonetic: "/feə(r)/", meaning: "公平的" } },
            { en: "{pet} negotiated a sweet truce using just one drop on a petal.", zh: "{pet}仅仅用花瓣上的一滴糖水，就谈成了一场甜蜜停战。", targetWord: "negotiate", vocab: { word: "negotiate", phonetic: "/nɪˈɡəʊʃieɪt/", meaning: "协商" } },
          ),
        ],
      },
      {
        key: "cp_sprint_story",
        worldKey: "campus",
        zoneIndex: 1,
        zoneTitle: "街角公园",
        kind: "story",
        title: "早八极限冲刺",
        subtitle: "4 幕吐槽短剧 · 离铃声还剩 60 秒",
        x: 70,
        y: 44,
        coinReward: 25,
        storyLines: [
          line(
            "拐过公园喷泉，教学楼上的大钟只剩最后两分钟。",
            { en: "I look at my watch and walk fast.", zh: "我看了看手表，赶紧大步走起来。", targetWord: "watch", vocab: { word: "watch", phonetic: "/wɒtʃ/", meaning: "手表" } },
            { en: "Checking my watch, I realize only two minutes remain!", zh: "低头一看表，我发现竟然只剩最后两分钟了！", targetWord: "minute", vocab: { word: "minute", phonetic: "/ˈmɪnɪt/", meaning: "分钟" } },
            { en: "Glancing at the tower clock, I realized I was down to the final minute.", zh: "瞥了一眼钟楼，我意识到已经只剩最后六十秒。", targetWord: "realize", vocab: { word: "realize", phonetic: "/ˈriːəlaɪz/", meaning: "意识到" } },
          ),
          line(
            "偏偏前面有个大叔正慢悠悠遛着一只胖柯基。",
            { en: "A small dog walks slowly on the road.", zh: "一只小狗正慢悠悠地在路上散步。", targetWord: "slowly", vocab: { word: "slowly", phonetic: "/ˈsləʊli/", meaning: "慢慢地" } },
            { en: "Ahead of me, a chubby corgi blocks the narrow path.", zh: "正前方，一只胖嘟嘟的柯基堵住了狭窄的小路。", targetWord: "narrow", vocab: { word: "narrow", phonetic: "/ˈnærəʊ/", meaning: "狭窄的" } },
            { en: "Right ahead, an unhurried corgi occupied the entire sidewalk.", zh: "偏偏正前方，一只不紧不慢的柯基占满了整条人行道。", targetWord: "entire", vocab: { word: "entire", phonetic: "/ɪnˈtaɪə(r)/", meaning: "整个的" } },
          ),
          line(
            "{pet}喊出暗号，一起借着晨风完美超车！",
            { en: "We jump over and run like the wind.", zh: "我们轻巧绕过，像风一样奔跑。", targetWord: "wind", vocab: { word: "wind", phonetic: "/wɪnd/", meaning: "风" } },
            { en: "{pet} cheers me on as we speed past the fountain.", zh: "{pet}大声给我加油，我们飞速掠过喷泉。", targetWord: "speed", vocab: { word: "speed", phonetic: "/spiːd/", meaning: "速度；加速" } },
            { en: "With {pet} cheering beside me, we accelerated smoothly past the fountain.", zh: "在{pet}的助威声中，我们丝滑加速冲过了喷泉。", targetWord: "accelerate", vocab: { word: "accelerate", phonetic: "/əkˈseləreɪt/", meaning: "加速" } },
          ),
          line(
            "就在铃声响起的前半秒，鞋尖精准踏进教室门！",
            { en: "I reach the classroom before the bell.", zh: "我在打铃前冲进了教室。", targetWord: "bell", vocab: { word: "bell", phonetic: "/bel/", meaning: "铃声" } },
            { en: "I slide into my seat one second before the school bell rings.", zh: "就在上课铃响前一秒，我滑进了自己的座位。", targetWord: "seat", vocab: { word: "seat", phonetic: "/siːt/", meaning: "座位" } },
            { en: "I crossed the threshold half a second before the final bell echoed.", zh: "在铃声回荡前的最后半秒，我精准跨进了门槛。", targetWord: "threshold", vocab: { word: "threshold", phonetic: "/ˈθreʃhəʊld/", meaning: "门槛" } },
          ),
        ],
      },
      {
        key: "cp_boss_teacher",
        worldKey: "campus",
        zoneIndex: 1,
        zoneTitle: "街角公园",
        kind: "boss",
        title: "班主任李老师",
        subtitle: "公园守关 · 反向唠叨战",
        x: 42,
        y: 33,
        coinReward: 50,
        bossKey: "boss_teacher",
        zoneBoss: true,
      },
      {
        key: "cp_canteen_story",
        worldKey: "campus",
        zoneIndex: 2,
        zoneTitle: "钟楼校园",
        kind: "story",
        title: "食堂抢鸡腿传说",
        subtitle: "4 幕吐槽短剧 · 下课铃一响全员起飞",
        x: 68,
        y: 23,
        coinReward: 30,
        storyLines: [
          line(
            "第四节课下课铃还没落音，教室后排已经开始热身。",
            { en: "We are hungry at twelve o'clock.", zh: "十二点到了，大家都饿了。", targetWord: "hungry", vocab: { word: "hungry", phonetic: "/ˈhʌŋɡri/", meaning: "饥饿的" } },
            { en: "Before the lunch bell finishes, everyone prepares to sprint.", zh: "午饭铃声还没落音，全班已经进入冲刺预备状态。", targetWord: "lunch", vocab: { word: "lunch", phonetic: "/lʌntʃ/", meaning: "午餐" } },
            { en: "Even before the noon bell faded, the back row was poised for action.", zh: "午间铃声未绝，后排同学已经蓄势待发。", targetWord: "fade", vocab: { word: "fade", phonetic: "/feɪd/", meaning: "消退" } },
          ),
          line(
            "今日食堂限量菜单：金黄脆皮大鸡腿！",
            { en: "Today's menu has delicious chicken.", zh: "今天的菜单上有美味的鸡腿。", targetWord: "chicken", vocab: { word: "chicken", phonetic: "/ˈtʃɪkɪn/", meaning: "鸡肉；鸡腿" } },
            { en: "Today's special menu features golden crispy chicken legs!", zh: "今日限定菜单的主角是金黄脆皮大鸡腿！", targetWord: "special", vocab: { word: "special", phonetic: "/ˈspeʃl/", meaning: "特别的" } },
            { en: "The canteen's limited edition featured crispy roasted drumsticks.", zh: "食堂今日限定主打金黄香脆的烤鸡腿。", targetWord: "limited", vocab: { word: "limited", phonetic: "/ˈlɪmɪtɪd/", meaning: "限量的" } },
          ),
          line(
            "虽然队伍排得像贪吃蛇，但厨师阿姨竟然手抖多盛了一勺。",
            { en: "The friendly cook gives us extra food.", zh: "热情的厨师阿姨给了我们双倍分量。", targetWord: "cook", vocab: { word: "cook", phonetic: "/kʊk/", meaning: "厨师" } },
            { en: "Although the line is long, the kind chef gives an extra scoop.", zh: "虽然队伍很长，好心的厨师阿姨还是多给了一勺。", targetWord: "although", vocab: { word: "although", phonetic: "/ɔːlˈðəʊ/", meaning: "虽然" } },
            { en: "Despite the winding queue, the generous chef added an extra portion.", zh: "尽管队伍蜿蜒如长蛇，慷慨的厨师阿姨依然添了满满一份。", targetWord: "generous", vocab: { word: "generous", phonetic: "/ˈdʒenərəs/", meaning: "慷慨的" } },
          ),
          line(
            "端着满满一盘干饭，上午的数学压轴题瞬间不疼了。",
            { en: "Good food makes every student happy.", zh: "美食让每个同学都瞬间开心起来。", targetWord: "student", vocab: { word: "student", phonetic: "/ˈstjuːdnt/", meaning: "学生" } },
            { en: "With a full tray of food, even hard math problems feel easy.", zh: "端着满满一餐盘美食，连数学难题都变温柔了。", targetWord: "problem", vocab: { word: "problem", phonetic: "/ˈprɒbləm/", meaning: "难题" } },
            { en: "With a hearty meal in front of us, morning stress vanished instantly.", zh: "面对丰盛的午餐，一上午的疲惫瞬间烟消云散。", targetWord: "instantly", vocab: { word: "instantly", phonetic: "/ˈɪnstəntli/", meaning: "立刻" } },
          ),
        ],
      },
      {
        key: "cp_hallway_story",
        worldKey: "campus",
        zoneIndex: 2,
        zoneTitle: "钟楼校园",
        kind: "story",
        title: "走廊神秘纸条",
        subtitle: "4 幕吐槽短剧 · 校长的隐藏考题",
        x: 34,
        y: 16,
        coinReward: 30,
        storyLines: [
          line(
            "刚走出图书馆，门卫大爷递来一张写着谜语的金色卡片。",
            { en: "I find a gold card near the library.", zh: "我在图书馆旁边发现了一张金卡片。", targetWord: "library", vocab: { word: "library", phonetic: "/ˈlaɪbrəri/", meaning: "图书馆" } },
            { en: "Outside the library, I receive a golden card with a riddle.", zh: "刚出图书馆，我收到一张印着谜语的金色卡片。", targetWord: "riddle", vocab: { word: "riddle", phonetic: "/ˈrɪdl/", meaning: "谜语" } },
            { en: "Beside the library entrance lay a gilded card bearing an enigma.", zh: "图书馆入口旁放着一张写有谜题的烫金卡片。", targetWord: "entrance", vocab: { word: "entrance", phonetic: "/ˈentrəns/", meaning: "入口" } },
          ),
          line(
            "上面写着：想要钟楼通行证，先接住校长的考验！",
            { en: "The note asks a clever question.", zh: "纸条上写着一个巧妙的问题。", targetWord: "question", vocab: { word: "question", phonetic: "/ˈkwestʃən/", meaning: "问题" } },
            { en: "The message invites us to pass the principal's final test.", zh: "纸条邀请我们去闯过校长的终极考验。", targetWord: "message", vocab: { word: "message", phonetic: "/ˈmesɪdʒ/", meaning: "信息" } },
            { en: "It challenged us to solve the principal's signature puzzle.", zh: "它向我们下战书，要解开校长的招牌谜题。", targetWord: "challenge", vocab: { word: "challenge", phonetic: "/ˈtʃælɪndʒ/", meaning: "挑战" } },
          ),
          line(
            "{pet}拍了拍胸口，表示这波词汇量绝对够用。",
            { en: "{pet} feels ready and smiles brightly.", zh: "{pet}已经准备好了，露出自信的微笑。", targetWord: "ready", vocab: { word: "ready", phonetic: "/ˈredi/", meaning: "准备好的" } },
            { en: "{pet} looks confident because we practiced hard all week.", zh: "{pet}显得信心满满，因为我们这周练习得很扎实。", targetWord: "practice", vocab: { word: "practice", phonetic: "/ˈpræktɪs/", meaning: "练习" } },
            { en: "{pet} radiated quiet confidence after days of steady preparation.", zh: "经过连日扎实准备，{pet}浑身散发着沉稳的自信。", targetWord: "confidence", vocab: { word: "confidence", phonetic: "/ˈkɒnfɪdəns/", meaning: "自信" } },
          ),
          line(
            "推开钟楼木门，笑眯眯的校长已经在擂台中央等我们了。",
            { en: "We open the door and meet the kind principal.", zh: "我们推开门，见到了笑眯眯的校长。", targetWord: "open", vocab: { word: "open", phonetic: "/ˈəʊpən/", meaning: "打开" } },
            { en: "Pushing open the clocktower door, we spot the cheerful principal.", zh: "推开钟楼大门，我们看见了满脸笑意的校长。", targetWord: "cheerful", vocab: { word: "cheerful", phonetic: "/ˈtʃɪəfl/", meaning: "愉快的" } },
            { en: "As the oak doors swung open, the eccentric principal awaited on stage.", zh: "橡木大门缓缓敞开，古怪又和蔼的校长已在舞台上等候。", targetWord: "await", vocab: { word: "await", phonetic: "/əˈweɪt/", meaning: "等候" } },
          ),
        ],
      },
      {
        key: "cp_boss_principal",
        worldKey: "campus",
        zoneIndex: 2,
        zoneTitle: "钟楼校园",
        kind: "boss",
        title: "谜语老校长",
        subtitle: "校园终战 · 谜语大擂台",
        x: 56,
        y: 8,
        coinReward: 60,
        bossKey: "boss_principal",
        zoneBoss: true,
      },
    ],
  },

  youth: {
    key: "youth",
    title: "星海学院推理篇",
    mapImage: "/game-art/v9/map-mystery.svg",
    zones: [
      { index: 0, title: "钟楼广场", subtitle: "时间错位谜案" },
      { index: 1, title: "辩论礼堂", subtitle: "巅峰交锋舞台" },
    ],
    nodes: [
      {
        key: "yt_clock_story",
        worldKey: "youth",
        zoneIndex: 0,
        zoneTitle: "钟楼广场",
        kind: "story",
        title: "停摆的海岸钟楼",
        subtitle: "4 段推理档案 · 找出关键证据",
        x: 34,
        y: 84,
        coinReward: 30,
        storyLines: [
          line(
            "正午海风吹过广场，学院大钟的指针却诡异地停在九点。",
            { en: "The big clock stops at nine o'clock.", zh: "广场的大钟停在了九点整。", targetWord: "stop", vocab: { word: "stop", phonetic: "/stɒp/", meaning: "停止" } },
            { en: "Although noon sunlight fills the plaza, the tower clock froze at nine.", zh: "尽管正午阳光照亮广场，钟楼指针却定格在了九点。", targetWord: "freeze", vocab: { word: "freeze", phonetic: "/friːz/", meaning: "冻结；停住" } },
            { en: "Under the midday glare, the coastal clocktower mysteriously halted at nine.", zh: "正午骄阳下，海滨钟楼却神秘地停摆在了九点整。", targetWord: "mysteriously", vocab: { word: "mysteriously", phonetic: "/mɪˈstɪəriəsli/", meaning: "神秘地" } },
          ),
          line(
            "石阶上留着半张被海风撕碎的日程表，标着一个词。",
            { en: "We find a paper note on the stairs.", zh: "我们在台阶上发现了一张纸条。", targetWord: "stairs", vocab: { word: "stairs", phonetic: "/steəz/", meaning: "楼梯" } },
            { en: "Half of a torn schedule lay on the marble steps with a clear clue.", zh: "大理石台阶上躺着半张撕破的日程表，带着清晰线索。", targetWord: "clue", vocab: { word: "clue", phonetic: "/kluː/", meaning: "线索" } },
            { en: "A torn schedule on the marble steps revealed a critical clue.", zh: "大理石台阶上的半张日程表揭露了一条关键线索。", targetWord: "critical", vocab: { word: "critical", phonetic: "/ˈkrɪtɪkl/", meaning: "关键的" } },
          ),
          line(
            "{pet}仔细比对阴影角度，立刻看出时间被人为拨慢了。",
            { en: "{pet} checks the shadow and finds the truth.", zh: "{pet}观察影子角度，发现了真相。", targetWord: "truth", vocab: { word: "truth", phonetic: "/truːθ/", meaning: "真相" } },
            { en: "{pet} compares the shadow angle and spots the hidden mistake.", zh: "{pet}对比影子角度，一眼看出了隐藏的破绽。", targetWord: "compare", vocab: { word: "compare", phonetic: "/kəmˈpeə(r)/", meaning: "对比" } },
            { en: "By analyzing the shadow angles, {pet} proved the clock was altered.", zh: "通过分析投影角度，{pet}证明了时钟曾被人刻意改动。", targetWord: "analyze", vocab: { word: "analyze", phonetic: "/ˈænəlaɪz/", meaning: "分析" } },
          ),
          line(
            "所有指针指向同一场午后活动：海滨辩论预选赛。",
            { en: "Every clue points to the afternoon speech match.", zh: "所有线索都指向下午的演讲比赛。", targetWord: "speech", vocab: { word: "speech", phonetic: "/spiːtʃ/", meaning: "演讲" } },
            { en: "All evidence points directly to the debate hall upstairs.", zh: "全部证据都直指楼上的海滨辩论大厅。", targetWord: "evidence", vocab: { word: "evidence", phonetic: "/ˈevɪdəns/", meaning: "证据" } },
            { en: "Every fragment of evidence converged on the grand debate hall.", zh: "每一条证据碎片都汇聚到了宏伟的辩论礼堂。", targetWord: "converge", vocab: { word: "converge", phonetic: "/kənˈvɜːdʒ/", meaning: "汇聚" } },
          ),
        ],
      },
      {
        key: "yt_note_story",
        worldKey: "youth",
        zoneIndex: 0,
        zoneTitle: "钟楼广场",
        kind: "story",
        title: "辩论赛前匿名信",
        subtitle: "4 段推理档案 · 拆解对手伏笔",
        x: 68,
        y: 67,
        coinReward: 30,
        storyLines: [
          line(
            "后台桌上放着一封未署名的英文便条，语气挑衅十足。",
            { en: "An unsigned letter sits on our desk.", zh: "我们的桌上放着一封没有署名的信。", targetWord: "letter", vocab: { word: "letter", phonetic: "/ˈletə(r)/", meaning: "信件" } },
            { en: "An anonymous message rests on the backstage table.", zh: "后台桌面上静静放着一封匿名便条。", targetWord: "message", vocab: { word: "message", phonetic: "/ˈmesɪdʒ/", meaning: "讯息" } },
            { en: "An unsigned note challenged our team's central argument.", zh: "一封匿名信直接向我们队伍的核心论点发起了挑衅。", targetWord: "argument", vocab: { word: "argument", phonetic: "/ˈɑːɡjumənt/", meaning: "论点；辩论" } },
          ),
          line(
            "信里故意混淆了“事实”与“观点”的英文表达。",
            { en: "We must check every word very carefully.", zh: "我们必须仔细核对每一个词语。", targetWord: "check", vocab: { word: "check", phonetic: "/tʃek/", meaning: "核对" } },
            { en: "The writer deliberately mixed up facts and personal opinions.", zh: "写信人故意混淆了客观事实与个人观点。", targetWord: "opinion", vocab: { word: "opinion", phonetic: "/əˈpɪnjən/", meaning: "观点" } },
            { en: "The author intentionally blurred the line between fact and assumption.", zh: "作者刻意模糊了事实与主观臆断之间的界限。", targetWord: "assumption", vocab: { word: "assumption", phonetic: "/əˈsʌmpʃn/", meaning: "假设；臆断" } },
          ),
          line(
            "{pet}划出三处逻辑漏洞，瞬间反客为主。",
            { en: "{pet} marks three clear points on the page.", zh: "{pet}在纸上标出了三个关键点。", targetWord: "point", vocab: { word: "point", phonetic: "/pɔɪnt/", meaning: "要点" } },
            { en: "{pet} spots three logical flaws and turns the tables.", zh: "{pet}精准抓出三个逻辑漏洞，瞬间反客为主。", targetWord: "logic", vocab: { word: "logic", phonetic: "/ˈlɒdʒɪk/", meaning: "逻辑" } },
            { en: "{pet} exposed three logical flaws, reversing the entire situation.", zh: "{pet}揭露了三处逻辑漏洞，彻底扭转了局势。", targetWord: "expose", vocab: { word: "expose", phonetic: "/ɪkˈspəʊz/", meaning: "揭露" } },
          ),
          line(
            "钟楼恢复报时，通往广场谜题擂台的大门已然开启。",
            { en: "The bell rings again and the path opens.", zh: "钟声重新响起，前方的道路敞开了。", targetWord: "path", vocab: { word: "path", phonetic: "/pɑːθ/", meaning: "道路" } },
            { en: "The chimes ring clearly, signaling our turn to face the riddle keeper.", zh: "钟声清脆响起，轮到我们迎接谜题守门人的考验了。", targetWord: "signal", vocab: { word: "signal", phonetic: "/ˈsɪɡnəl/", meaning: "发出信号" } },
            { en: "With the chimes restored, the path to the plaza challenge opened wide.", zh: "伴随着钟声恢复，通往广场终极挑战的道路已然敞开。", targetWord: "restore", vocab: { word: "restore", phonetic: "/rɪˈstɔː(r)/", meaning: "恢复" } },
          ),
        ],
      },
      {
        key: "yt_boss_principal",
        worldKey: "youth",
        zoneIndex: 0,
        zoneTitle: "钟楼广场",
        kind: "boss",
        title: "广场守门人",
        subtitle: "广场考核 · 语境谜题战",
        x: 42,
        y: 52,
        coinReward: 55,
        bossKey: "boss_principal",
        zoneBoss: true,
      },
      {
        key: "yt_truth_story",
        worldKey: "youth",
        zoneIndex: 1,
        zoneTitle: "辩论礼堂",
        kind: "story",
        title: "礼堂回声推理",
        subtitle: "4 段推理档案 · 重构最后真相",
        x: 68,
        y: 37,
        coinReward: 35,
        storyLines: [
          line(
            "阳光透过玻璃穹顶，照亮座无虚席的辩论礼堂。",
            { en: "Sunlight fills the bright hall.", zh: "阳光洒满了明亮的礼堂。", targetWord: "hall", vocab: { word: "hall", phonetic: "/hɔːl/", meaning: "礼堂" } },
            { en: "Golden sunlight streams through the glass dome of the packed hall.", zh: "金色阳光穿透玻璃穹顶，洒在座无虚席的礼堂。", targetWord: "bright", vocab: { word: "bright", phonetic: "/braɪt/", meaning: "明亮的" } },
            { en: "Sunlight poured through the dome, illuminating the crowded amphitheater.", zh: "阳光穿过穹顶倾泻而下，照亮了座无虚席的阶梯礼堂。", targetWord: "illuminate", vocab: { word: "illuminate", phonetic: "/ɪˈluːmɪneɪt/", meaning: "照亮" } },
          ),
          line(
            "原来钟楼停摆只是为了测试学生能否独立思考。",
            { en: "The whole test helps students think clearly.", zh: "这场考验原来是为了锻炼独立思考。", targetWord: "think", vocab: { word: "think", phonetic: "/θɪŋk/", meaning: "思考" } },
            { en: "It turns out the puzzle was designed to test independent thinking.", zh: "原来整场谜题都是为了检验独立思考能力。", targetWord: "design", vocab: { word: "design", phonetic: "/dɪˈzaɪn/", meaning: "设计" } },
            { en: "The entire mystery had been crafted to reward independent inquiry.", zh: "整场谜案原本就是为了嘉奖独立探究精神而精心设计的。", targetWord: "inquiry", vocab: { word: "inquiry", phonetic: "/ɪnˈkwaɪəri/", meaning: "探究；调查" } },
          ),
          line(
            "你与{pet}的配合让全场观众忍不住点头。",
            { en: "People listen closely and nod with smiles.", zh: "大家认真倾听并微笑着点头。", targetWord: "listen", vocab: { word: "listen", phonetic: "/ˈlɪsn/", meaning: "倾听" } },
            { en: "The audience listens closely as you and {pet} present each point.", zh: "你和{pet}条理清晰地陈述时，全场都在专注倾听。", targetWord: "audience", vocab: { word: "audience", phonetic: "/ˈɔːdiəns/", meaning: "观众" } },
            { en: "The audience leaned forward as you delivered a compelling defense.", zh: "当你作出极具说服力的陈词时，全场观众不由得身体前倾。", targetWord: "compelling", vocab: { word: "compelling", phonetic: "/kəmˈpelɪŋ/", meaning: "令人信服的" } },
          ),
          line(
            "台上只剩最后一位对手：手持金色秒表的首席考官。",
            { en: "Only one final judge waits on the stage.", zh: "舞台上只剩最后一位考官在等待。", targetWord: "stage", vocab: { word: "stage", phonetic: "/steɪdʒ/", meaning: "舞台" } },
            { en: "Now only the chief examiner with her stopwatch remains ahead.", zh: "现在只剩下手持秒表的首席考官在前方等着了。", targetWord: "ahead", vocab: { word: "ahead", phonetic: "/əˈhed/", meaning: "在前方" } },
            { en: "Only the chief examiner remained, poised with her golden stopwatch.", zh: "只剩首席考官一人，手持金色秒表从容以待。", targetWord: "poised", vocab: { word: "poised", phonetic: "/pɔɪzd/", meaning: "镇定自若的" } },
          ),
        ],
      },
      {
        key: "yt_speech_story",
        worldKey: "youth",
        zoneIndex: 1,
        zoneTitle: "辩论礼堂",
        kind: "story",
        title: "压轴陈词逆转",
        subtitle: "4 段推理档案 · 高光收官宣言",
        x: 34,
        y: 23,
        coinReward: 35,
        storyLines: [
          line(
            "最后三十秒倒计时亮起，你深吸一口气走上讲台。",
            { en: "I take a deep breath and stand tall.", zh: "我深吸一口气，自信地站上讲台。", targetWord: "breath", vocab: { word: "breath", phonetic: "/breθ/", meaning: "呼吸" } },
            { en: "Taking a steady breath, I step up to the center microphone.", zh: "我稳稳吸了口气，站到了舞台中央的麦克风前。", targetWord: "steady", vocab: { word: "steady", phonetic: "/ˈstedi/", meaning: "沉稳的" } },
            { en: "Summoning calm focus, I stepped forward as the countdown began.", zh: "凝聚起沉静的专注力，我在倒计时开始时迈步向前。", targetWord: "focus", vocab: { word: "focus", phonetic: "/ˈfəʊkəs/", meaning: "专注" } },
          ),
          line(
            "语言不是死记硬背的砖块，而是连接世界的桥梁。",
            { en: "Language is a bridge that connects our world.", zh: "语言是连接我们世界的桥梁。", targetWord: "connect", vocab: { word: "connect", phonetic: "/kəˈnekt/", meaning: "连接" } },
            { en: "Words are not heavy stones, but bridges across different cultures.", zh: "语言不是冰冷的石头，而是跨越文化的桥梁。", targetWord: "culture", vocab: { word: "culture", phonetic: "/ˈkʌltʃə(r)/", meaning: "文化" } },
            { en: "Language is never mere memorization; it is a living bridge of perspective.", zh: "语言从不是机械的背诵，而是连接视野的鲜活桥梁。", targetWord: "perspective", vocab: { word: "perspective", phonetic: "/pəˈspektɪv/", meaning: "视角；视野" } },
          ),
          line(
            "每一段故事与每一次辩论，都在塑造更勇敢的自己。",
            { en: "Every story helps us grow braver.", zh: "每一个故事都让我们变得更勇敢。", targetWord: "brave", vocab: { word: "brave", phonetic: "/breɪv/", meaning: "勇敢的" } },
            { en: "Every challenge and story shapes a more courageous voice.", zh: "每一次挑战和故事都在塑造更勇敢的表达。", targetWord: "shape", vocab: { word: "shape", phonetic: "/ʃeɪp/", meaning: "塑造" } },
            { en: "Every dialogue and trial refines a more resilient mind.", zh: "每一次交锋与试炼，都在锻造更加坚韧敏锐的头脑。", targetWord: "resilient", vocab: { word: "resilient", phonetic: "/rɪˈzɪliənt/", meaning: "坚韧的" } },
          ),
          line(
            "掌声雷动，准备迎接首席考官的终极提问！",
            { en: "Warm applause fills the whole room.", zh: "热烈的掌声回荡在整个礼堂。", targetWord: "room", vocab: { word: "room", phonetic: "/ruːm/", meaning: "房间；厅堂" } },
            { en: "Thunderous applause breaks out before the examiner's final round.", zh: "雷鸣般的掌声响起，考官的终极回合即将开始。", targetWord: "applause", vocab: { word: "applause", phonetic: "/əˈplɔːz/", meaning: "掌声" } },
            { en: "Thunderous applause erupted as the final duel with the examiner began.", zh: "雷鸣般的掌声爆发，与首席考官的终极交锋正式打响。", targetWord: "erupt", vocab: { word: "erupt", phonetic: "/ɪˈrʌpt/", meaning: "爆发" } },
          ),
        ],
      },
      {
        key: "yt_boss_examiner",
        worldKey: "youth",
        zoneIndex: 1,
        zoneTitle: "辩论礼堂",
        kind: "boss",
        title: "首席辩论考官",
        subtitle: "巅峰决战 · 高能交锋",
        x: 56,
        y: 10,
        coinReward: 70,
        bossKey: "boss_examiner",
        zoneBoss: true,
      },
    ],
  },
};

export type ResolvedStoryLine = StoryLineVariant & { sceneHint: string };

export function findAdventureNode(nodeKey: string): AdventureNodeDef | undefined {
  for (const w of Object.values(ADVENTURE_WORLDS)) {
    const found = w.nodes.find((n) => n.key === nodeKey);
    if (found) return found;
  }
  return undefined;
}

export function getStoryLinesForCourse(
  nodeKey: string,
  courseCode: string,
  petName: string,
): ResolvedStoryLine[] {
  const node = findAdventureNode(nodeKey);
  if (!node?.storyLines) return [];
  const band = normalizeLevelBand(courseCode);
  return node.storyLines.map((tpl) => {
    const chosen = tpl.levels[band] ?? tpl.levels.ket;
    return {
      sceneHint: tpl.sceneHint.replaceAll("{pet}", petName),
      en: chosen.en.replaceAll("{pet}", petName),
      zh: chosen.zh.replaceAll("{pet}", petName),
      targetWord: chosen.targetWord,
      vocab: chosen.vocab,
    };
  });
}

export type BossQuestion = {
  id: string;
  prompt: string;
  speakerLine: string;
  options: string[];
  answer: number;
  word: string;
  meaning: string;
  explanation: string;
};

type BossBankByBand = Record<"basic" | "advanced", BossQuestion[]>;

const BOSS_QUESTION_BANKS: Record<string, BossBankByBand> = {
  boss_bee: {
    basic: [
      { id: "bee_b1", speakerLine: "嗡嗡！我最宝贝的金色食物英文是？", prompt: "选出「蜂蜜」对应的英文单词", options: ["honey", "money", "monkey", "funny"], answer: 0, word: "honey", meaning: "蜂蜜", explanation: "honey /ˈhʌni/ 意为蜂蜜。" },
      { id: "bee_b2", speakerLine: "太阳出来了，森林真漂亮！", prompt: "选出「森林」对应的英文单词", options: ["flower", "forest", "floor", "fruit"], answer: 1, word: "forest", meaning: "森林", explanation: "forest 意为森林，flower 是花朵。" },
      { id: "bee_b3", speakerLine: "请把那片____的叶子递给我尝尝！", prompt: "补全：Please share a ___ leaf with me.", options: ["angry", "sweet", "heavy", "noisy"], answer: 1, word: "sweet", meaning: "甜的", explanation: "sweet 意为甜的，符合树叶露水的语境。" },
      { id: "bee_b4", speakerLine: "嗡~ 如果你想和我交朋友，应该说？", prompt: "选出「分享」对应的英文动词", options: ["shout", "sleep", "share", "shake"], answer: 2, word: "share", meaning: "分享", explanation: "share with... 意为和……分享。" },
      { id: "bee_b5", speakerLine: "最后一问：朋友用英文怎么说？", prompt: "选出「朋友」的正确拼写", options: ["freind", "friend", "frend", "firnd"], answer: 1, word: "friend", meaning: "朋友", explanation: "注意拼写是 f-r-i-e-n-d。" },
    ],
    advanced: [
      { id: "bee_a1", speakerLine: "嗡嗡！这可不是普通的露水，它散发着香气！", prompt: "选出与「温柔的、温和的」对应的词", options: ["gentle", "generous", "general", "giant"], answer: 0, word: "gentle", meaning: "温柔的", explanation: "gentle 意为温和的、温柔的。" },
      { id: "bee_a2", speakerLine: "我整天忙着保护蜂巢，可不敢大意！", prompt: "选出「守卫、保护」对应的英文动词", options: ["guess", "guard", "guide", "gather"], answer: 1, word: "guard", meaning: "守卫", explanation: "guard 意为守卫、看守。" },
      { id: "bee_a3", speakerLine: "好朋友之间要学会互相____。", prompt: "补全：True friendship needs ___ and care.", options: ["kindness", "darkness", "laziness", "sadness"], answer: 0, word: "kindness", meaning: "善意", explanation: "kindness 由 kind + -ness 构成，意为善意。" },
      { id: "bee_a4", speakerLine: "雨后天晴，森林又恢复了宁静！", prompt: "选出「宁静的、和平的」", options: ["painful", "peaceful", "powerful", "careful"], answer: 1, word: "peaceful", meaning: "宁静的", explanation: "peace + -ful = peaceful（宁静的）。" },
      { id: "bee_a5", speakerLine: "嗡！谢谢你的帮助，我非常感激！", prompt: "选出「感激的」对应英文", options: ["grateful", "graceful", "harmful", "forgetful"], answer: 0, word: "grateful", meaning: "感激的", explanation: "grateful 意为感激的、感谢的。" },
    ],
  },
  boss_cat: {
    basic: [
      { id: "cat_b1", speakerLine: "喵！本喵最喜欢窝在客厅的____上睡觉！", prompt: "选出「沙发」的英文", options: ["sofa", "soda", "soup", "soap"], answer: 0, word: "sofa", meaning: "沙发", explanation: "sofa 是沙发，soap 是肥皂。" },
      { id: "cat_b2", speakerLine: "快把你的____收好，不然我又要当枕头啦！", prompt: "选出「笔记本」对应的英文", options: ["notebook", "bookmark", "textbook", "cookbook"], answer: 0, word: "notebook", meaning: "笔记本", explanation: "notebook 笔记本。" },
      { id: "cat_b3", speakerLine: "喵呜！这团毛线太好笑了吧！", prompt: "选出「搞笑的、滑稽的」", options: ["sunny", "funny", "windy", "rainy"], answer: 1, word: "funny", meaning: "搞笑的", explanation: "funny 滑稽的、好笑的。" },
      { id: "cat_b4", speakerLine: "只要给我最软的____，我就松爪！", prompt: "选出「枕头」的英文", options: ["window", "yellow", "pillow", "follow"], answer: 2, word: "pillow", meaning: "枕头", explanation: "pillow 枕头，注意与 window 区分。" },
      { id: "cat_b5", speakerLine: "喵~ 这条小铃铛亮晶晶的！", prompt: "选出「铃铛」的英文", options: ["ball", "bell", "bill", "bull"], answer: 1, word: "bell", meaning: "铃铛", explanation: "bell 铃铛、钟声。" },
    ],
    advanced: [
      { id: "cat_a1", speakerLine: "喵呜！看看地上的毛线，像不像一场灾难？", prompt: "选出「灾难、惨剧」对应的英文", options: ["disaster", "distance", "discover", "discuss"], answer: 0, word: "disaster", meaning: "灾难", explanation: "disaster 意为灾难、大祸。" },
      { id: "cat_a2", speakerLine: "想从我爪下____你的作业本，可没那么容易！", prompt: "补全：Can you ___ your homework in time?", options: ["rescue", "refuse", "repeat", "reduce"], answer: 0, word: "rescue", meaning: "营救", explanation: "rescue 意为营救、抢救。" },
      { id: "cat_a3", speakerLine: "居然用羽毛棒转移我注意力，好一招____！", prompt: "选出「分散注意力的事物」", options: ["direction", "distraction", "discussion", "decision"], answer: 1, word: "distraction", meaning: "分心；转移注意", explanation: "distract 的名词形式 distraction。" },
      { id: "cat_a4", speakerLine: "这团线全纠缠在一起了，全是你的错喵！", prompt: "选出「纠缠的、乱成一团的」", options: ["tangled", "talented", "targeted", "tasted"], answer: 0, word: "tangled", meaning: "纠缠的", explanation: "tangled 意为缠结的、混乱的。" },
      { id: "cat_a5", speakerLine: "呼噜……这个软垫真舒服，勉强放过你！", prompt: "选出「软垫」对应的英文", options: ["custom", "cushion", "curtain", "culture"], answer: 1, word: "cushion", meaning: "软垫", explanation: "cushion 软垫；靠垫。" },
    ],
  },
  boss_teacher: {
    basic: [
      { id: "tea_b1", speakerLine: "李老师推眼镜：\"早饭都不吃就来上课，哪来的力气？\"", prompt: "选出「早餐」对应英文，接梗回击！", options: ["breakfast", "bread", "break", "basket"], answer: 0, word: "breakfast", meaning: "早餐", explanation: "breakfast 意为早餐。" },
      { id: "tea_b2", speakerLine: "李老师：\"铃声都响了，赶紧回到你的____！\"", prompt: "补全：Go back to your ___ right now!", options: ["seat", "meat", "heat", "beat"], answer: 0, word: "seat", meaning: "座位", explanation: "seat 座位；take your seat 请坐。" },
      { id: "tea_b3", speakerLine: "李老师：\"每天背五个词难吗？关键在于多____！\"", prompt: "选出「练习」对应的英文", options: ["practice", "promise", "problem", "present"], answer: 0, word: "practice", meaning: "练习", explanation: "practice 练习，名词动词同形。" },
      { id: "tea_b4", speakerLine: "李老师：\"我再讲最后两分钟——这道题为什么选它？\"", prompt: "选出「虽然」用来高情商转折接话", options: ["because", "although", "before", "unless"], answer: 1, word: "although", meaning: "虽然", explanation: "although 引导让步状语从句，表示“虽然”。" },
      { id: "tea_b5", speakerLine: "李老师：\"这周表现不错，继续保持这股____！\"", prompt: "选出「友好的、好心的」夸回老师", options: ["strict", "angry", "kind", "nervous"], answer: 2, word: "kind", meaning: "和蔼的；好心的", explanation: "kind 表示和蔼善良的。" },
    ],
    advanced: [
      { id: "tea_a1", speakerLine: "李老师：\"这道压轴题你们卡壳是因为不够____！\"", prompt: "选出「自信」反击：I have full ___!", options: ["confidence", "convenience", "condition", "conclusion"], answer: 0, word: "confidence", meaning: "自信", explanation: "confidence 意为信心、自信。" },
      { id: "tea_a2", speakerLine: "李老师：\"别看时间紧，你们的反应必须再____一点！\"", prompt: "选出「加速」对应的动词", options: ["celebrate", "accelerate", "appreciate", "concentrate"], answer: 1, word: "accelerate", meaning: "加速", explanation: "accelerate 加速；加快。" },
      { id: "tea_a3", speakerLine: "李老师：\"讲了三遍还忘？记住，____才是我唠叨的目的！\"", prompt: "选出「严格、严厉的」", options: ["strict", "silent", "simple", "single"], answer: 0, word: "strict", meaning: "严格的", explanation: "strict 严格的（be strict with 对……严格）。" },
      { id: "tea_a4", speakerLine: "李老师：\"居然敢打断我的早间____？好吧，你说得对！\"", prompt: "选出「长篇说教；讲座」", options: ["lecture", "leisure", "measure", "treasure"], answer: 0, word: "lecture", meaning: "说教；讲座", explanation: "lecture 演讲、说教。" },
      { id: "tea_a5", speakerLine: "李老师：\"说完这句我就下课——遇到困难要____应对！\"", prompt: "选出「立刻、马上」", options: ["instantly", "patiently", "recently", "probably"], answer: 0, word: "instantly", meaning: "立刻", explanation: "instantly 立刻、马上。" },
    ],
  },
  boss_principal: {
    basic: [
      { id: "pri_b1", speakerLine: "校长谜语①：What has hands and a face, but can't hold anything?", prompt: "既有指针(hands)又有表盘(face)，它是？", options: ["a clock", "a monkey", "a chair", "a river"], answer: 0, word: "clock", meaning: "时钟", explanation: "clock 既有时针分针(hands)又有表盘(face)。" },
      { id: "pri_b2", speakerLine: "校长谜语②：图书馆门上写着 \"Silence\"，这里最主要有什么？", prompt: "选出可以在里面借书的地方", options: ["library", "canteen", "playground", "kitchen"], answer: 0, word: "library", meaning: "图书馆", explanation: "library 图书馆。" },
      { id: "pri_b3", speakerLine: "校长谜语③：What has to be broken before you can use it?", prompt: "必须先“打破”才能用的东西是？", options: ["an egg", "a book", "a shoe", "a pen"], answer: 0, word: "egg", meaning: "鸡蛋", explanation: "鸡蛋需要先敲开才能做菜。" },
      { id: "pri_b4", speakerLine: "校长谜语④：The more you take, the more you leave behind. What are they?", prompt: "迈得越多、留在身后的越多，这是？", options: ["footsteps", "apples", "clouds", "songs"], answer: 0, word: "footsteps", meaning: "脚步", explanation: "footsteps 脚步、足迹。" },
      { id: "pri_b5", speakerLine: "校长终极考：遇到有趣谜题时，我们要？", prompt: "选出「解决、解开」对应的动词", options: ["solve", "save", "serve", "send"], answer: 0, word: "solve", meaning: "解决", explanation: "solve a riddle/problem 解开谜题/解决问题。" },
    ],
    advanced: [
      { id: "pri_a1", speakerLine: "校长谜语①：I speak without a mouth and hear without ears. What am I?", prompt: "无口却能发声、无耳却能回应，它是？", options: ["an echo", "a shadow", "a compass", "a mirror"], answer: 0, word: "echo", meaning: "回声", explanation: "echo 回声，只回应声音却无形无体。" },
      { id: "pri_a2", speakerLine: "校长谜语②：要解开钟楼谜案，第一步先找到关键____。", prompt: "补全：First, we must find a reliable ___.", options: ["clue", "glue", "blue", "true"], answer: 0, word: "clue", meaning: "线索", explanation: "clue 意为线索、提示。" },
      { id: "pri_a3", speakerLine: "校长谜语③：Which word becomes shorter when you add two letters to it?", prompt: "加上两个字母(-er)反而变成「更短」的词是？", options: ["short", "long", "tall", "small"], answer: 0, word: "short", meaning: "短的", explanation: "short + er = shorter（更短）。" },
      { id: "pri_a4", speakerLine: "校长谜语④：所有证据都指向同一个____！", prompt: "选出「证据」的正确英文", options: ["evidence", "incident", "audience", "entrance"], answer: 0, word: "evidence", meaning: "证据", explanation: "evidence 证据（不可数名词）。" },
      { id: "pri_a5", speakerLine: "校长终极考：面对棘手难题，最重要的是保持____。", prompt: "选出「逻辑」对应的英文", options: ["logic", "magic", "topic", "panic"], answer: 0, word: "logic", meaning: "逻辑", explanation: "logic 逻辑，panic 是恐慌。" },
    ],
  },
  boss_examiner: {
    basic: [
      { id: "ex_b1", speakerLine: "考官按表：\"用十秒告诉我，你为什么站在辩论台上？\"", prompt: "选出「观点、看法」的准确表达", options: ["opinion", "option", "onion", "office"], answer: 0, word: "opinion", meaning: "观点", explanation: "in my opinion 意为在我看来。" },
      { id: "ex_b2", speakerLine: "考官：\"没有数据支撑的句子，我不予认可！\"", prompt: "选出「分析」对应的动词", options: ["analyze", "apologize", "advertise", "advise"], answer: 0, word: "analyze", meaning: "分析", explanation: "analyze 分析（数据、问题）。" },
      { id: "ex_b3", speakerLine: "考官：\"对方辩友逻辑有漏洞，请精准____！\"", prompt: "选出「揭露、指出漏洞」的动词", options: ["expose", "expect", "explore", "export"], answer: 0, word: "expose", meaning: "揭露", explanation: "expose a flaw 揭露漏洞。" },
      { id: "ex_b4", speakerLine: "考官：\"掌声不能说明一切，你的核心____是什么？\"", prompt: "选出「论点、论据」", options: ["argument", "agreement", "apartment", "amusement"], answer: 0, word: "argument", meaning: "论点；辩论", explanation: "argument 论点、辩论。" },
      { id: "ex_b5", speakerLine: "考官停表：\"最后一题，语言真正的意义在于？\"", prompt: "选出「视角、视野」", options: ["perspective", "protective", "detective", "effective"], answer: 0, word: "perspective", meaning: "视角；视野", explanation: "perspective 意为视角、洞察力。" },
    ],
    advanced: [
      { id: "ex_a1", speakerLine: "考官按表：\"别把主观臆断当事实！\"", prompt: "选出「假设、主观臆断」", options: ["assumption", "consumption", "description", "instruction"], answer: 0, word: "assumption", meaning: "假设；臆断", explanation: "assumption 假定、臆断。" },
      { id: "ex_a2", speakerLine: "考官：\"这段陈词很有力量，但还缺少让人信服的结尾！\"", prompt: "选出「令人信服的」", options: ["compelling", "confusing", "competing", "complaining"], answer: 0, word: "compelling", meaning: "令人信服的", explanation: "a compelling argument 令人信服的论点。" },
      { id: "ex_a3", speakerLine: "考官：\"面对质疑时，选手最可贵的品质是____。\"", prompt: "选出「有韧性的、百折不挠的」", options: ["resilient", "reluctant", "relevant", "resident"], answer: 0, word: "resilient", meaning: "有韧性的", explanation: "resilient 意为有弹性的、能迅速恢复的、坚韧的。" },
      { id: "ex_a4", speakerLine: "考官：\"记住，每一场辩论的起点都是独立____。\"", prompt: "选出「探究、质询」", options: ["inquiry", "injury", "industry", "infancy"], answer: 0, word: "inquiry", meaning: "探究", explanation: "inquiry 探究、调查。" },
      { id: "ex_a5", speakerLine: "考官微笑停表：\"漂亮，所有线索已经____为胜利！\"", prompt: "选出「汇聚、集中」", options: ["converge", "conserve", "convert", "convince"], answer: 0, word: "converge", meaning: "汇聚", explanation: "converge on/at 汇聚于……。" },
    ],
  },
};

export function getBossQuestionsForCourse(bossKey: string, courseCode: string): BossQuestion[] {
  const bank = BOSS_QUESTION_BANKS[bossKey] ?? BOSS_QUESTION_BANKS.boss_bee;
  const band = normalizeLevelBand(courseCode);
  return band === "primary" || band === "ket" ? bank.basic : bank.advanced;
}

export type MapNodeComputedState = {
  unlocked: boolean;
  cleared: boolean;
  stars: number;
  isCurrent: boolean;
};

/** 计算大地图每个节点的解锁与当前站位状态（支持区域踢馆通关解锁前置故事） */
export function computeMapNodeStates(
  world: AdventureWorldDef,
  clearedStarsByNode: Map<string, number>,
): Map<string, MapNodeComputedState> {
  const result = new Map<string, MapNodeComputedState>();
  const clearedZonesByBoss = new Set<number>();
  for (const n of world.nodes) {
    if (n.zoneBoss && (clearedStarsByNode.get(n.key) ?? 0) > 0) {
      clearedZonesByBoss.add(n.zoneIndex);
    }
  }

  let currentAssigned = false;
  for (let i = 0; i < world.nodes.length; i++) {
    const n = world.nodes[i];
    const stars = clearedStarsByNode.get(n.key) ?? 0;
    const cleared = stars > 0;
    const prevCleared = i === 0 || (clearedStarsByNode.get(world.nodes[i - 1].key) ?? 0) > 0;
    const prevZoneCleared = n.zoneIndex === 0 || clearedZonesByBoss.has(n.zoneIndex - 1);
    // 支持区域踢馆：当前区 BOSS 常驻可踢馆挑战，或前置节点已通则解锁
    const unlocked = i === 0 || prevCleared || prevZoneCleared || Boolean(n.zoneBoss && prevZoneCleared) || clearedZonesByBoss.has(n.zoneIndex);

    const isCurrent = !currentAssigned && unlocked && !cleared && !clearedZonesByBoss.has(n.zoneIndex);
    if (isCurrent) currentAssigned = true;

    result.set(n.key, { unlocked, cleared, stars, isCurrent });
  }

  if (!currentAssigned && world.nodes.length > 0) {
    const last = world.nodes[world.nodes.length - 1];
    const prev = result.get(last.key)!;
    result.set(last.key, { ...prev, isCurrent: true });
  }

  return result;
}
