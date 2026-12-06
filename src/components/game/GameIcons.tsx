// 手绘风游戏 SVG 图标库：统一替代冒险、图鉴、语灵、个人与结算页的 emoji 图标。

export function StarIcon({ filled = true, className = "h-4 w-4" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2.4 14.95 8.38 21.55 9.34 16.77 14 17.9 20.56 12 17.46 6.1 20.56 7.23 14 2.45 9.34 9.05 8.38 Z"
        fill={filled ? "#fbbf24" : "#efe4d2"}
        stroke={filled ? "#b45309" : "#c7b398"}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {filled && <path d="M12 5.4 13.4 8.6 10.6 9.8 Z" fill="#fef3c7" opacity="0.65" />}
    </svg>
  );
}

export function CoinIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
      <circle cx="12" cy="12" r="5.5" fill="none" stroke="#fef3c7" strokeWidth="1.8" />
      <path d="M12 8.5v7M10 10.5h4" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function FlameIcon({ active = true, className = "h-4 w-4" }: { active?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12.5 2.5C12.5 2.5 18 7.2 18 13.2a6 6 0 1 1-12 0c0-3 1.4-5.4 3.2-7.2.2 1.8 1.2 2.8 2.2 3.1-.4-2.2.3-4.6 1.1-6.6z"
        fill={active ? "#fb923c" : "rgba(156,163,175,0.45)"}
        stroke={active ? "#c2410c" : "rgba(107,114,128,0.6)"}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {active && (
        <path
          d="M12 11.5c1.8 1.4 2.4 3.1 1.7 4.7-.5 1.1-1.8 1.8-2.9 1.3-1.1-.5-1.6-2-.6-3.7.4-.7 1.1-1.5 1.8-2.3z"
          fill="#fef08a"
        />
      )}
    </svg>
  );
}

export function ShieldIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" aria-hidden>
      <path d="M12 2.5 20 6v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z" fill="rgba(94,234,212,0.18)" />
      <path d="m8.8 11.8 2.3 2.3 4.3-4.8" strokeLinecap="round" />
    </svg>
  );
}

export function BulbIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
      <path d="M12 3a6.5 6.5 0 0 0-4 11.6c.8.7 1 1.5 1 2.4h6c0-.9.2-1.7 1-2.4A6.5 6.5 0 0 0 12 3z" fill="rgba(253,224,71,0.2)" />
      <path d="M9.5 19.5h5M10.5 22h3" />
    </svg>
  );
}

export function HourglassIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
      <path d="M6 3h12M6 21h12M7.5 3c0 5.5 4.5 5.5 4.5 9s-4.5 3.5-4.5 9M16.5 3c0 5.5-4.5 5.5-4.5 9s4.5 3.5 4.5 9" />
    </svg>
  );
}

export function CrownIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M3.5 17.5 2.5 7l5.2 4.3L12 4.5l4.3 6.8L21.5 7l-1 10.5z"
        fill="#fbbf24"
        stroke="#92400e"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="4" y="18.5" width="16" height="2.4" rx="1.2" fill="#f59e0b" stroke="#92400e" strokeWidth="1.4" />
    </svg>
  );
}

export function LockIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="3" fill="rgba(15,23,42,0.5)" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
      <circle cx="12" cy="16" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SwordIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M19.5 4.5 10 14M19.5 4.5l-4.2.7-6.8 6.8M19.5 4.5l-.7 4.2-6.8 6.8" />
      <path d="m7.5 11.5 5 5M5 19l3-3M4.2 19.8l1.6-1.6" />
    </svg>
  );
}

export function TrophyIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M7 4h10v5a5 5 0 0 1-10 0z"
        fill="#fbbf24"
        stroke="#b45309"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M7 5.5H4.5a2 2 0 0 0 0 4H7M17 5.5h2.5a2 2 0 0 1 0 4H17" fill="none" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 14v4M8.5 20h7" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ScrollIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 4h11a2 2 0 0 1 2 2v11.5a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 17.5V6A2 2 0 0 1 6 4z" fill="rgba(253,230,138,0.12)" />
      <path d="M8.5 9h7M8.5 13h7M8.5 16.5h4.5" />
    </svg>
  );
}

export function CheckIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="rgba(52,211,153,0.18)" strokeWidth="1.8" />
      <path d="m8 12.2 2.7 2.8 5.5-6" />
    </svg>
  );
}

export function CrossIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="rgba(248,113,113,0.18)" strokeWidth="1.8" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </svg>
  );
}

export function BackIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 6 9 12l6 6" />
    </svg>
  );
}

export function ExitIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="m15 8 4 4-4 4M9 12h10" />
    </svg>
  );
}

export function CompassIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="rgba(251,191,36,0.14)" />
      <path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
    </svg>
  );
}

