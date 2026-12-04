import type { MinigameDef, MinigameKey } from "../types";

const def = (
  key: MinigameKey, name: string, icon: string,
  engine: MinigameDef["engine"], unit: MinigameDef["unit"], batch: MinigameDef["batch"], hint: string,
): MinigameDef => ({ key, name, icon, engine, unit, hint, batch });

export const MINIGAME_DEFS: Record<MinigameKey, MinigameDef> = {
  spell: def("spell", "拼词施法", "⚔️", "assemble", "word", 1, "选一张咒语卡，用字母牌拼出单词施法。词越长，金币越多。"),
  fill: def("fill", "缺字补碑", "🧩", "assemble", "word", 1, "单词缺了字母，从下面挑字母补全它。"),
  anagram: def("anagram", "乱序重排", "🔀", "assemble", "word", 1, "字母被打乱了，按正确顺序点出来。"),
  dictation: def("dictation", "听写拼词", "🎧", "assemble", "word", 1, "只听发音，把单词拼出来。"),
  jigsaw: def("jigsaw", "碎语拼碑", "🪨", "sequence", "sentence", 1, "把单词拼图排成一句通顺的英文。"),
  chain: def("chain", "句子接龙", "🔗", "sequence", "sentence", 1, "看中文意思，每次选出句子里下一个正确的词。"),
  river: def("river", "句子过河", "🌊", "sequence", "sentence", 1, "踩着单词石块，按语序过河。"),
  sentenceRain: def("sentenceRain", "句子拼图雨", "🌧️", "sequence", "sentence", 1, "按语序接住落下的词块。"),
  whack: def("whack", "回声捕手", "🔨", "catch", "word", 2, "听发音，敲中写着这个词的地鼠。"),
  letterRain: def("letterRain", "字母雨", "🔤", "catch", "word", 2, "字母落下，按单词顺序点它们。"),
  bubbles: def("bubbles", "泡泡拼词", "🫧", "catch", "word", 2, "戳破泡泡，按顺序收集字母。"),
  treasure: def("treasure", "听音寻宝", "🗝️", "catch", "word", 2, "听发音，打开写着正确单词的宝箱。"),
  spot: def("spot", "找错词", "🔍", "catch", "word", 2, "找出拼错的那个词。"),
  flash: def("flash", "闪词快答", "⚡", "catch", "word", 2, "单词只闪现一秒，快速选出它的意思。"),
  match: def("match", "词义连连看", "🃏", "match", "word", 2, "点一个单词再点它的释义，配对消除。"),
  memory: def("memory", "记忆星图", "✨", "match", "word", 2, "翻开两颗星，配对单词和释义。"),
  crush: def("crush", "词义消消乐", "🍬", "match", "word", 2, "交换相邻方块，让单词和释义配对。"),
  domino: def("domino", "单词多米诺", "🁣", "match", "word", 2, "用词义相连的骨牌接成一条链。"),
  feed: def("feed", "词义投喂", "🍖", "match", "word", 2, "把单词拖给要吃的释义。"),
  snake: def("snake", "灵兽追猎", "🐍", "steer", "word", 3, "你就是灵兽：按顺序吃字母，躲开干扰。"),
  maze: def("maze", "迷雾迷宫", "🌫️", "steer", "word", 3, "在迷宫里按顺序收集字母，找到出口。"),
  echoMaze: def("echoMaze", "回声迷宫", "🕳️", "steer", "word", 3, "岔路口听发音，选对隧道。"),
  flight: def("flight", "雾海飞行", "🦋", "lane", "word", 3, "飞过三道门，选对单词的门穿过。"),
  earRun: def("earRun", "听音快跑", "👂", "lane", "word", 3, "听发音，滑向正确的跑道。"),
  parkour: def("parkour", "单词跑酷", "🏃", "lane", "word", 3, "看释义，跳过障碍穿过正确的词门。"),
  minecart: def("minecart", "拼词矿车", "⛏️", "lane", "word", 3, "切换轨道，按顺序收集字母。"),
  gatekeeper: def("gatekeeper", "语法守门人", "🚪", "lane", "sentence", 3, "选语法正确的句子，打开大门。"),
  wheel: def("wheel", "转盘咒语", "🎡", "timing", "word", 4, "转盘转动，停在下一个正确字母上。"),
  fishing: def("fishing", "字母钓鱼", "🎣", "timing", "word", 4, "字母游过，按顺序钓起来。"),
  breakout: def("breakout", "打砖块拼词", "🧱", "timing", "word", 4, "弹球打碎字母砖，按顺序拼出单词。"),
  towerDefense: def("towerDefense", "单词塔防", "🏰", "defense", "word", 4, "敌人顶着释义逼近，施放对应的单词击退。"),
  snowball: def("snowball", "雪球大战", "❄️", "defense", "word", 4, "朝正确释义的靶子扔雪球。"),
};

export const BATCH1_MINIGAMES: MinigameKey[] = [
  "spell", "fill", "anagram", "dictation",
  "jigsaw", "chain", "river", "sentenceRain",
];

export function isImplemented(key: string): key is MinigameKey {
  return key in MINIGAME_DEFS && MINIGAME_DEFS[key as MinigameKey].batch === 1;
}