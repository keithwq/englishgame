"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BLIND_BOX_POOLS,
  COSMETICS,
  COSMETIC_SLOTS,
  PET_CATALOG,
  type BlindBoxPoolKey,
  type CosmeticDef,
  type CosmeticRarity,
  type CosmeticSlot,
  type EquippedCosmetics,
  type PetSpeciesKey,
  petSpeciesDef,
} from "@/game/content/cosmetics";
import PetAvatar from "@/components/game/PetAvatar";
import FeedButton from "@/components/FeedButton";
import { CheckIcon, CoinIcon, CrownIcon, LockIcon, SparkleIcon } from "@/components/game/GameIcons";

type TabKey = "wardrobe" | "blindbox" | "species";

const RARITY_STYLE: Record<CosmeticRarity, { label: string; cls: string }> = {
  common: { label: "普通", cls: "text-[#8B766A]" },
  rare: { label: "稀有", cls: "text-[#1E5B94]" },
  epic: { label: "隐藏", cls: "text-[#B85D0E]" },
};

export default function PetWardrobeClient({
  initialSpecies,
  petName,
  petLevel,
  petExp,
  expNeed,
  petMood,
  initialUnlockedSpecies,
  initialEquipped,
  initialOwnedCosmetics,
  initialCoins,
  initialPity,
  isVip,
  skills,
}: {
  initialSpecies: string;
  petName: string;
  petLevel: number;
  petExp: number;
  expNeed: number;
  petMood: number;
  initialUnlockedSpecies: PetSpeciesKey[];
  initialEquipped: EquippedCosmetics;
  initialOwnedCosmetics: string[];
  initialCoins: number;
  initialPity: number;
  isVip: boolean;
  skills: { key: string; name: string; desc: string; icon: string }[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("wardrobe");
  const [slotFilter, setSlotFilter] = useState<CosmeticSlot>("head");

  const [species, setSpecies] = useState<string>(initialSpecies);
  const [previewSpecies, setPreviewSpecies] = useState<string | null>(null);
  const [unlockedSpecies, setUnlockedSpecies] = useState<PetSpeciesKey[]>(initialUnlockedSpecies);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(initialEquipped);
  const [owned, setOwned] = useState<string[]>(initialOwnedCosmetics);
  const [coins, setCoins] = useState<number>(initialCoins);
  const [pity, setPity] = useState<number>(initialPity);

  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [boxResult, setBoxResult] = useState<{
    item: CosmeticDef;
    isDuplicate: boolean;
    refundCoins: number;
    pityTriggered: boolean;
  } | null>(null);
  const [rollingPool, setRollingPool] = useState<BlindBoxPoolKey | null>(null);

  const ownedSet = new Set(owned);
  const displaySpecies = previewSpecies ?? species;
  const activeDef = petSpeciesDef(displaySpecies);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  async function equipItem(slot: CosmeticSlot, cosmeticKey: string | null) {
    setBusy(true);
    const res = await fetch("/api/cosmetics/equip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot, cosmeticKey }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok || !json.ok) {
      showToast(json.error || "换装失败");
      return;
    }
    setEquipped(json.data.equipped);
    router.refresh();
  }

  async function buyItem(item: CosmeticDef) {
    setBusy(true);
    const res = await fetch("/api/cosmetics/buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cosmeticKey: item.key, equipNow: true }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok || !json.ok) {
      showToast(json.error || "兑换失败");
      return;
    }
    setOwned((prev) => Array.from(new Set([...prev, item.key])));
    setEquipped(json.data.equipped);
    setCoins(json.data.coins);
    showToast(`🎉 获得并穿戴「${item.name}」！`);
    router.refresh();
  }

  async function openBlindBox(poolKey: BlindBoxPoolKey) {
    setBusy(true);
    setRollingPool(poolKey);
    const [res] = await Promise.all([
      fetch("/api/cosmetics/blindbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poolKey }),
      }),
      new Promise((r) => setTimeout(r, 600)),
    ]);
    const json = await res.json();
    setRollingPool(null);
    setBusy(false);
    if (!res.ok || !json.ok) {
      showToast(json.error || "开箱失败");
      return;
    }
    const data = json.data;
    setCoins(data.coins);
    setPity(data.blindBoxPity);
    if (!data.isDuplicate) {
      setOwned((prev) => Array.from(new Set([...prev, data.item.key])));
    }
    setBoxResult({
      item: data.item,
      isDuplicate: data.isDuplicate,
      refundCoins: data.refundCoins,
      pityTriggered: data.pityTriggered,
    });
    router.refresh();
  }

  async function selectOrUnlockSpecies(target: PetSpeciesKey) {
    setBusy(true);
    setPreviewSpecies(null);
    const res = await fetch("/api/pet/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ species: target }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok || !json.ok) {
      showToast(json.error || "切换失败");
      return;
    }
    setSpecies(json.data.species);
    setUnlockedSpecies(json.data.unlockedSpecies);
    setCoins(json.data.coins);
    showToast(`✨ 已切换出战语灵：${petSpeciesDef(target).name}`);
    router.refresh();
  }

  const slotItems = COSMETICS.filter((c) => c.slot === slotFilter).sort(
    (a, b) => Number(ownedSet.has(b.key)) - Number(ownedSet.has(a.key)) || a.price - b.price,
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="hero-title-light font-game-display text-xl font-black text-[#FFF8E7]">语灵空间与衣橱</h1>
          <p className="hero-subtitle-light text-xs font-bold text-amber-100/90">
            换装会实时带进庭院与每场战斗
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-[#F0DFC4] bg-[#FFFBF2] px-3 py-1.5 text-xs font-black text-[#B86814] tabular-nums shadow-xs">
          <CoinIcon className="h-4 w-4" />
          <span>{coins}</span>
        </div>
      </div>

      {/* 星光换装大舞台 */}
      <section className="kid-card relative overflow-hidden rounded-[28px] p-5">
        <div className="relative flex flex-col items-center text-center">
          <div className="h-40 w-40 actor-bob-slow">
            <PetAvatar species={displaySpecies} cosmetics={equipped} />
          </div>

          <div className="mt-2 flex items-center gap-2">
            <span className="font-game-display text-lg font-black text-[#2C221E]">{petName}</span>
            <span className="text-xs font-bold text-[#7A685E]">
              {activeDef.name} · Lv.{petLevel}
            </span>
            {previewSpecies && (
              <button
                type="button"
                onClick={() => setPreviewSpecies(null)}
                className="rounded-xl bg-[#FEECE9] px-2 py-0.5 text-[11px] font-bold text-[#C23B2B]"
              >
                退出试看
              </button>
            )}
          </div>

          <div className="mt-3 w-full space-y-1.5 text-left">
            <div className="flex justify-between text-xs font-bold text-[#7A685E]">
              <span>成长经验 {petExp}/{expNeed}</span>
              <span>装扮 {owned.length}/{COSMETICS.length}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#EFE4D2]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFB84D] to-[#2BB673]"
                style={{ width: `${Math.min(100, Math.round((petExp / Math.max(1, expNeed)) * 100))}%` }}
              />
            </div>
          </div>

          <div className="mt-3 w-full">
            <FeedButton mood={petMood} />
          </div>
        </div>
      </section>

      {toast && (
        <div className="rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2] px-4 py-2.5 text-center text-xs font-black text-[#B86814] shadow">
          {toast}
        </div>
      )}

      {/* 三页签 */}
      <div className="kid-card grid grid-cols-3 gap-2 rounded-2xl p-1.5">
        {(
          [
            { key: "wardrobe", label: "衣橱换装" },
            { key: "blindbox", label: "装扮盲盒" },
            { key: "species", label: "语灵伙伴" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl py-2 text-xs font-black transition ${
              tab === t.key ? "bg-[#FFB84D] text-white shadow-xs" : "text-[#7A685E]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: 衣橱换装 */}
      {tab === "wardrobe" && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {COSMETIC_SLOTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSlotFilter(s.key)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                  slotFilter === s.key
                    ? "bg-[#FFB84D] text-white shadow-xs"
                    : "bg-[#FFFBF2]/90 text-[#5B493F]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {slotItems.map((item) => {
              const isOwned = ownedSet.has(item.key);
              const isEquipped = equipped[item.slot] === item.key;
              const rarity = RARITY_STYLE[item.rarity];
              return (
                <div
                  key={item.key}
                  className={`kid-card flex flex-col justify-between rounded-2xl p-3.5 transition ${
                    isEquipped ? "ring-2 ring-[#F3B352]" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-3xl">{item.icon}</span>
                      <span className={`text-[11px] font-extrabold ${rarity.cls}`}>
                        {rarity.label}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-black text-[#2C221E]">{item.name}</h3>
                    <p className="mt-0.5 text-xs font-medium leading-snug text-[#7A685E]">{item.desc}</p>
                  </div>

                  <div className="mt-3">
                    {isOwned ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => equipItem(item.slot, isEquipped ? null : item.key)}
                        className={
                          isEquipped
                            ? "kid-btn-secondary w-full py-2 text-xs font-black"
                            : "kid-btn-primary w-full py-2 text-xs font-black"
                        }
                      >
                        {isEquipped ? "已穿戴 · 卸下" : "穿戴"}
                      </button>
                    ) : item.price > 0 ? (
                      <button
                        type="button"
                        disabled={busy || coins < item.price}
                        onClick={() => buyItem(item)}
                        className="kid-btn-primary flex w-full items-center justify-center gap-1 py-2 text-xs font-black disabled:opacity-45"
                      >
                        <CoinIcon className="h-3.5 w-3.5" />
                        <span>{item.price} 兑换</span>
                      </button>
                    ) : (
                      <div className="rounded-xl bg-[#F3E9D8] py-2 text-center text-xs font-bold text-[#8B766A]">
                        盲盒限定
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: 装扮盲盒 */}
      {tab === "blindbox" && (
        <div className="space-y-3">
          <div className="kid-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="flex items-center gap-1.5 text-[#B86814]">
                <SparkleIcon className="h-4 w-4" />
                <span>每 5 抽必得未拥有稀有款</span>
              </span>
              <span className="tabular-nums text-[#2C221E]">{pity}/5</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFE4D2]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFB84D] to-[#EC4899] transition-all"
                style={{ width: `${Math.min(100, (pity / 5) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-medium text-[#7A685E]">
              抽到重复款会自动折返金币
            </p>
          </div>

          {(Object.values(BLIND_BOX_POOLS) as (typeof BLIND_BOX_POOLS)[BlindBoxPoolKey][]).map(
            (pool) => {
              const isRolling = rollingPool === pool.key;
              return (
                <div key={pool.key} className="kid-card rounded-[24px] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-black text-[#2C221E]">
                        {pool.key === "adventure" ? "🎁 " : "🌟 "}
                        {pool.name}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-[#7A685E]">{pool.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy || coins < pool.cost}
                      onClick={() => openBlindBox(pool.key)}
                      className="kid-btn-primary flex shrink-0 items-center gap-1.5 px-4 py-2.5 text-xs font-black disabled:opacity-45"
                    >
                      <CoinIcon className="h-3.5 w-3.5" />
                      <span>{isRolling ? "开箱中…" : `${pool.cost} 开盒`}</span>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {pool.items.map((k) => {
                      const def = COSMETICS.find((c) => c.key === k);
                      if (!def) return null;
                      const got = ownedSet.has(k);
                      return (
                        <span
                          key={k}
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[11px] font-bold ${
                            got
                              ? "bg-[#EAF6EE] text-[#1E7A48]"
                              : "bg-[#F3E9D8] text-[#7A685E]"
                          }`}
                        >
                          <span>{def.icon}</span>
                          <span>{def.name}</span>
                          {got && <span>✓</span>}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            },
          )}
        </div>
      )}

      {/* Tab 3: 语灵伙伴 */}
      {tab === "species" && (
        <div className="space-y-2.5">
          {!isVip && (
            <Link
              href="/pricing"
              className="flex items-center justify-between rounded-2xl border border-[#F3B352] bg-[#FFF6E5] px-3.5 py-2.5 text-xs font-black text-[#9A5B13]"
            >
              <span>👑 凭邀请码免费领 VIP，解锁 3 只稀有语灵伙伴</span>
              <span>去激活 →</span>
            </Link>
          )}
          {PET_CATALOG.map((p) => {
            const isOwned = unlockedSpecies.includes(p.key);
            const isCurrent = species === p.key;
            const isVipPet = p.tier === "vip";
            const canUseVip = !isVipPet || isVip;
            return (
              <div
                key={p.key}
                className={`kid-card flex items-center gap-3 rounded-2xl p-3.5 ${
                  isCurrent ? "ring-2 ring-[#F3B352]" : ""
                }`}
              >
                <div className="h-16 w-16 shrink-0 rounded-2xl border border-[#EFE3D0] bg-[#FFF5DF] p-1">
                  <PetAvatar species={p.key} cosmetics={equipped} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-[#2C221E]">{p.name}</span>
                    <span className="text-[11px] font-extrabold text-[#B86814]">
                      {isVipPet ? "VIP" : p.trait}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium leading-snug text-[#7A685E]">
                    {p.tier === "captured" && !isOwned ? (p.captureHint ?? p.desc) : p.desc}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  {isCurrent ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-[#EAF6EE] px-3 py-1.5 text-xs font-black text-[#1E7A48]">
                      <CheckIcon className="h-3 w-3" />
                      出战中
                    </span>
                  ) : isOwned || (isVipPet && isVip) ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => selectOrUnlockSpecies(p.key)}
                      className="kid-btn-primary px-3 py-1.5 text-xs font-black"
                    >
                      切换
                    </button>
                  ) : p.tier === "captured" ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-[#F3E9D8] px-3 py-1.5 text-[11px] font-bold text-[#8B766A]">
                      <LockIcon className="h-3 w-3" />
                      收编
                    </span>
                  ) : !canUseVip ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewSpecies(p.key);
                        showToast(`正在试看 VIP 语灵「${p.name}」穿搭效果`);
                      }}
                      className="kid-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold"
                    >
                      <LockIcon className="h-3 w-3" />
                      试看
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || coins < p.unlockCoins}
                      onClick={() => selectOrUnlockSpecies(p.key)}
                      className="kid-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black disabled:opacity-45"
                    >
                      <CoinIcon className="h-3.5 w-3.5" />
                      <span>{p.unlockCoins} 解锁</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 战斗能力说明 */}
      <div className="kid-card rounded-2xl p-4">
        <h2 className="text-sm font-black text-[#2C221E]">⚔️ 语灵冒险能力</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {skills.map((s) => (
            <div key={s.key} className="rounded-xl border border-[#EADAC0] bg-white px-3 py-2">
              <div className="text-xs font-black text-[#2C221E]">
                {s.icon} {s.name}
              </div>
              <div className="text-[11px] font-medium text-[#7A685E]">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 盲盒揭晓弹窗 */}
      {boxResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-xs"
          onClick={() => setBoxResult(null)}
        >
          <div
            className="kid-card animate-pop w-full max-w-sm rounded-[28px] p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B86814]">
              <SparkleIcon className="h-3.5 w-3.5" />
              <span>{boxResult.pityTriggered ? "小保底闪光降临！" : "盲盒揭晓"}</span>
            </div>
            <div className="my-4 text-6xl animate-float">{boxResult.item.icon}</div>
            <span className={`text-xs font-extrabold ${RARITY_STYLE[boxResult.item.rarity].cls}`}>
              {RARITY_STYLE[boxResult.item.rarity].label}
            </span>
            <h3 className="font-game-display mt-1 text-2xl font-black text-[#2C221E]">
              {boxResult.item.name}
            </h3>
            <p className="mt-1 text-xs font-medium text-[#7A685E]">{boxResult.item.desc}</p>

            {boxResult.isDuplicate && (
              <div className="mt-3 rounded-xl bg-[#FFF2D6] px-3 py-2 text-xs font-bold text-[#B85D0E]">
                已有该款式，已自动折返 +{boxResult.refundCoins} 金币！
              </div>
            )}

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const target = boxResult.item;
                  setBoxResult(null);
                  await equipItem(target.slot, target.key);
                }}
                className="kid-btn-primary flex-1 py-3 text-sm font-black"
              >
                立刻穿戴
              </button>
              <button
                type="button"
                onClick={() => setBoxResult(null)}
                className="kid-btn-secondary px-4 py-3 text-sm font-bold"
              >
                收下
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
