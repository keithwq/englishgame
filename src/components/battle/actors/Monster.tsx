// 怪物形象：混淆兽与急语蜂使用手绘绘本透明立绘，其余怪物使用同风格水粉渐变描边 SVG。
// 动画状态由外层 stage 的 class 控制。
import type { EnemyDef } from "@/game/types";
import { withBasePath } from "@/lib/basePath";

export default function Monster({ kind }: { kind: string }) {
  switch (kind) {
    case "confusling":
      return (
        <img
          src={withBasePath("/game-art/monster-confusling.png")}
          alt="混淆兽"
          width={512}
          height={512}
          decoding="async"
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
        />
      );
    case "hastewasp":
      return (
        <img
          src={withBasePath("/game-art/monster-hastewasp.png")}
          alt="急语蜂"
          width={512}
          height={512}
          decoding="async"
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
        />
      );
    case "ironhide":
      return <Ironhide />;
    case "mistling":
      return <Mistling />;
    case "shadowlord":
      return <Shadowlord />;
    default:
      return (
        <img
          src={withBasePath("/game-art/monster-confusling.png")}
          alt="混淆兽"
          width={512}
          height={512}
          decoding="async"
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
        />
      );
  }
}

export function enemyLabel(enemy: EnemyDef): string {
  return enemy.name;
}

function Ironhide() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
      role="img"
      aria-label="铁甲卫"
    >
      <defs>
        <linearGradient id="iron-armor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="52%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="iron-limb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <radialGradient id="iron-eye-glow" cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#dc2626" />
        </radialGradient>
      </defs>

      {/* 天线与光球 */}
      <line x1="120" y1="64" x2="120" y2="34" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
      <circle cx="120" cy="28" r="10" fill="#fbbf24" stroke="#78350f" strokeWidth="4.5" />
      <circle cx="117" cy="25" r="3" fill="#fef9c3" />

      {/* 手臂 */}
      <rect x="30" y="114" width="32" height="78" rx="15" fill="url(#iron-limb)" stroke="#1e293b" strokeWidth="6" />
      <rect x="178" y="114" width="32" height="78" rx="15" fill="url(#iron-limb)" stroke="#1e293b" strokeWidth="6" />

      {/* 身体与肩甲 */}
      <rect x="58" y="60" width="124" height="132" rx="26" fill="url(#iron-armor)" stroke="#1e293b" strokeWidth="6.5" />
      <path d="M68 80 Q120 66 172 80" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <path d="M68 138 H172" stroke="#334155" strokeWidth="3.5" strokeDasharray="6 4" opacity="0.55" />

      {/* 铜铆钉 */}
      <circle cx="80" cy="82" r="4.5" fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />
      <circle cx="160" cy="82" r="4.5" fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />
      <circle cx="80" cy="174" r="4.5" fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />
      <circle cx="160" cy="174" r="4.5" fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />

      {/* 独眼铜框 */}
      <g className="monster-eyes" style={{ transformOrigin: "120px 108px" }}>
        <circle cx="120" cy="108" r="30" fill="#d97706" stroke="#1e293b" strokeWidth="5.5" />
        <circle cx="120" cy="108" r="23" fill="#fef3c7" stroke="#78350f" strokeWidth="3" />
        <circle cx="117" cy="109" r="14" fill="url(#iron-eye-glow)" className="monster-glow-eye" />
        <circle cx="117" cy="109" r="5.5" fill="#450a0a" />
        <circle cx="113" cy="104" r="3.5" fill="#fff" />
      </g>

      {/* 嘴部格栅 */}
      <rect x="88" y="150" width="64" height="20" rx="8" fill="#334155" stroke="#1e293b" strokeWidth="4.5" />
      <line x1="104" y1="152" x2="104" y2="168" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="120" y1="152" x2="120" y2="168" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="136" y1="152" x2="136" y2="168" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />

      {/* 脚 */}
      <rect x="82" y="188" width="32" height="18" rx="8" fill="#475569" stroke="#1e293b" strokeWidth="5.5" />
      <rect x="126" y="188" width="32" height="18" rx="8" fill="#475569" stroke="#1e293b" strokeWidth="5.5" />
    </svg>
  );
}