export function SparkleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2.5 14.2 9.2 21 11.5 14.2 13.8 12 20.5 9.8 13.8 3 11.5 9.8 9.2 Z"
        fill="#fde047"
        stroke="#d97706"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WorldCrest({ code, className = "h-11 w-11" }: { code: string; className?: string }) {
  if (code === "ket") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <defs>
          <linearGradient id="crest-ket" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
        </defs>
        <path d="M24 4 41 10v13c0 10.5-7 17.5-17 21C14 40.5 7 33.5 7 23V10z" fill="url(#crest-ket)" stroke="#fde047" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="m14 28-1.5-9 6 4.2L24 14l5.5 9.2 6-4.2-1.5 9z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="24" cy="32" r="2.2" fill="#fef3c7" />
      </svg>
    );
  }
  if (code === "primary") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#065f46" stroke="#6ee7b7" strokeWidth="2.5" />
        <path d="M24 35V21" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 24c-7 0-10-4.5-10-10 6 0 10 3.5 10 10z" fill="#34d399" stroke="#064e3b" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M24 21c7 0 10-4.5 10-10-6 0-10 3.5-10 10z" fill="#a7f3d0" stroke="#064e3b" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  if (code === "middle") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#1e3a8a" stroke="#7dd3fc" strokeWidth="2.5" />
        <path d="M16 35V21l8-8 8 8v14z" fill="#60a5fa" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
        <path d="M24 10v4M22 12h4" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        <rect x="21" y="25" width="6" height="10" rx="3" fill="#fef08a" stroke="#1e293b" strokeWidth="1.6" />
      </svg>
    );
  }
  if (code === "high") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#581c87" stroke="#f0abfc" strokeWidth="2.5" />
        <path d="M24 9 33 24 24 39 15 24z" fill="#c084fc" stroke="#fef3c7" strokeWidth="2" strokeLinejoin="round" />
        <path d="M24 15 28.5 24 24 33 19.5 24z" fill="#fde047" />
      </svg>
    );
  }
  if (code === "toddler") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#9a3412" stroke="#fdba74" strokeWidth="2.5" />
        <path d="M24 11 27.6 19.5 36.8 20.6 29.8 26.8 31.6 35.8 24 31.2 16.4 35.8 18.2 26.8 11.2 20.6 20.4 19.5z" fill="#fde047" stroke="#fef3c7" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="24" cy="24" r="3" fill="#fb923c" />
      </svg>
    );
  }
  if (code === "oxford") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#064e3b" stroke="#86efac" strokeWidth="2.5" />
        <path d="M13 18c4.5-2 8.5-1.5 11 1.5 2.5-3 6.5-3.5 11-1.5v14c-4.5-1.8-8.5-1.2-11 1.5-2.5-2.7-6.5-3.3-11-1.5z" fill="#d1fae5" stroke="#047857" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M24 19.5v14" stroke="#047857" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="24" cy="13" r="2.6" fill="#fde047" />
      </svg>
    );
  }
  if (code === "transition") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#0369a1" stroke="#bae6fd" strokeWidth="2.5" />
        <path d="M11 31h26M14 31c1.5-7 5-11 10-11s8.5 4 10 11" fill="none" stroke="#fef08a" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M18 31v-5M24 31v-11M30 31v-5" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
        <circle cx="24" cy="14" r="2.3" fill="#fde047" />
      </svg>
    );
  }
  if (code === "nce") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#1e293b" stroke="#93c5fd" strokeWidth="2.5" />
        <rect x="14" y="13" width="20" height="22" rx="3" fill="#fef3c7" stroke="#1e3a8a" strokeWidth="2" />
        <path d="M19 19h10M19 24h10M19 29h6" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="33" cy="15" r="3" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />
      </svg>
    );
  }
  if (code === "pet") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <defs>
          <linearGradient id="crest-pet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4338ca" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>
        <path d="M24 4 41 10v13c0 10.5-7 17.5-17 21C14 40.5 7 33.5 7 23V10z" fill="url(#crest-pet)" stroke="#7dd3fc" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="m17 22 3-7 4 4 4-4 3 7z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M18 28h12" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (code === "fce") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <defs>
          <linearGradient id="crest-fce" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7e22ce" />
            <stop offset="100%" stopColor="#3b0764" />
          </linearGradient>
        </defs>
        <path d="M24 4 41 10v13c0 10.5-7 17.5-17 21C14 40.5 7 33.5 7 23V10z" fill="url(#crest-fce)" stroke="#fbbf24" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M24 12 31 22 24 34 17 22z" fill="#f0abfc" stroke="#fef3c7" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M24 16 27.5 22 24 29 20.5 22z" fill="#fde047" />
      </svg>
    );
  }
  if (code === "ielts") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <defs>
          <linearGradient id="crest-ielts" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="19" fill="url(#crest-ielts)" stroke="#5eead4" strokeWidth="2.5" />
        <circle cx="24" cy="24" r="10" fill="none" stroke="#ccfbf1" strokeWidth="1.8" />
        <ellipse cx="24" cy="24" rx="4.5" ry="10" fill="none" stroke="#99f6e4" strokeWidth="1.6" />
        <path d="M14 24h20" stroke="#99f6e4" strokeWidth="1.6" />
        <circle cx="34" cy="14" r="2.6" fill="#fde047" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="24" r="19" fill="#312e81" stroke="#fbbf24" strokeWidth="2.5" />
      <path d="m32 16-5 11-11 5 5-11z" fill="#fbbf24" stroke="#78350f" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="2.2" fill="#fffbeb" />
    </svg>
  );
}

