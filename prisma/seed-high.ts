import type { SeedGrammar } from "./seed-data";

export const HIGH_GRAMMAR: SeedGrammar[] = [
  { prompt: "___ he came, we had already left.", options: ["After", "Before", "When", "Since"], answer: 1, explanation: "before 引导过去时从句，主句用过去完成时 had left。" },
  { prompt: "It is essential that he ___ present.", options: ["is", "was", "be", "being"], answer: 2, explanation: "essential 后的 that 从句用虚拟语气，动词用原形。" },
  { prompt: "Had I known earlier, I ___ have helped you.", options: ["will", "would", "shall", "should"], answer: 1, explanation: "虚拟语气：与过去事实相反，主句用 would have + 过去分词。" },
  { prompt: "The book ___ I bought yesterday is interesting.", options: ["who", "whom", "which", "what"], answer: 2, explanation: "定语从句修饰物，关系代词用 which 或 that。" },
  { prompt: "___ by many people, the movie was a hit.", options: ["Seen", "Seeing", "Having seen", "To see"], answer: 0, explanation: "过去分词作状语，表示被动：被很多人看。" },
  { prompt: "It was not until he came back ___ I left.", options: ["that", "when", "which", "than"], answer: 0, explanation: "强调句型 It was not until...that...。" },
  { prompt: "Only then ___ he realize his mistake.", options: ["did", "does", "has", "is"], answer: 0, explanation: "only + 状语置于句首，主句部分倒装。" },
  { prompt: "He suggested that we ___ a meeting.", options: ["hold", "held", "should hold", "to hold"], answer: 0, explanation: "suggest 后的 that 从句用虚拟语气，动词用原形。" },
  { prompt: "Hardly ___ I arrived when it started to rain.", options: ["did", "had", "was", "have"], answer: 1, explanation: "hardly...when... 结构中，hardly 置于句首，主句倒装。" },
  { prompt: "This is the most beautiful park ___ I have ever seen.", options: ["which", "that", "what", "where"], answer: 1, explanation: "先行词被最高级修饰时，定语从句只能用 that 引导。" },
  { prompt: "The teacher, as well as his students, ___ going to the party.", options: ["is", "are", "were", "have been"], answer: 0, explanation: "as well as 不影响主语单复数，主语 teacher 是单数。" },
  { prompt: "No sooner ___ he left than the meeting started.", options: ["had", "did", "was", "has"], answer: 0, explanation: "no sooner...than... 结构，no sooner 置于句首，主句用过去完成时。" },
  { prompt: "If I ___ you, I would take the job.", options: ["am", "was", "were", "be"], answer: 2, explanation: "虚拟语气中，if I 后统一用 were。" },
  { prompt: "He is one of the students who ___ passed the exam.", options: ["has", "have", "is", "are"], answer: 1, explanation: "one of + 复数名词 + who 引导的定语从句，who 指代复数名词，谓语用复数。" },
  { prompt: "It is no use ___ over spilt milk.", options: ["cry", "crying", "to cry", "cried"], answer: 1, explanation: "It is no use doing sth. 固定句式：做某事没用。" },
];
