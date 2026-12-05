"use client";

import { useState } from "react";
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
  common: { label: "普通", cls: "bg-slate-100 text-slate-600" },
  rare: { label: "稀有", cls: "bg-sky-100 text-sky-700 ring-1 ring-sky-200" },
  epic: { label: "隐藏", cls: "bg-amber-100 text-amber-800 ring-1 ring-amber-300" },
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

  const slotItems = COSMETICS.filter((c) => c.slot === slotFilter);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900">语灵空间与衣橱</h1>
          <p className="text-xs text-slate-500">打扮实时同步到大地图、剧情舞台与图鉴作品</p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800 ring-1 ring-amber-300 tabular-nums">
          <CoinIcon className="h-4 w-4" />
          <span>{coins}</span>
        </div>
      </div>

      {/* 阳光换装大舞台 */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#d8f3ff] via-[#fffdf6] to-[#fff4db] p-5 shadow-md ring-1 ring-amber-900/10">
        <div className="relative flex flex-col items-center text-center">
          <div className="h-40 w-40 actor-bob-slow">
            <PetAvatar species={displaySpecies} cosmetics={equipped} />
          </div>

          <div className="mt-2 flex items-center gap-2">
            <span className="text-lg font-black text-slate-900">{petName}</span>
            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-black text-orange-700 ring-1 ring-orange-200">
              {activeDef.name} · Lv.{petLevel}
            </span>
            {previewSpecies && (
              <button
                type="button"
                onClick={() => setPreviewSpecies(null)}
                className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700"
              >
                退出试看
              </button>
            )}
          </div>

          <div className="mt-3 w-full space-y-1.5 text-left">
            <div className="flex justify-between text-[11px] font-bold text-slate-500">
              <span>成长经验 {petExp}/{expNeed}</span>
              <span>已收集装扮 {owned.length}/{COSMETICS.length}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-amber-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500"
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
        <div className="rounded-2xl bg-amber-100 px-4 py-2.5 text-center text-xs font-black text-amber-900 ring-1 ring-amber-300">
          {toast}
        </div>
      )}

      {/* 三页签 */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-1.5 shadow-xs ring-1 ring-black/5">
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
              tab === t.key ? "bg-orange-500 text-white shadow" : "text-slate-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: 衣橱换装 */}
      {tab === "wardrobe" && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {COSMETIC_SLOTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSlotFilter(s.key)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                  slotFilter === s.key
                    ? "bg-sky-500 text-white shadow-xs"
                    : "bg-white text-slate-600 ring-1 ring-slate-200"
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
                  className={`flex flex-col justify-between rounded-2xl bg-white p-3.5 shadow-xs ring-1 transition ${
                    isEquipped ? "ring-2 ring-orange-500" : "ring-black/5"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-3xl">{item.icon}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${rarity.cls}`}>
                        {rarity.label}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-black text-slate-900">{item.name}</h3>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{item.desc}</p>
                  </div>

                  <div className="mt-3">
                    {isOwned ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => equipItem(item.slot, isEquipped ? null : item.key)}
                        className={`w-full rounded-xl py-2 text-xs font-black transition active:scale-95 ${
                          isEquipped
                            ? "bg-orange-100 text-orange-700 ring-1 ring-orange-300"
                            : "bg-emerald-500 text-white shadow-xs"
                        }`}
                      >
                        {isEquipped ? "✓ 已穿戴（点击卸下）" : "穿戴"}
                      </button>
                    ) : item.price > 0 ? (
                      <button
                        type="button"
                        disabled={busy || coins < item.price}
                        onClick={() => buyItem(item)}
                        className="flex w-full items-center justify-center gap-1 rounded-xl bg-amber-100 py-2 text-xs font-black text-amber-800 ring-1 ring-amber-300 transition active:scale-95 disabled:opacity-45"
                      >
                        <CoinIcon className="h-3.5 w-3.5" />
                        <span>{item.price} 兑换</span>
                      </button>
                    ) : (
                      <div className="rounded-xl bg-slate-100 py-2 text-center text-[11px] font-bold text-slate-500">
                        盲盒限定获取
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
          <div className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-black/5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="flex items-center gap-1.5 text-orange-600">
                <SparkleIcon className="h-4 w-4" />
                <span>小保底进度：每 5 抽必得未拥有稀有/隐藏款</span>
              </span>
              <span className="tabular-nums text-slate-700">{pity}/5</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-400 to-pink-500 transition-all"
                style={{ width: `${Math.min(100, (pity / 5) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              仅消耗学习赚取的金币 · 抽到已拥有款式自动折返金币
            </p>
          </div>

          {(Object.values(BLIND_BOX_POOLS) as (typeof BLIND_BOX_POOLS)[BlindBoxPoolKey][]).map(
            (pool) => {
              const isRolling = rollingPool === pool.key;
              return (
                <div key={pool.key} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        {pool.key === "adventure" ? "🎁 " : "🌟 "}
                        {pool.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">{pool.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy || coins < pool.cost}
                      onClick={() => openBlindBox(pool.key)}
                      className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2.5 text-xs font-black text-white shadow-sm active:scale-95 disabled:opacity-45"
                    >
                      <CoinIcon className="h-3.5 w-3.5" />
                      <span>{isRolling ? "开箱中…" : `${pool.cost} 开 1 盒`}</span>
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
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            got
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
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
          {PET_CATALOG.map((p) => {
            const isOwned = unlockedSpecies.includes(p.key);
            const isCurrent = species === p.key;
            const isVipPet = p.tier === "vip";
            const canUseVip = !isVipPet || isVip;
            return (
              <div
                key={p.key}
                className={`flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-xs ring-1 ${
                  isCurrent ? "ring-2 ring-orange-500" : "ring-black/5"
                }`}
              >
                <div className="h-16 w-16 shrink-0 rounded-2xl bg-sky-50 p-1 ring-1 ring-sky-100">
                  <PetAvatar species={p.key} cosmetics={equipped} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-black text-slate-900">{p.name}</span>
                    {isVipPet ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                        <CrownIcon className="h-2.5 w-2.5" />
                        VIP 专属
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {p.trait}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{p.desc}</p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  {isCurrent ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-1.5 text-[11px] font-black text-white">
                      <CheckIcon className="h-3 w-3" />
                      出战中
                    </span>
                  ) : isOwned || (isVipPet && isVip) ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => selectOrUnlockSpecies(p.key)}
                      className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-black text-white active:scale-95"
                    >
                      切换出战
                    </button>
                  ) : !canUseVip ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewSpecies(p.key);
                        showToast(`正在试看 VIP 语灵「${p.name}」穿搭效果`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200"
                    >
                      <LockIcon className="h-3 w-3" />
                      试看形象
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || coins < p.unlockCoins}
                      onClick={() => selectOrUnlockSpecies(p.key)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800 ring-1 ring-amber-300 active:scale-95 disabled:opacity-45"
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
      <div className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-black/5">
        <h2 className="text-sm font-black text-slate-900">⚔️ 语灵冒险能力</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {skills.map((s) => (
            <div key={s.key} className="rounded-xl bg-amber-50/70 px-3 py-2 ring-1 ring-amber-100">
              <div className="text-xs font-bold text-slate-800">
                {s.icon} {s.name}
              </div>
              <div className="text-[11px] text-slate-500">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 盲盒揭晓弹窗 */}
      {boxResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
          onClick={() => setBoxResult(null)}
        >
          <div
            className="animate-pop w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-800">
              <SparkleIcon className="h-3.5 w-3.5" />
              <span>{boxResult.pityTriggered ? "小保底闪光降临！" : "盲盒揭晓！"}</span>
            </div>
            <div className="my-4 text-6xl animate-float">{boxResult.item.icon}</div>
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${RARITY_STYLE[boxResult.item.rarity].cls}`}>
              {RARITY_STYLE[boxResult.item.rarity].label}
            </span>
            <h3 className="mt-2 text-2xl font-black text-slate-900">{boxResult.item.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{boxResult.item.desc}</p>

            {boxResult.isDuplicate && (
              <div className="mt-3 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800">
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
                className="flex-1 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3 text-sm font-black text-white shadow"
              >
                立刻穿戴
              </button>
              <button
                type="button"
                onClick={() => setBoxResult(null)}
                className="rounded-2xl bg-slate-100 px-4 py-3 text-sm font-bold text-slate-600"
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