export function MinigameIcon({ engine, className = "h-4 w-4" }: { engine: string; className?: string }) {
  if (engine === "sequence") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="5" width="7" height="6" rx="1.5" fill="rgba(125,211,252,0.22)" />
        <rect x="14" y="5" width="7" height="6" rx="1.5" fill="rgba(125,211,252,0.22)" />
        <rect x="7" y="13" width="10" height="6" rx="1.5" fill="rgba(253,224,71,0.22)" />
      </svg>
    );
  }
  if (engine === "catch" || engine === "timing") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      </svg>
    );
  }
  if (engine === "match") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <rect x="4" y="5" width="9" height="12" rx="2" fill="rgba(196,181,253,0.2)" />
        <rect x="11" y="7" width="9" height="12" rx="2" fill="rgba(251,191,36,0.2)" />
      </svg>
    );
  }
  if (engine === "steer" || engine === "lane") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 18c3-7 13-7 16-12" />
        <path d="m15 5 5 1-1 5" />
      </svg>
    );
  }
  if (engine === "defense") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <path d="M5 20V9h3v3h3V9h2v3h3V9h3v11z" fill="rgba(251,146,60,0.2)" />
      </svg>
    );
  }
  // assemble / 默认：法杖咒语星
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 19 15 9" />
      <path d="m17 3 1.2 2.8L21 7l-2.8 1.2L17 11l-1.2-2.8L13 7l2.8-1.2z" fill="#fde047" stroke="#fbbf24" />
    </svg>
  );
}

export function TrialPortalIcon({ kind, className = "h-12 w-12" }: { kind: "listen" | "grammar" | "speaking"; className?: string }) {
  if (kind === "listen") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="21" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="2" />
        <path d="M13 26v-3a11 11 0 0 1 22 0v3" fill="none" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
        <rect x="11" y="24" width="6" height="10" rx="3" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.8" />
        <rect x="31" y="24" width="6" height="10" rx="3" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.8" />
        <path d="M21 27c1.5-2 4.5-2 6 0M19 31c3-3.2 7-3.2 10 0" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "grammar") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle cx="24" cy="24" r="21" fill="rgba(192,132,252,0.18)" stroke="#c084fc" strokeWidth="2" />
        <rect x="14" y="13" width="17" height="22" rx="3" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
        <path d="M18 19h9M18 24h9M18 29h5" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M34 14 23 28l-1.5 4.5 4.5-1.5L37 17z" fill="#fbbf24" stroke="#78350f" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="24" r="21" fill="rgba(52,211,153,0.16)" stroke="#34d399" strokeWidth="2" />
      <rect x="19" y="11" width="10" height="16" rx="5" fill="#6ee7b7" stroke="#064e3b" strokeWidth="2" />
      <path d="M15 23a9 9 0 0 0 18 0M24 32v5M19 37h10" fill="none" stroke="#e0f2fe" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="35" cy="15" r="2.2" fill="#fde047" />
    </svg>
  );
}

export function NavIcon({
  tab,
  active,
  className = "h-5 w-5",
}: {
  tab: "play" | "codex" | "pet" | "profile";
  active: boolean;
  className?: string;
}) {
  const fill = active ? "rgba(251,191,36,0.22)" : "none";
  if (tab === "play") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" fill={fill} />
      </svg>
    );
  }
  if (tab === "codex") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v17H5.5A2.5 2.5 0 0 0 3 22z" fill={fill} />
        <path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H12v17h6.5A2.5 2.5 0 0 1 21 22z" fill={fill} />
        <path d="M6.5 8h2.5M6.5 11.5h2.5M15 8h2.5M15 11.5h2.5" />
      </svg>
    );
  }
  if (tab === "pet") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 19c3.8 0 6-1.8 6-4.5 0-2.4-2.3-5-6-5s-6 2.6-6 5C6 17.2 8.2 19 12 19z" fill={fill} />
        <circle cx="6.5" cy="9.5" r="1.7" fill="currentColor" stroke="none" />
        <circle cx="10" cy="6.5" r="1.7" fill="currentColor" stroke="none" />
        <circle cx="14" cy="6.5" r="1.7" fill="currentColor" stroke="none" />
        <circle cx="17.5" cy="9.5" r="1.7" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8.5" r="3.5" fill={fill} />
      <path d="M5.5 19.5c1.5-3.2 4-4.5 6.5-4.5s5 1.3 6.5 4.5" />
    </svg>
  );
}
