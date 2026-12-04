import { KET_WORDS, KET_GRAMMAR } from "./seed-ket";

export type SeedWord = {
  text: string;
  meaning: string;        // 中文释义
  phonetic: string;       // IPA 音标，例如 /ˈæpl/
  example: string;        // 简短英文例句
  exampleMeaning: string; // 例句中文翻译
  frequency: number;      // 整数，越小越常用（1 = 最常用）
};

export type SeedGrammar = {
  prompt: string;         // 含 ___ 空格的英文句子，例如 "I ___ a student."
  options: string[];      // 恰好 4 个选项
  answer: number;         // 正确选项的索引（0-3）
  explanation: string;    // 中文解析
};

export type SeedCourse = {
  language: "en";
  code: "primary" | "middle" | "high" | "ket";
  title: string;
  description: string;
  icon: string;           // 单个 emoji
  sortOrder: number;      // 0,1,2
  words: SeedWord[];
  grammar: SeedGrammar[];
};

export const SEED_COURSES: SeedCourse[] = [
  {
    language: "en",
    code: "primary",
    title: "小学英语",
    description: "小学阶段基础英语词汇与语法，覆盖常见生活用词以及 be 动词、人称代词、单复数、介词等入门语法。",
    icon: "🧩",
    sortOrder: 0,
    words: [
      { text: "the", meaning: "这；那", phonetic: "/ðə/", example: "The book is on the desk.", exampleMeaning: "书在桌子上。", frequency: 1 },
      { text: "a", meaning: "一个", phonetic: "/ə/", example: "I have a cat.", exampleMeaning: "我有一只猫。", frequency: 2 },
      { text: "I", meaning: "我", phonetic: "/aɪ/", example: "I am a boy.", exampleMeaning: "我是一个男孩。", frequency: 3 },
      { text: "you", meaning: "你；你们", phonetic: "/juː/", example: "You are my friend.", exampleMeaning: "你是我的朋友。", frequency: 4 },
      { text: "he", meaning: "他", phonetic: "/hiː/", example: "He is tall.", exampleMeaning: "他很高。", frequency: 5 },
      { text: "she", meaning: "她", phonetic: "/ʃiː/", example: "She is kind.", exampleMeaning: "她很善良。", frequency: 6 },
      { text: "is", meaning: "是（第三人称单数）", phonetic: "/ɪz/", example: "This is a pen.", exampleMeaning: "这是一支钢笔。", frequency: 7 },
      { text: "are", meaning: "是（复数或 you 用）", phonetic: "/ɑː(r)/", example: "They are students.", exampleMeaning: "他们是学生。", frequency: 8 },
      { text: "am", meaning: "是（I 用）", phonetic: "/æm/", example: "I am happy.", exampleMeaning: "我很开心。", frequency: 9 },
      { text: "not", meaning: "不", phonetic: "/nɒt/", example: "It is not big.", exampleMeaning: "它不大。", frequency: 10 },
      { text: "and", meaning: "和", phonetic: "/ænd/", example: "You and me are friends.", exampleMeaning: "你和我是朋友。", frequency: 11 },
      { text: "of", meaning: "……的", phonetic: "/ɒv/", example: "a cup of tea", exampleMeaning: "一杯茶", frequency: 12 },
      { text: "to", meaning: "到；向", phonetic: "/tuː/", example: "Go to school.", exampleMeaning: "去上学。", frequency: 13 },
      { text: "in", meaning: "在……里面", phonetic: "/ɪn/", example: "The ball is in the box.", exampleMeaning: "球在盒子里。", frequency: 14 },
      { text: "on", meaning: "在……上面", phonetic: "/ɒn/", example: "The book is on the table.", exampleMeaning: "书在桌子上。", frequency: 15 },
      { text: "at", meaning: "在（地点或时刻）", phonetic: "/æt/", example: "I am at home.", exampleMeaning: "我在家。", frequency: 16 },
      { text: "it", meaning: "它", phonetic: "/ɪt/", example: "It is a dog.", exampleMeaning: "它是一只狗。", frequency: 17 },
      { text: "we", meaning: "我们", phonetic: "/wiː/", example: "We are happy.", exampleMeaning: "我们很开心。", frequency: 18 },
      { text: "they", meaning: "他们", phonetic: "/ðeɪ/", example: "They like apples.", exampleMeaning: "他们喜欢苹果。", frequency: 19 },
      { text: "this", meaning: "这个", phonetic: "/ðɪs/", example: "This is my bag.", exampleMeaning: "这是我的包。", frequency: 20 },
      { text: "that", meaning: "那个", phonetic: "/ðæt/", example: "That is a bird.", exampleMeaning: "那是一只鸟。", frequency: 21 },
      { text: "my", meaning: "我的", phonetic: "/maɪ/", example: "My name is Tom.", exampleMeaning: "我的名字是汤姆。", frequency: 22 },
      { text: "your", meaning: "你的；你们的", phonetic: "/jɔː(r)/", example: "What is your name?", exampleMeaning: "你叫什么名字？", frequency: 23 },
      { text: "apple", meaning: "苹果", phonetic: "/ˈæpl/", example: "I eat an apple.", exampleMeaning: "我吃一个苹果。", frequency: 24 },
      { text: "book", meaning: "书", phonetic: "/bʊk/", example: "I read a book.", exampleMeaning: "我读一本书。", frequency: 25 },
      { text: "cat", meaning: "猫", phonetic: "/kæt/", example: "The cat is small.", exampleMeaning: "这只猫很小。", frequency: 26 },
      { text: "dog", meaning: "狗", phonetic: "/dɒɡ/", example: "I have a dog.", exampleMeaning: "我有一只狗。", frequency: 27 },
      { text: "school", meaning: "学校", phonetic: "/skuːl/", example: "I go to school.", exampleMeaning: "我去上学。", frequency: 28 },
      { text: "teacher", meaning: "老师", phonetic: "/ˈtiːtʃə(r)/", example: "She is my teacher.", exampleMeaning: "她是我的老师。", frequency: 29 },
      { text: "student", meaning: "学生", phonetic: "/ˈstjuːdnt/", example: "He is a student.", exampleMeaning: "他是一名学生。", frequency: 30 },
      { text: "run", meaning: "跑", phonetic: "/rʌn/", example: "I can run fast.", exampleMeaning: "我能跑得快。", frequency: 31 },
      { text: "eat", meaning: "吃", phonetic: "/iːt/", example: "I eat breakfast.", exampleMeaning: "我吃早饭。", frequency: 32 },
      { text: "drink", meaning: "喝", phonetic: "/drɪŋk/", example: "I drink milk.", exampleMeaning: "我喝牛奶。", frequency: 33 },
      { text: "water", meaning: "水", phonetic: "/ˈwɔːtə(r)/", example: "I drink water.", exampleMeaning: "我喝水。", frequency: 34 },
      { text: "milk", meaning: "牛奶", phonetic: "/mɪlk/", example: "I like milk.", exampleMeaning: "我喜欢牛奶。", frequency: 35 },
      { text: "good", meaning: "好的", phonetic: "/ɡʊd/", example: "It is a good day.", exampleMeaning: "今天是个好日子。", frequency: 36 },
      { text: "big", meaning: "大的", phonetic: "/bɪɡ/", example: "The elephant is big.", exampleMeaning: "大象很大。", frequency: 37 },
      { text: "small", meaning: "小的", phonetic: "/smɔːl/", example: "The ant is small.", exampleMeaning: "蚂蚁很小。", frequency: 38 },
      { text: "red", meaning: "红色的", phonetic: "/red/", example: "The apple is red.", exampleMeaning: "苹果是红色的。", frequency: 39 },
      { text: "blue", meaning: "蓝色的", phonetic: "/bluː/", example: "The sky is blue.", exampleMeaning: "天空是蓝色的。", frequency: 40 },
      { text: "one", meaning: "一", phonetic: "/wʌn/", example: "I have one pen.", exampleMeaning: "我有一支钢笔。", frequency: 41 },
      { text: "two", meaning: "二", phonetic: "/tuː/", example: "Two and two is four.", exampleMeaning: "二加二等于四。", frequency: 42 },
      { text: "three", meaning: "三", phonetic: "/θriː/", example: "There are three books.", exampleMeaning: "有三本书。", frequency: 43 },
      { text: "happy", meaning: "高兴的", phonetic: "/ˈhæpi/", example: "I am happy today.", exampleMeaning: "我今天很高兴。", frequency: 44 },
      { text: "friend", meaning: "朋友", phonetic: "/frend/", example: "She is my friend.", exampleMeaning: "她是我的朋友。", frequency: 45 },
      { text: "family", meaning: "家庭", phonetic: "/ˈfæməli/", example: "I love my family.", exampleMeaning: "我爱我的家庭。", frequency: 46 },
      { text: "house", meaning: "房子", phonetic: "/haʊs/", example: "My house is big.", exampleMeaning: "我的房子很大。", frequency: 47 },
      { text: "car", meaning: "汽车", phonetic: "/kɑː(r)/", example: "My father has a car.", exampleMeaning: "我爸爸有一辆车。", frequency: 48 },
      { text: "day", meaning: "天；日子", phonetic: "/deɪ/", example: "Have a good day!", exampleMeaning: "祝你今天愉快！", frequency: 49 },
      { text: "time", meaning: "时间", phonetic: "/taɪm/", example: "What time is it?", exampleMeaning: "几点了？", frequency: 50 },
      { text: "like", meaning: "喜欢", phonetic: "/laɪk/", example: "I like apples.", exampleMeaning: "我喜欢苹果。", frequency: 51 },
      { text: "play", meaning: "玩", phonetic: "/pleɪ/", example: "Let's play games.", exampleMeaning: "我们玩游戏吧。", frequency: 52 },
      { text: "read", meaning: "读", phonetic: "/riːd/", example: "I read every day.", exampleMeaning: "我每天读书。", frequency: 53 },
      { text: "write", meaning: "写", phonetic: "/raɪt/", example: "I can write my name.", exampleMeaning: "我会写我的名字。", frequency: 54 },
      { text: "home", meaning: "家", phonetic: "/həʊm/", example: "I go home at five.", exampleMeaning: "我五点回家。", frequency: 55 }
    ],
    grammar: [
      {
        prompt: "I ___ a student.",
        options: ["am", "is", "are", "be"],
        answer: 0,
        explanation: "主语是 I，be 动词固定搭配用 am。"
      },
      {
        prompt: "She ___ my sister.",
        options: ["is", "am", "are", "be"],
        answer: 0,
        explanation: "主语 she 是第三人称单数，be 动词用 is。"
      },
      {
        prompt: "I have two ___.",
        options: ["book", "books", "bookes", "a book"],
        answer: 1,
        explanation: "two 表示复数，book 的复数形式直接加 s，即 books。"
      },
      {
        prompt: "There are five ___ on the desk.",
        options: ["pen", "pens", "penes", "a pen"],
        answer: 1,
        explanation: "five 表示复数，pen 的复数加 s，即 pens。"
      },
      {
        prompt: "___ are my friends.",
        options: ["They", "He", "She", "It"],
        answer: 0,
        explanation: "friends 是复数，主语也要用表示复数的代词 They。"
      },
      {
        prompt: "The ball is ___ the box.",
        options: ["in", "on", "under", "at"],
        answer: 0,
        explanation: "表示在盒子内部要用介词 in。"
      },
      {
        prompt: "The book is ___ the table.",
        options: ["on", "in", "under", "at"],
        answer: 0,
        explanation: "表示在桌子表面上方接触，要用介词 on。"
      },
      {
        prompt: "The cat is ___ the chair.",
        options: ["under", "on", "in", "at"],
        answer: 0,
        explanation: "表示在椅子下方，要用介词 under。"
      },
      {
        prompt: "This is ___ book.",
        options: ["my", "mine", "I", "me"],
        answer: 0,
        explanation: "修饰名词 book 要用形容词性物主代词 my。"
      },
      {
        prompt: "I have ___ apple.",
        options: ["an", "a", "the", "two"],
        answer: 0,
        explanation: "apple 以元音音素 /æ/ 开头，前面用 an。"
      }
    ]
  },
  {
    language: "en",
    code: "middle",
    title: "初中英语（中考）",
    description: "中考核心词汇与语法，覆盖一般现在/过去/将来/现在完成时态、宾语从句、比较级与情态动词等必考考点。",
    icon: "📗",
    sortOrder: 1,
    words: [
      { text: "the", meaning: "这；那", phonetic: "/ðə/", example: "The sun rises in the east.", exampleMeaning: "太阳从东方升起。", frequency: 1 },
      { text: "and", meaning: "和；并且", phonetic: "/ænd/", example: "You and I are good friends.", exampleMeaning: "你和我是好朋友。", frequency: 2 },
      { text: "but", meaning: "但是", phonetic: "/bʌt/", example: "I like apples but she likes bananas.", exampleMeaning: "我喜欢苹果，但她喜欢香蕉。", frequency: 3 },
      { text: "because", meaning: "因为", phonetic: "/bɪˈkɒz/", example: "I am happy because I passed the exam.", exampleMeaning: "我很高兴，因为我通过了考试。", frequency: 4 },
      { text: "so", meaning: "所以", phonetic: "/səʊ/", example: "It rained, so I stayed at home.", exampleMeaning: "下雨了，所以我待在家里。", frequency: 5 },
      { text: "if", meaning: "如果", phonetic: "/ɪf/", example: "If it rains, we will stay at home.", exampleMeaning: "如果下雨，我们就待在家里。", frequency: 6 },
      { text: "when", meaning: "当……时候", phonetic: "/wen/", example: "When I was young, I lived here.", exampleMeaning: "我小时候住在这里。", frequency: 7 },
      { text: "what", meaning: "什么", phonetic: "/wɒt/", example: "What is your name?", exampleMeaning: "你叫什么名字？", frequency: 8 },
      { text: "how", meaning: "怎样；如何", phonetic: "/haʊ/", example: "How do you go to school?", exampleMeaning: "你怎样去上学？", frequency: 9 },
      { text: "where", meaning: "哪里", phonetic: "/weə(r)/", example: "Where is the library?", exampleMeaning: "图书馆在哪里？", frequency: 10 },
      { text: "very", meaning: "非常", phonetic: "/ˈveri/", example: "She is very kind.", exampleMeaning: "她非常善良。", frequency: 11 },
      { text: "also", meaning: "也", phonetic: "/ˈɔːlsəʊ/", example: "I also like music.", exampleMeaning: "我也喜欢音乐。", frequency: 12 },
      { text: "too", meaning: "也；太", phonetic: "/tuː/", example: "I like it too.", exampleMeaning: "我也喜欢它。", frequency: 13 },
      { text: "many", meaning: "许多（修饰可数名词）", phonetic: "/ˈmeni/", example: "I have many books.", exampleMeaning: "我有许多书。", frequency: 14 },
      { text: "much", meaning: "许多（修饰不可数名词）", phonetic: "/mʌtʃ/", example: "There is much water in the bottle.", exampleMeaning: "瓶子里有许多水。", frequency: 15 },
      { text: "more", meaning: "更多", phonetic: "/mɔː(r)/", example: "I want more milk.", exampleMeaning: "我想要更多牛奶。", frequency: 16 },
      { text: "most", meaning: "最多；大多数", phonetic: "/məʊst/", example: "She is the most beautiful girl in our class.", exampleMeaning: "她是我们班最漂亮的女孩。", frequency: 17 },
      { text: "some", meaning: "一些", phonetic: "/sʌm/", example: "I have some friends.", exampleMeaning: "我有一些朋友。", frequency: 18 },
      { text: "any", meaning: "任何；一些", phonetic: "/ˈeni/", example: "Do you have any questions?", exampleMeaning: "你有问题吗？", frequency: 19 },
      { text: "other", meaning: "其他的", phonetic: "/ˈʌðə(r)/", example: "I have no other choice.", exampleMeaning: "我没有别的选择。", frequency: 20 },
      { text: "about", meaning: "关于", phonetic: "/əˈbaʊt/", example: "This book is about animals.", exampleMeaning: "这本书是关于动物的。", frequency: 21 },
      { text: "after", meaning: "在……之后", phonetic: "/ˈɑːftə(r)/", example: "I play sports after school.", exampleMeaning: "我放学后做运动。", frequency: 22 },
      { text: "before", meaning: "在……之前", phonetic: "/bɪˈfɔː(r)/", example: "Wash your hands before dinner.", exampleMeaning: "饭前要洗手。", frequency: 23 },
      { text: "with", meaning: "和……一起", phonetic: "/wɪð/", example: "I go to school with my friend.", exampleMeaning: "我和朋友一起上学。", frequency: 24 },
      { text: "for", meaning: "为了；给", phonetic: "/fɔː(r)/", example: "This gift is for you.", exampleMeaning: "这份礼物是给你的。", frequency: 25 },
      { text: "from", meaning: "从；来自", phonetic: "/frɒm/", example: "I am from China.", exampleMeaning: "我来自中国。", frequency: 26 },
      { text: "environment", meaning: "环境", phonetic: "/ɪnˈvaɪrənmənt/", example: "We should protect the environment.", exampleMeaning: "我们应该保护环境。", frequency: 27 },
      { text: "experience", meaning: "经历；经验", phonetic: "/ɪkˈspɪəriəns/", example: "It was a wonderful experience.", exampleMeaning: "那是一次美妙的经历。", frequency: 28 },
      { text: "develop", meaning: "发展；开发", phonetic: "/dɪˈveləp/", example: "China is developing fast.", exampleMeaning: "中国发展很快。", frequency: 29 },
      { text: "however", meaning: "然而；可是", phonetic: "/haʊˈevə(r)/", example: "It is hard; however, I will try.", exampleMeaning: "这很难，然而我会尝试。", frequency: 30 },
      { text: "although", meaning: "虽然；尽管", phonetic: "/ɔːlˈðəʊ/", example: "Although it rained, we went out.", exampleMeaning: "虽然下雨了，我们还是出去了。", frequency: 31 },
      { text: "important", meaning: "重要的", phonetic: "/ɪmˈpɔːtnt/", example: "English is important for us.", exampleMeaning: "英语对我们很重要。", frequency: 32 },
      { text: "different", meaning: "不同的", phonetic: "/ˈdɪfrənt/", example: "We have different ideas.", exampleMeaning: "我们有不同的想法。", frequency: 33 },
      { text: "difficult", meaning: "困难的", phonetic: "/ˈdɪfɪkəlt/", example: "Math is difficult for me.", exampleMeaning: "数学对我来说很难。", frequency: 34 },
      { text: "easy", meaning: "容易的", phonetic: "/ˈiːzi/", example: "This question is easy.", exampleMeaning: "这个问题很简单。", frequency: 35 },
      { text: "interesting", meaning: "有趣的", phonetic: "/ˈɪntrəstɪŋ/", example: "The story is interesting.", exampleMeaning: "这个故事很有趣。", frequency: 36 },
      { text: "beautiful", meaning: "美丽的", phonetic: "/ˈbjuːtɪfl/", example: "The park is beautiful in spring.", exampleMeaning: "春天的公园很美。", frequency: 37 },
      { text: "delicious", meaning: "美味的", phonetic: "/dɪˈlɪʃəs/", example: "The food is delicious.", exampleMeaning: "食物很美味。", frequency: 38 },
      { text: "healthy", meaning: "健康的", phonetic: "/ˈhelθi/", example: "Eat healthy food every day.", exampleMeaning: "每天吃健康的食物。", frequency: 39 },
      { text: "useful", meaning: "有用的", phonetic: "/ˈjuːsfl/", example: "This tool is very useful.", exampleMeaning: "这个工具很有用。", frequency: 40 },
      { text: "enjoy", meaning: "享受；喜欢", phonetic: "/ɪnˈdʒɔɪ/", example: "I enjoy reading books.", exampleMeaning: "我喜欢读书。", frequency: 41 },
      { text: "decide", meaning: "决定", phonetic: "/dɪˈsaɪd/", example: "I decide to study hard.", exampleMeaning: "我决定努力学习。", frequency: 42 },
      { text: "remember", meaning: "记得", phonetic: "/rɪˈmembə(r)/", example: "Remember to close the door.", exampleMeaning: "记得关门。", frequency: 43 },
      { text: "forget", meaning: "忘记", phonetic: "/fəˈɡet/", example: "Don't forget your book.", exampleMeaning: "别忘了你的书。", frequency: 44 },
      { text: "improve", meaning: "提高；改善", phonetic: "/ɪmˈpruːv/", example: "I want to improve my English.", exampleMeaning: "我想提高我的英语。", frequency: 45 },
      { text: "practice", meaning: "练习", phonetic: "/ˈpræktɪs/", example: "Practice makes perfect.", exampleMeaning: "熟能生巧。", frequency: 46 },
      { text: "study", meaning: "学习", phonetic: "/ˈstʌdi/", example: "I study English every day.", exampleMeaning: "我每天学英语。", frequency: 47 },
      { text: "learn", meaning: "学习；学会", phonetic: "/lɜːn/", example: "I learn a lot from my teacher.", exampleMeaning: "我从老师那里学到很多。", frequency: 48 },
      { text: "teach", meaning: "教", phonetic: "/tiːtʃ/", example: "She teaches us English.", exampleMeaning: "她教我们英语。", frequency: 49 },
      { text: "help", meaning: "帮助", phonetic: "/help/", example: "Can you help me?", exampleMeaning: "你能帮我吗？", frequency: 50 },
      { text: "try", meaning: "尝试；努力", phonetic: "/traɪ/", example: "Try again, please.", exampleMeaning: "请再试一次。", frequency: 51 },
      { text: "start", meaning: "开始", phonetic: "/stɑːt/", example: "The class starts at eight.", exampleMeaning: "八点开始上课。", frequency: 52 },
      { text: "finish", meaning: "完成", phonetic: "/ˈfɪnɪʃ/", example: "I finish my homework at seven.", exampleMeaning: "我七点完成作业。", frequency: 53 },
      { text: "travel", meaning: "旅行", phonetic: "/ˈtrævl/", example: "I love to travel in summer.", exampleMeaning: "我喜欢在夏天旅行。", frequency: 54 },
      { text: "visit", meaning: "参观；拜访", phonetic: "/ˈvɪzɪt/", example: "I visit my grandma on weekends.", exampleMeaning: "我周末看望奶奶。", frequency: 55 },
      { text: "future", meaning: "未来", phonetic: "/ˈfjuːtʃə(r)/", example: "What will you do in the future?", exampleMeaning: "你将来要做什么？", frequency: 56 },
      { text: "success", meaning: "成功", phonetic: "/səkˈses/", example: "Hard work leads to success.", exampleMeaning: "努力工作带来成功。", frequency: 57 },
      { text: "problem", meaning: "问题；难题", phonetic: "/ˈprɒbləm/", example: "I have a problem with my bike.", exampleMeaning: "我的自行车出了问题。", frequency: 58 },
      { text: "answer", meaning: "答案；回答", phonetic: "/ˈɑːnsə(r)/", example: "What is the answer to this question?", exampleMeaning: "这个问题的答案是什么？", frequency: 59 },
      { text: "question", meaning: "问题", phonetic: "/ˈkwestʃən/", example: "May I ask you a question?", exampleMeaning: "我可以问你一个问题吗？", frequency: 60 },
      { text: "word", meaning: "单词", phonetic: "/wɜːd/", example: "Learn five new words today.", exampleMeaning: "今天学五个新单词。", frequency: 61 },
      { text: "sentence", meaning: "句子", phonetic: "/ˈsentəns/", example: "Write a sentence with this word.", exampleMeaning: "用这个单词写一个句子。", frequency: 62 },
      { text: "exercise", meaning: "锻炼；练习", phonetic: "/ˈeksəsaɪz/", example: "We do morning exercises at school.", exampleMeaning: "我们在学校做早操。", frequency: 63 },
      { text: "homework", meaning: "家庭作业", phonetic: "/ˈhəʊmwɜːk/", example: "I do my homework after dinner.", exampleMeaning: "我晚饭后做家庭作业。", frequency: 64 },
      { text: "subject", meaning: "科目；主题", phonetic: "/ˈsʌbdʒɪkt/", example: "My favorite subject is English.", exampleMeaning: "我最喜欢的科目是英语。", frequency: 65 }
    ],
    grammar: [
      {
        prompt: "She ___ to school every day.",
        options: ["goes", "go", "went", "going"],
        answer: 0,
        explanation: "every day 表示一般现在时，主语 she 是第三人称单数，动词 go 要加 es 变为 goes。"
      },
      {
        prompt: "I ___ my homework yesterday.",
        options: ["finished", "finish", "finishes", "finishing"],
        answer: 0,
        explanation: "yesterday 表示过去，要用一般过去时，finish 的过去式是 finished。"
      },
      {
        prompt: "We ___ a picnic tomorrow.",
        options: ["will have", "have", "had", "has"],
        answer: 0,
        explanation: "tomorrow 表示将来，用一般将来时 will + 动词原形，即 will have。"
      },
      {
        prompt: "I ___ finished my homework.",
        options: ["have", "has", "had", "am"],
        answer: 0,
        explanation: "现在完成时结构为 have/has + 过去分词，主语是 I，用 have。"
      },
      {
        prompt: "He asked me ___ I liked the book.",
        options: ["if", "that", "what", "which"],
        answer: 0,
        explanation: "宾语从句中表示“是否”用 if 或 whether，这里选 if。"
      },
      {
        prompt: "Do you know ___?",
        options: ["where he lives", "where does he live", "where he live", "where does he lives"],
        answer: 0,
        explanation: "宾语从句要用陈述语序，且主语 he 是第三人称单数，动词用 lives。"
      },
      {
        prompt: "She is ___ than her sister.",
        options: ["taller", "tall", "tallest", "more tall"],
        answer: 0,
        explanation: "句中有 than，要用比较级，tall 的比较级是 taller。"
      },
      {
        prompt: "He is the ___ student in our class.",
        options: ["best", "good", "better", "well"],
        answer: 0,
        explanation: "in our class 表示范围，要用最高级，good 的最高级是 best。"
      },
      {
        prompt: "You ___ smoke here. It's not allowed.",
        options: ["mustn't", "needn't", "can", "may"],
        answer: 0,
        explanation: "根据“不被允许”可知此处表示禁止，用 mustn't。"
      },
      {
        prompt: "-Must I finish it today? -No, you ___.",
        options: ["needn't", "mustn't", "can't", "shouldn't"],
        answer: 0,
        explanation: "must 提问的否定回答表示“不必”，用 needn't，而不是 mustn't（禁止）。"
      }
    ]
  },
  {
    language: "en",
    code: "high",
    title: "高中英语（高考）",
    description: "高考高频词汇与语法，覆盖非谓语动词、虚拟语气、定语从句、倒装句与强调句等重难点。",
    icon: "📕",
    sortOrder: 2,
    words: [
      { text: "significant", meaning: "重要的；有意义的", phonetic: "/sɪɡˈnɪfɪkənt/", example: "This is a significant discovery.", exampleMeaning: "这是一项重大发现。", frequency: 1 },
      { text: "challenge", meaning: "挑战", phonetic: "/ˈtʃælɪndʒ/", example: "Life is full of challenges.", exampleMeaning: "生活充满挑战。", frequency: 2 },
      { text: "opportunity", meaning: "机会", phonetic: "/ˌɒpəˈtjuːnəti/", example: "It is a good opportunity for you.", exampleMeaning: "这对你是个好机会。", frequency: 3 },
      { text: "nevertheless", meaning: "然而；尽管如此", phonetic: "/ˌnevəðəˈles/", example: "It is difficult; nevertheless, we must try.", exampleMeaning: "这很难，尽管如此我们必须尝试。", frequency: 4 },
      { text: "consequence", meaning: "后果；结果", phonetic: "/ˈkɒnsɪkwəns/", example: "Every action has a consequence.", exampleMeaning: "每个行为都有后果。", frequency: 5 },
      { text: "contribute", meaning: "贡献；捐献", phonetic: "/kənˈtrɪbjuːt/", example: "Everyone can contribute to society.", exampleMeaning: "每个人都能为社会做贡献。", frequency: 6 },
      { text: "achieve", meaning: "实现；达到", phonetic: "/əˈtʃiːv/", example: "He achieved his dream at last.", exampleMeaning: "他终于实现了梦想。", frequency: 7 },
      { text: "succeed", meaning: "成功", phonetic: "/səkˈsiːd/", example: "She succeeded in the exam.", exampleMeaning: "她考试成功了。", frequency: 8 },
      { text: "failure", meaning: "失败", phonetic: "/ˈfeɪljə(r)/", example: "Failure is the mother of success.", exampleMeaning: "失败是成功之母。", frequency: 9 },
      { text: "attitude", meaning: "态度", phonetic: "/ˈætɪtjuːd/", example: "Attitude is everything.", exampleMeaning: "态度决定一切。", frequency: 10 },
      { text: "communicate", meaning: "交流；沟通", phonetic: "/kəˈmjuːnɪkeɪt/", example: "We communicate by email.", exampleMeaning: "我们通过邮件交流。", frequency: 11 },
      { text: "cooperation", meaning: "合作", phonetic: "/kəʊˌɒpəˈreɪʃn/", example: "Cooperation is important for success.", exampleMeaning: "合作对成功很重要。", frequency: 12 },
      { text: "independent", meaning: "独立的", phonetic: "/ˌɪndɪˈpendənt/", example: "He is an independent thinker.", exampleMeaning: "他是个独立思考者。", frequency: 13 },
      { text: "responsible", meaning: "负责的", phonetic: "/rɪˈspɒnsəbl/", example: "Be responsible for your actions.", exampleMeaning: "对你的行为负责。", frequency: 14 },
      { text: "confident", meaning: "自信的", phonetic: "/ˈkɒnfɪdənt/", example: "She is confident in herself.", exampleMeaning: "她对自己很自信。", frequency: 15 },
      { text: "valuable", meaning: "有价值的；宝贵的", phonetic: "/ˈvæljuəbl/", example: "Time is valuable.", exampleMeaning: "时间很宝贵。", frequency: 16 },
      { text: "various", meaning: "各种各样的", phonetic: "/ˈveəriəs/", example: "There are various colors to choose from.", exampleMeaning: "有各种各样的颜色可供选择。", frequency: 17 },
      { text: "available", meaning: "可获得的；可用的", phonetic: "/əˈveɪləbl/", example: "The book is available online.", exampleMeaning: "这本书网上可以买到。", frequency: 18 },
      { text: "familiar", meaning: "熟悉的", phonetic: "/fəˈmɪliə(r)/", example: "I am familiar with this song.", exampleMeaning: "我熟悉这首歌。", frequency: 19 },
      { text: "similar", meaning: "相似的", phonetic: "/ˈsɪmələ(r)/", example: "The two books are similar.", exampleMeaning: "这两本书很相似。", frequency: 20 },
      { text: "obvious", meaning: "明显的", phonetic: "/ˈɒbviəs/", example: "It is obvious that he is right.", exampleMeaning: "很明显他是对的。", frequency: 21 },
      { text: "necessary", meaning: "必要的", phonetic: "/ˈnesəsəri/", example: "Sleep is necessary for health.", exampleMeaning: "睡眠对健康是必要的。", frequency: 22 },
      { text: "sufficient", meaning: "充足的", phonetic: "/səˈfɪʃnt/", example: "We have sufficient food for the trip.", exampleMeaning: "我们有充足的食物供旅行使用。", frequency: 23 },
      { text: "efficient", meaning: "高效的", phonetic: "/ɪˈfɪʃnt/", example: "She is an efficient worker.", exampleMeaning: "她是个高效的工作者。", frequency: 24 },
      { text: "effective", meaning: "有效的", phonetic: "/ɪˈfektɪv/", example: "This method is very effective.", exampleMeaning: "这个方法非常有效。", frequency: 25 },
      { text: "create", meaning: "创造", phonetic: "/kriˈeɪt/", example: "Artists create beauty.", exampleMeaning: "艺术家创造美。", frequency: 26 },
      { text: "creativity", meaning: "创造力", phonetic: "/ˌkriːeɪˈtɪvəti/", example: "Creativity is important in design.", exampleMeaning: "创造力在设计中很重要。", frequency: 27 },
      { text: "innovation", meaning: "创新", phonetic: "/ˌɪnəˈveɪʃn/", example: "Innovation drives progress.", exampleMeaning: "创新推动进步。", frequency: 28 },
      { text: "technology", meaning: "技术；科技", phonetic: "/tekˈnɒlədʒi/", example: "Technology changes our lives.", exampleMeaning: "科技改变我们的生活。", frequency: 29 },
      { text: "society", meaning: "社会", phonetic: "/səˈsaɪəti/", example: "We live in a complex society.", exampleMeaning: "我们生活在复杂的社会中。", frequency: 30 },
      { text: "culture", meaning: "文化", phonetic: "/ˈkʌltʃə(r)/", example: "Chinese culture is rich and long.", exampleMeaning: "中国文化丰富而悠久。", frequency: 31 },
      { text: "tradition", meaning: "传统", phonetic: "/trəˈdɪʃn/", example: "It is an old tradition.", exampleMeaning: "这是一个古老的传统。", frequency: 32 },
      { text: "global", meaning: "全球的", phonetic: "/ˈɡləʊbl/", example: "Global warming is a serious problem.", exampleMeaning: "全球变暖是个严重的问题。", frequency: 33 },
      { text: "economic", meaning: "经济的", phonetic: "/ˌiːkəˈnɒmɪk/", example: "The economic growth is fast.", exampleMeaning: "经济增长很快。", frequency: 34 },
      { text: "political", meaning: "政治的", phonetic: "/pəˈlɪtɪkl/", example: "It is a political issue.", exampleMeaning: "这是个政治问题。", frequency: 35 },
      { text: "environment", meaning: "环境", phonetic: "/ɪnˈvaɪrənmənt/", example: "We must protect the environment.", exampleMeaning: "我们必须保护环境。", frequency: 36 },
      { text: "protect", meaning: "保护", phonetic: "/prəˈtekt/", example: "We must protect wild animals.", exampleMeaning: "我们必须保护野生动物。", frequency: 37 },
      { text: "pollution", meaning: "污染", phonetic: "/pəˈluːʃn/", example: "Air pollution is becoming serious.", exampleMeaning: "空气污染正变得严重。", frequency: 38 },
      { text: "resource", meaning: "资源", phonetic: "/rɪˈsɔːs/", example: "Water is a valuable resource.", exampleMeaning: "水是宝贵的资源。", frequency: 39 },
      { text: "energy", meaning: "能源；能量", phonetic: "/ˈenədʒi/", example: "We need clean energy.", exampleMeaning: "我们需要清洁能源。", frequency: 40 },
      { text: "knowledge", meaning: "知识", phonetic: "/ˈnɒlɪdʒ/", example: "Knowledge is power.", exampleMeaning: "知识就是力量。", frequency: 41 },
      { text: "education", meaning: "教育", phonetic: "/ˌedʒuˈkeɪʃn/", example: "Education changes people's lives.", exampleMeaning: "教育改变人们的生活。", frequency: 42 },
      { text: "experience", meaning: "经验；经历", phonetic: "/ɪkˈspɪəriəns/", example: "He has rich experience in teaching.", exampleMeaning: "他有丰富的教学经验。", frequency: 43 },
      { text: "experiment", meaning: "实验", phonetic: "/ɪkˈsperɪmənt/", example: "The experiment succeeded at last.", exampleMeaning: "实验终于成功了。", frequency: 44 },
      { text: "research", meaning: "研究", phonetic: "/rɪˈsɜːtʃ/", example: "They do medical research every year.", exampleMeaning: "他们每年都做医学研究。", frequency: 45 },
      { text: "evidence", meaning: "证据", phonetic: "/ˈevɪdəns/", example: "There is no evidence to support it.", exampleMeaning: "没有证据支持这一点。", frequency: 46 },
      { text: "conclusion", meaning: "结论", phonetic: "/kənˈkluːʒn/", example: "What is your conclusion?", exampleMeaning: "你的结论是什么？", frequency: 47 },
      { text: "method", meaning: "方法", phonetic: "/ˈmeθəd/", example: "We use a new method to solve it.", exampleMeaning: "我们用一种新方法来解决它。", frequency: 48 },
      { text: "process", meaning: "过程；进程", phonetic: "/ˈprəʊses/", example: "Learning is a long process.", exampleMeaning: "学习是一个漫长的过程。", frequency: 49 },
      { text: "progress", meaning: "进步", phonetic: "/ˈprəʊɡres/", example: "He made great progress in English.", exampleMeaning: "他在英语上取得了很大进步。", frequency: 50 },
      { text: "development", meaning: "发展", phonetic: "/dɪˈveləpmənt/", example: "The development of technology is rapid.", exampleMeaning: "技术的发展很快。", frequency: 51 },
      { text: "situation", meaning: "形势；情况", phonetic: "/ˌsɪtʃuˈeɪʃn/", example: "The situation is becoming serious.", exampleMeaning: "形势正变得严峻。", frequency: 52 },
      { text: "condition", meaning: "条件；状况", phonetic: "/kənˈdɪʃn/", example: "The car is in good condition.", exampleMeaning: "这辆车状况良好。", frequency: 53 },
      { text: "factor", meaning: "因素", phonetic: "/ˈfæktə(r)/", example: "Many factors affect the result.", exampleMeaning: "许多因素影响结果。", frequency: 54 },
      { text: "reason", meaning: "原因", phonetic: "/ˈriːzn/", example: "What is the reason for your absence?", exampleMeaning: "你缺席的原因是什么？", frequency: 55 },
      { text: "result", meaning: "结果", phonetic: "/rɪˈzʌlt/", example: "The result of the match is good.", exampleMeaning: "比赛的结果很好。", frequency: 56 },
      { text: "purpose", meaning: "目的", phonetic: "/ˈpɜːpəs/", example: "What is the purpose of your visit?", exampleMeaning: "你来访的目的是什么？", frequency: 57 },
      { text: "meaning", meaning: "意义；意思", phonetic: "/ˈmiːnɪŋ/", example: "What is the meaning of this word?", exampleMeaning: "这个单词是什么意思？", frequency: 58 },
      { text: "advantage", meaning: "优势；好处", phonetic: "/ədˈvɑːntɪdʒ/", example: "This plan has many advantages.", exampleMeaning: "这个计划有很多优势。", frequency: 59 },
      { text: "disadvantage", meaning: "劣势；缺点", phonetic: "/ˌdɪsədˈvɑːntɪdʒ/", example: "It also has some disadvantages.", exampleMeaning: "它也有一些劣势。", frequency: 60 },
      { text: "benefit", meaning: "益处；好处", phonetic: "/ˈbenɪfɪt/", example: "Exercise has many benefits.", exampleMeaning: "锻炼有很多益处。", frequency: 61 },
      { text: "effort", meaning: "努力", phonetic: "/ˈefət/", example: "Put more effort into your study.", exampleMeaning: "在学习上投入更多努力。", frequency: 62 },
      { text: "affect", meaning: "影响（动词）", phonetic: "/əˈfekt/", example: "Weather affects my mood.", exampleMeaning: "天气影响我的心情。", frequency: 63 },
      { text: "effect", meaning: "影响；效果（名词）", phonetic: "/ɪˈfekt/", example: "It has a good effect on health.", exampleMeaning: "它对健康有好的效果。", frequency: 64 },
      { text: "solve", meaning: "解决", phonetic: "/sɒlv/", example: "We must solve the problem together.", exampleMeaning: "我们必须一起解决这个问题。", frequency: 65 }
    ],
    grammar: [
      {
        prompt: "___ from the hill, the city looks beautiful.",
        options: ["Seen", "Seeing", "To see", "See"],
        answer: 0,
        explanation: "城市是“被看”的对象，与动词 see 构成被动关系，用过去分词 Seen 作状语。"
      },
      {
        prompt: "The book ___ by Lu Xun is famous.",
        options: ["written", "writing", "wrote", "write"],
        answer: 0,
        explanation: "book 与 write 是被动关系，用过去分词 written 作后置定语，表示“被写的”。"
      },
      {
        prompt: "I have a lot of work ___.",
        options: ["to do", "do", "doing", "done"],
        answer: 0,
        explanation: "不定式 to do 作后置定语，表示“要做的工作”，动作尚未发生。"
      },
      {
        prompt: "If I ___ you, I would accept the offer.",
        options: ["were", "am", "was", "be"],
        answer: 0,
        explanation: "与现在事实相反的虚拟语气，if 从句中 be 动词统一用 were。"
      },
      {
        prompt: "I wish I ___ fly like a bird.",
        options: ["could", "can", "will", "may"],
        answer: 0,
        explanation: "wish 后接宾语从句表示与现在事实相反的愿望，用过去时，can 变为 could。"
      },
      {
        prompt: "This is the house ___ I lived ten years ago.",
        options: ["where", "which", "that", "when"],
        answer: 0,
        explanation: "先行词 house 表地点，从句中缺少地点状语，用关系副词 where。"
      },
      {
        prompt: "The man ___ is talking to Mary is my teacher.",
        options: ["who", "whom", "which", "whose"],
        answer: 0,
        explanation: "先行词 the man 指人，且在从句中作主语，用关系代词 who。"
      },
      {
        prompt: "Never ___ such a beautiful place before.",
        options: ["have I seen", "I have seen", "did I see", "I saw"],
        answer: 0,
        explanation: "否定词 Never 置于句首时句子部分倒装，且 before 常与现在完成时连用，故为 have I seen。"
      },
      {
        prompt: "Not only ___ good at English, but also he speaks French.",
        options: ["is he", "he is", "does he", "he does"],
        answer: 0,
        explanation: "Not only 置于句首时其所在分句要部分倒装，形容词 good 前用 be 动词，故为 is he。"
      },
      {
        prompt: "It was in the park ___ I met her.",
        options: ["that", "where", "which", "when"],
        answer: 0,
        explanation: "强调句型结构为 It is/was + 被强调部分 + that + 其他，被强调的是地点状语 in the park，仍用 that。"
      }
    ]
  },
  {
    language: "en",
    code: "ket",
    title: "剑桥 KET（A2）",
    description: "剑桥少儿英语 KET 级核心词汇 297 词，覆盖家庭/学校/食物/动物/旅行/天气/身体/衣着/爱好等话题，含 A2 常考语法考点。",
    icon: "🏅",
    sortOrder: 3,
    words: KET_WORDS,
    grammar: KET_GRAMMAR
  }
];

