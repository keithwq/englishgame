export type PricingPlanAnchor = {
  key: "monthly" | "quarterly" | "yearly";
  name: string;
  priceYuan: number;
  unitLabel: string;
  perMonthHint: string;
  tag?: string;
  highlights: string[];
};

export const PRICING_PLAN_ANCHORS: PricingPlanAnchor[] = [
  {
    key: "monthly",
    name: "星语月卡",
    priceYuan: 29,
    unitLabel: "/ 月",
    perMonthHint: "按月灵活体验",
    highlights: ["解锁 11 门全学段词库", "3 只 VIP 稀有语灵出战", "全课程零金币自由切换"],
  },
  {
    key: "quarterly",
    name: "星语季卡",
    priceYuan: 69,
    unitLabel: "/ 季",
    perMonthHint: "折合 ¥23 / 月",
    tag: "家长推荐",
    highlights: ["包含月卡全部权益", "覆盖整学期同步巩固", "FSRS 薄弱词智能追踪"],
  },
  {
    key: "yearly",
    name: "星语年卡",
    priceYuan: 199,
    unitLabel: "/ 年",
    perMonthHint: "折合 ¥16.6 / 月",
    tag: "长线划算",
    highlights: ["全年畅学全阶段进阶", "家长护眼守护与学习简报", "后续新世界与词库优先解锁"],
  },
];

export const FREE_VS_VIP_ROWS: {
  feature: string;
  freeDesc: string;
  vipDesc: string;
}[] = [
  {
    feature: "全学段考纲词库",
    freeDesc: "免费任选 1 门起步，通关攒金币逐门解锁",
    vipDesc: "立即畅学全部 11 门（幼小 / KET / 初高 / 雅思）",
  },
  {
    feature: "专属语灵伙伴",
    freeDesc: "3 只初始语灵 + 关卡收编语灵",
    vipDesc: "额外解锁 3 只 VIP 稀有语灵（智慧猫头鹰等）",
  },
  {
    feature: "FSRS 记忆与第二章专题",
    freeDesc: "当前已解锁课程完整开放",
    vipDesc: "跨课程自由切换，全词库专题同步巩固",
  },
  {
    feature: "家长周报与护眼守护",
    freeDesc: "基础周报与护眼提醒",
    vipDesc: "全功能纯净无广告，支持首批创始官专属反馈通道",
  },
];

export function getSupportContact(): string {
  return (
    process.env.NEXT_PUBLIC_SUPPORT_CONTACT?.trim() ||
    "微信客服 / 家长体验反馈群：请向发放邀请码的老师或运营人员获取专属对接通道"
  );
}
