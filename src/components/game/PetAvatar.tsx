import {
  getPetHeadAnchorOffsetY,
  petSpeciesDef,
  resolvePetArtImage,
  type EquippedCosmetics,
} from "@/game/content/cosmetics";
import { withBasePath } from "@/lib/basePath";
import SafeArtImage from "@/components/game/SafeArtImage";

export default function PetAvatar({
  species = "fox",
  cosmetics,
  className = "h-full w-full",
}: {
  species?: string;
  cosmetics?: EquippedCosmetics | null;
  className?: string;
}) {
  const head = cosmetics?.head ?? null;
  const neck = cosmetics?.neck ?? null;
  const hand = cosmetics?.hand ?? null;
  const aura = cosmetics?.aura ?? null;
  const speciesInfo = petSpeciesDef(species);
  const src = withBasePath(resolvePetArtImage(species));
  const headOffsetY = getPetHeadAnchorOffsetY(species);

  return (
    <div className={`relative select-none ${className}`}>
      {/* 底层光环槽位 */}
      {aura && <AuraLayer kind={aura} />}

      {/* 语灵高精立绘 */}
      <div className="relative z-10 h-full w-full">
        <SafeArtImage
          src={src}
          alt={speciesInfo.name}
          width={512}
          height={512}
          decoding="async"
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_6px_10px_rgba(30,41,59,0.22)]"
          fallbackEmoji={speciesInfo.emoji}
          fallbackClassName="grid h-full w-full place-items-center text-5xl"
        />
      </div>

      {/* 4 槽位通用挂点：颈饰 → 头饰 → 手持 */}
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        aria-hidden
      >
        {neck && <NeckLayer kind={neck} />}
        {head && <HeadLayer kind={head} offsetY={headOffsetY} />}
        {hand && <HandLayer kind={hand} />}
      </svg>
    </div>
  );
}

function AuraLayer({ kind }: { kind: string }) {
  if (kind === "aura_campfire") {
    return (
      <div
        className="pointer-events-none absolute inset-[6%] z-0 rounded-full bg-radial from-amber-300/45 via-orange-300/20 to-transparent blur-md"
        aria-hidden
      />
    );
  }
  if (kind === "aura_sakura") {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible" aria-hidden>
        <circle cx="50" cy="54" r="42" fill="rgba(244,114,182,0.16)" />
        {[
          [16, 26, -20],
          [82, 22, 25],
          [14, 68, 15],
          [86, 62, -30],
          [50, 8, 10],
        ].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <ellipse cx="0" cy="0" rx="4.5" ry="2.6" fill="#fbcfe8" opacity="0.95" />
            <ellipse cx="2.5" cy="1.5" rx="3.2" ry="2" fill="#f472b6" opacity="0.85" />
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "aura_star_ring") {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible" aria-hidden>
        <circle cx="50" cy="54" r="44" fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="5 4" opacity="0.78" />
        <circle cx="50" cy="54" r="37" fill="rgba(251,191,36,0.15)" stroke="#38bdf8" strokeWidth="1.4" opacity="0.7" />
        <text x="10" y="24" fontSize="9" fill="#f59e0b">✦</text>
        <text x="83" y="26" fontSize="8" fill="#0ea5e9">✧</text>
        <text x="84" y="80" fontSize="9" fill="#f59e0b">✦</text>
      </svg>
    );
  }
  return null;
}

function HeadLayer({ kind, offsetY = 0 }: { kind: string; offsetY?: number }) {
  const content = (() => {
    if (kind === "head_straw_hat") {
      return (
        <g transform="translate(50 20)">
          <ellipse cx="0" cy="4" rx="22" ry="5.5" fill="#fcd34d" stroke="#b45309" strokeWidth="1.6" />
          <path d="M-12 3 C-11 -9, 11 -9, 12 3 Z" fill="#fde68a" stroke="#b45309" strokeWidth="1.6" />
          <path d="M-11 0.5 Q0 2.5 11 0.5" fill="none" stroke="#ef4444" strokeWidth="2.4" />
        </g>
      );
    }
    if (kind === "head_beret") {
      return (
        <g transform="translate(50 20) rotate(-8)">
          <ellipse cx="0" cy="1" rx="16" ry="7.5" fill="#312e81" stroke="#a5b4fc" strokeWidth="1.5" />
          <path d="M0 -7 L1 -10" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          <circle cx="7" cy="1" r="2" fill="#fbbf24" />
        </g>
      );
    }
    if (kind === "head_wizard") {
      return (
        <g transform="translate(50 20)">
          <ellipse cx="0" cy="4" rx="21" ry="5" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.5" />
          <path d="M-13 3 L-2 -18 L13 3 Z" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M-10 1 Q0 3 10 1" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          <text x="-3" y="-4" fontSize="7" fill="#fde047">★</text>
        </g>
      );
    }
    if (kind === "head_bunny") {
      return (
        <g transform="translate(50 20)">
          <path d="M-13 4 Q0 -2 13 4" fill="none" stroke="#f472b6" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="-8" cy="-8" rx="4.2" ry="12" transform="rotate(-10 -8 -8)" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.5" />
          <ellipse cx="8" cy="-8" rx="4.2" ry="12" transform="rotate(10 8 -8)" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.5" />
          <ellipse cx="-8" cy="-8" rx="2" ry="7" transform="rotate(-10 -8 -8)" fill="#fda4af" />
          <ellipse cx="8" cy="-8" rx="2" ry="7" transform="rotate(10 8 -8)" fill="#fda4af" />
        </g>
      );
    }
    if (kind === "head_crown") {
      return (
        <g transform="translate(50 19)">
          <path
            d="M-13 4 L-15 -8 L-6 -2 L0 -12 L6 -2 L15 -8 L13 4 Z"
            fill="#fbbf24"
            stroke="#92400e"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-2" r="2.2" fill="#38bdf8" />
          <circle cx="-8" cy="0" r="1.6" fill="#f43f5e" />
          <circle cx="8" cy="0" r="1.6" fill="#34d399" />
        </g>
      );
    }
    return null;
  })();

  if (!content) return null;
  return offsetY ? <g transform={`translate(0 ${offsetY})`}>{content}</g> : content;
}