function Mistling() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
      role="img"
      aria-label="迷雾小妖"
    >
      <defs>
        <radialGradient id="mist-body" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="55%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </radialGradient>
      </defs>

      {/* 飘浮光环 */}
      <ellipse cx="120" cy="48" rx="34" ry="10" fill="none" stroke="#1e3a5f" strokeWidth="9" />
      <ellipse cx="120" cy="48" rx="34" ry="10" fill="none" stroke="#bae6fd" strokeWidth="4.5" />

      {/* 幽灵身体（粗墨线 + 柔光渐变） */}
      <path
        d="M120 62
           C 76 62 56 98 56 134
           L56 192
           Q70 179 84 190
           Q96 202 108 190
           Q120 179 132 190
           Q144 202 156 190
           Q170 179 184 192
           L184 134
           C 184 98 164 62 120 62 Z"
        fill="url(#mist-body)"
        stroke="#1e3a5f"
        strokeWidth="6.5"
        strokeLinejoin="round"
      />
      <ellipse cx="110" cy="96" rx="28" ry="16" fill="#ffffff" opacity="0.5" />
      <ellipse cx="120" cy="172" rx="48" ry="20" fill="#7dd3fc" opacity="0.45" />

      {/* 睡眼与腮红 */}
      <g className="monster-eyes">
        <path d="M84 126 Q96 136 108 126 M128 126 Q140 136 152 126" fill="none" stroke="#1e3a5f" strokeWidth="5.5" strokeLinecap="round" />
      </g>
      <ellipse cx="82" cy="142" rx="9" ry="5" fill="#fb7185" opacity="0.4" />
      <ellipse cx="154" cy="142" rx="9" ry="5" fill="#fb7185" opacity="0.4" />

      {/* 小嘴 */}
      <ellipse cx="118" cy="148" rx="6.5" ry="8.5" fill="#1e3a5f" />
      <ellipse cx="118" cy="151" rx="3.5" ry="3" fill="#fda4af" />

      {/* 飘带 */}
      <path d="M58 202 Q42 216 52 228 M182 202 Q198 216 188 228" fill="none" stroke="#1e3a5f" strokeWidth="7" strokeLinecap="round" />
      <path d="M58 202 Q42 216 52 228 M182 202 Q198 216 188 228" fill="none" stroke="#bae6fd" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function Shadowlord() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-full w-full overflow-visible drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)]"
      role="img"
      aria-label="遗忘魔王"
    >
      <defs>
        <linearGradient id="boss-cloak" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="45%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id="boss-crown-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <radialGradient id="boss-gem-glow" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="55%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#581c87" />
        </radialGradient>
      </defs>

      {/* 王冠 */}
      <g className="boss-crown" style={{ transformOrigin: "120px 56px" }}>
        <path
          d="M90 62 L98 24 L111 47 L120 18 L129 47 L142 24 L150 62 Z"
          fill="url(#boss-crown-gold)"
          stroke="#78350f"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <circle cx="120" cy="52" r="5" fill="#ef4444" stroke="#78350f" strokeWidth="2.5" />
      </g>

      {/* 暗影斗篷 */}
      <path
        d="M120 46
           C 172 46 200 86 195 130
           C 214 152 206 182 186 190
           L198 214 170 200 158 222 134 205 120 226 106 205 82 222 70 200 42 214 54 190
           C 34 182 26 152 45 130
           C 40 86 68 46 120 46 Z"
        fill="url(#boss-cloak)"
        stroke="#0f0b2e"
        strokeWidth="6.5"
        strokeLinejoin="round"
      />
      {/* 兜帽阴影 */}
      <path
        d="M68 106 C68 68 172 68 172 106 C172 128 150 138 120 138 C90 138 68 128 68 106 Z"
        fill="#0f0b2e"
        opacity="0.72"
      />

      {/* 胸口宝石 */}
      <path
        d="M120 128 L136 152 L120 176 L104 152 Z"
        fill="url(#boss-gem-glow)"
        stroke="#e9d5ff"
        strokeWidth="3.5"
        className="boss-gem"
      />

      {/* 发光眼睛 */}
      <g className="monster-eyes boss-eyes">
        <path d="M84 106 Q100 92 116 106 Q100 116 84 106 Z" fill="#fde047" stroke="#92400e" strokeWidth="3.5" />
        <path d="M124 106 Q140 92 156 106 Q140 116 124 106 Z" fill="#fde047" stroke="#92400e" strokeWidth="3.5" />
      </g>

      {/* 咧嘴 */}
      <path d="M92 146 Q104 156 116 148 Q128 158 140 148 Q150 154 152 146" fill="none" stroke="#c7d2fe" strokeWidth="4" strokeLinecap="round" />

      {/* 底部暗影雾气 */}
      <ellipse cx="120" cy="224" rx="76" ry="12" fill="#4c1d95" opacity="0.5" />
    </svg>
  );
}