function NeckLayer({ kind }: { kind: string }) {
  if (kind === "neck_red_scarf") {
    return (
      <g transform="translate(50 60)">
        <path d="M-15 -2 Q0 5 15 -2 L12 4 Q0 10 -12 4 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.3" />
        <path d="M2 4 L9 14 L2 12 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === "neck_rainbow_scarf") {
    return (
      <g transform="translate(50 60)">
        <path d="M-16 -2 Q0 5 16 -2 L13 4 Q0 10 -13 4 Z" fill="#38bdf8" stroke="#ec4899" strokeWidth="1.6" />
        <path d="M3 4 L11 15 L3 14 Z" fill="#fbbf24" stroke="#f97316" strokeWidth="1.3" />
      </g>
    );
  }
  if (kind === "neck_star_cape") {
    return (
      <g transform="translate(50 60)">
        <path d="M-18 -2 Q0 5 18 -2 L24 22 Q0 28 -24 22 Z" fill="#312e81" opacity="0.88" stroke="#a5b4fc" strokeWidth="1.4" />
        <circle cx="0" cy="4" r="2.6" fill="#fde047" />
        <text x="-14" y="17" fontSize="6" fill="#fde047">✦</text>
        <text x="10" y="18" fontSize="6" fill="#7dd3fc">✦</text>
      </g>
    );
  }
  if (kind === "neck_elf_cloak") {
    return (
      <g transform="translate(50 60)">
        <path d="M-18 -2 Q0 6 18 -2 L21 15 Q0 21 -21 15 Z" fill="#10b981" opacity="0.86" stroke="#a7f3d0" strokeWidth="1.4" />
        <ellipse cx="0" cy="4" rx="3.2" ry="2" fill="#fde047" />
      </g>
    );
  }
  return null;
}

function HandLayer({ kind }: { kind: string }) {
  if (kind === "hand_wood_wand") {
    return (
      <g transform="translate(80 62) rotate(18)">
        <rect x="-2" y="-12" width="4" height="24" rx="2" fill="#b45309" stroke="#78350f" strokeWidth="1.2" />
        <circle cx="0" cy="-14" r="4" fill="#fde047" opacity="0.9" />
      </g>
    );
  }
  if (kind === "hand_magnifier") {
    return (
      <g transform="translate(80 62) rotate(14)">
        <rect x="-1.8" y="-2" width="3.6" height="16" rx="1.8" fill="#78350f" />
        <circle cx="0" cy="-9" r="7" fill="rgba(186,230,253,0.55)" stroke="#f59e0b" strokeWidth="2.4" />
      </g>
    );
  }
  if (kind === "hand_quill") {
    return (
      <g transform="translate(80 60) rotate(22)">
        <path d="M0 -18 C6 -12, 6 -2, 0 8 C-5 -2, -5 -12, 0 -18 Z" fill="#fde047" stroke="#b45309" strokeWidth="1.3" />
        <path d="M0 8 L0 15" stroke="#fffbeb" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === "hand_thunder_staff") {
    return (
      <g transform="translate(81 60) rotate(16)">
        <rect x="-2" y="-14" width="4" height="30" rx="2" fill="#4f46e5" stroke="#c7d2fe" strokeWidth="1.2" />
        <path d="M-2 -24 L5 -16 L0 -16 L4 -8 L-5 -16 L0 -16 Z" fill="#fde047" stroke="#f59e0b" strokeWidth="1.1" strokeLinejoin="round" />
      </g>
    );
  }
  return null;
}
