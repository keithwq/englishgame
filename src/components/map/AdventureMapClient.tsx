"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AGE_TIER_META,
  BOSS_CATALOG,
  type AdventureNodeDef,
  type AdventureWorldDef,
  type MapNodeComputedState,
} from "@/game/content/adventure";
import type { EquippedCosmetics } from "@/game/content/cosmetics";
import { adventureMetaFor } from "@/game/placement";
import { withBasePath } from "@/lib/basePath";
import PetAvatar from "@/components/game/PetAvatar";
import CourseSwitcherModal, { type SwitchableCourse } from "@/components/camp/CourseSwitcherModal";
import { CoinIcon, CrownIcon, LockIcon, SparkleIcon, StarIcon, SwordIcon } from "@/components/game/GameIcons";

export default function AdventureMapClient({
  world,
  courseId,
  courseCode,
  switchableCourses,
  coins,
  isVip,
  petSpecies,
  petName,
  petCosmetics,
  nodeStates,
  defeatedBossKeys,
}: {
  world: AdventureWorldDef;
  courseId: string;
  courseCode: string;
  switchableCourses: SwitchableCourse[];
  coins: number;
  isVip: boolean;
  petSpecies: string;
  petName: string;
  petCosmetics: EquippedCosmetics;
  nodeStates: Record<string, MapNodeComputedState>;
  defeatedBossKeys: string[];
}) {
  const defaultCurrent =
    world.nodes.find((n) => nodeStates[n.key]?.isCurrent) ?? world.nodes[0];
  const [selectedNode, setSelectedNode] = useState<AdventureNodeDef | null>(null);
  const [dungeonDrawerOpen, setDungeonDrawerOpen] = useState(false);

  const ageMeta = AGE_TIER_META[world.key];
  const courseMeta = adventureMetaFor(courseCode);

  const clearedCount = world.nodes.filter((n) => nodeStates[n.key]?.cleared).length;
  const unlockedBossNodes = world.nodes.filter(
    (n) => n.kind === "boss" && n.bossKey && (nodeStates[n.key]?.cleared || defeatedBossKeys.includes(n.bossKey)),
  );

  // 可在地图里触发的区级踢馆列表（仅展示未打败但尚未跳级的区域）
  const challengeableZones = world.zones.filter((z) => {
    const boss = world.nodes.find((n) => n.zoneIndex === z.index && n.zoneBoss);
    return boss && !nodeStates[boss.key]?.cleared;
  });

  const activeBoss = selectedNode?.bossKey ? BOSS_CATALOG[selectedNode.bossKey] : null;
  const activeState = selectedNode ? nodeStates[selectedNode.key] : null;

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden pb-24">
      {/* 顶部悬浮 HUD 胶囊 */}
      <header className="sticky top-0 z-20 px-3 pt-2.5 pt-safe">
        <div className="flex items-center justify-between gap-2 rounded-3xl bg-white/90 px-3 py-2 shadow-[0_8px_24px_rgba(30,41,59,0.14)] ring-1 ring-amber-900/10 backdrop-blur-md">
          <Link href="/pet" className="flex items-center gap-2 min-w-0">
            <div className="h-10 w-10 shrink-0 rounded-2xl bg-amber-50 p-0.5 ring-1 ring-amber-300/60">
              <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-black text-slate-900">{world.title}</span>
                <span className="shrink-0 rounded-full bg-sky-100 px-1.5 py-0.5 text-[9px] font-black text-sky-700">
                  {ageMeta.name}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                <span>{courseMeta.badge}</span>
                <span>·</span>
                <span className="tabular-nums text-emerald-700">
                  进度 {clearedCount}/{world.nodes.length}
                </span>
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <CourseSwitcherModal
              courses={switchableCourses}
              activeCourseId={courseId}
              coins={coins}
              isVip={isVip}
              triggerLabel={courseMeta.badge}
              compact
            />
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-700 ring-1 ring-amber-200 tabular-nums">
              <CoinIcon className="h-3.5 w-3.5" />
              <span>{coins}</span>
            </div>
          </div>
        </div>

        {/* 区域踢馆快捷提示条（若有尚未通过的区域 BOSS） */}
        {challengeableZones.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {challengeableZones.map((z) => {
              const bossNode = world.nodes.find((n) => n.zoneIndex === z.index && n.zoneBoss)!;
              return (
                <Link
                  key={z.index}
                  href={`/play/${bossNode.key}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/88 px-3 py-1 text-[10px] font-black text-orange-700 shadow-xs ring-1 ring-orange-300/70 backdrop-blur-xs active:scale-95"
                >
                  <CrownIcon className="h-3 w-3" />
                  <span>{z.title}·踢馆跳级</span>
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* 全屏手绘冒险大地图画布 (9:16) */}
      <div className="relative mx-auto mt-1 w-full px-2">
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[2rem] shadow-[0_18px_45px_rgba(30,41,59,0.2)] ring-2 ring-white/80">
          <img
            src={withBasePath(world.mapImage)}
            alt={world.title}
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
          />

          {/* 节点连线光迹 */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            {world.nodes.slice(0, -1).map((n, idx) => {
              const next = world.nodes[idx + 1];
              const st = nodeStates[next.key];
              return (
                <line
                  key={`${n.key}-${next.key}`}
                  x1={n.x}
                  y1={n.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={st?.unlocked ? "#f97316" : "rgba(255,255,255,0.65)"}
                  strokeWidth={st?.unlocked ? "1.1" : "0.75"}
                  strokeDasharray={st?.unlocked ? "none" : "1.8 1.5"}
                  strokeLinecap="round"
                  opacity={st?.unlocked ? 0.72 : 0.85}
                />
              );
            })}
          </svg>

          {/* 地图上的地标节点 */}
          {world.nodes.map((node, index) => {
            const st = nodeStates[node.key] ?? {
              unlocked: false,
              cleared: false,
              stars: 0,
              isCurrent: false,
            };
            const isBoss = node.kind === "boss";
            const boss = node.bossKey ? BOSS_CATALOG[node.bossKey] : null;
            const isSelected = selectedNode?.key === node.key;

            return (
              <div
                key={node.key}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                {/* 语灵站立在当前推进节点 */}
                {st.isCurrent && (
                  <div className="pointer-events-none absolute -top-16 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
                    <div className="mb-0.5 whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-orange-600 shadow ring-1 ring-orange-200">
                      {petName} · 下一站
                    </div>
                    <div className="h-14 w-14 actor-bob-slow drop-shadow-md">
                      <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`group relative flex flex-col items-center transition active:scale-95 ${
                    isSelected ? "scale-110 z-20" : "z-10"
                  }`}
                >
                  {isBoss && boss ? (
                    <div
                      className={`relative grid h-14 w-14 place-items-center rounded-full border-3 shadow-lg ${
                        st.cleared
                          ? "border-amber-400 bg-amber-50"
                          : st.unlocked
                            ? "border-rose-500 bg-white animate-pulse"
                            : "border-slate-300 bg-slate-100 opacity-80"
                      }`}
                    >
                      <img
                        src={boss.image}
                        alt={boss.name}
                        className={`h-11 w-11 object-contain ${!st.unlocked ? "grayscale opacity-60" : ""}`}
                      />
                      <span className="absolute -top-2 -right-2 rounded-full bg-rose-500 px-1.5 py-0.5 text-[8px] font-black text-white shadow">
                        BOSS
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`grid h-11 w-11 place-items-center rounded-full border-3 text-xs font-black shadow-md ${
                        st.cleared
                          ? "border-emerald-400 bg-emerald-500 text-white"
                          : st.isCurrent
                            ? "border-white bg-gradient-to-br from-orange-400 to-amber-500 text-white ring-4 ring-orange-300/60"
                            : st.unlocked
                              ? "border-white bg-sky-500 text-white"
                              : "border-white/80 bg-slate-200 text-slate-500"
                      }`}
                    >
                      {st.unlocked ? index + 1 : <LockIcon className="h-4 w-4" />}
                    </div>
                  )}

                  {/* 地标名称铭牌 */}
                  <span
                    className={`mt-1 max-w-[92px] truncate rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-sm ${
                      st.isCurrent
                        ? "bg-orange-600 text-white"
                        : st.cleared
                          ? "bg-white/95 text-emerald-700 ring-1 ring-emerald-200"
                          : st.unlocked
                            ? "bg-white/95 text-slate-800 ring-1 ring-black/5"
                            : "bg-white/75 text-slate-500"
                    }`}
                  >
                    {node.title}
                  </span>

                  {/* 星级 */}
                  {st.cleared && (
                    <div className="mt-0.5 flex items-center gap-0.5 rounded-full bg-white/90 px-1.5 py-0.5 shadow-xs">
                      {[1, 2, 3].map((n) => (
                        <StarIcon key={n} filled={n <= st.stars} className="h-2.5 w-2.5" />
                      ))}
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 底部快速引导条（未点选节点时） */}
      {!selectedNode && defaultCurrent && (
        <div className="mx-auto mt-3 px-4">
          <div className="flex items-center justify-between gap-3 rounded-3xl bg-white/92 p-3.5 shadow-lg ring-1 ring-amber-900/10">
            <div className="min-w-0">
              <div className="text-[10px] font-black text-orange-600">
                {defaultCurrent.zoneTitle} · 推荐继续
              </div>
              <div className="truncate text-sm font-black text-slate-900">
                {defaultCurrent.title}
              </div>
              <div className="truncate text-[11px] text-slate-500">{defaultCurrent.subtitle}</div>
            </div>
            <Link
              href={`/play/${defaultCurrent.key}`}
              className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2.5 text-xs font-black text-white shadow-md active:scale-95"
            >
              <SwordIcon className="h-4 w-4" />
              <span>立即出发</span>
            </Link>
          </div>
        </div>
      )}

      {/* 右下角悬浮「已解锁副本」速通入口 */}
      {unlockedBossNodes.length > 0 && (
        <button
          type="button"
          onClick={() => setDungeonDrawerOpen(true)}
          className="fixed right-4 bottom-22 z-20 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-black text-white shadow-lg ring-2 ring-white active:scale-95"
        >
          <SparkleIcon className="h-3.5 w-3.5" />
          <span>已解锁副本 ({unlockedBossNodes.length})</span>
        </button>
      )}

      {/* 地标详情底部弹层 */}
      {selectedNode && activeState && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedNode(null)}
        >
          <div
            className="animate-pop w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-black/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              {activeBoss ? (
                <div className="h-16 w-16 shrink-0 rounded-2xl bg-amber-50 p-1 ring-1 ring-amber-200">
                  <img src={activeBoss.image} alt={activeBoss.name} className="h-full w-full object-contain" />
                </div>
              ) : (
                <div className="h-14 w-14 shrink-0 rounded-2xl bg-sky-50 p-1 ring-1 ring-sky-200">
                  <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-black text-orange-700">
                    {selectedNode.zoneTitle}
                  </span>
                  {activeBoss && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                      {activeBoss.mechanicName}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-lg font-black text-slate-900">{selectedNode.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeBoss ? activeBoss.introQuote : selectedNode.subtitle}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800">
              <span className="flex items-center gap-1">
                <CoinIcon className="h-4 w-4" />
                通关奖励 +{selectedNode.coinReward} 金币
              </span>
              <span>
                {activeBoss
                  ? "严肃考核 · 可赢取图鉴名片"
                  : `解锁「${ageMeta.workLabel}」`}
              </span>
            </div>

            <div className="mt-4 flex gap-2.5">
              {activeState.unlocked || selectedNode.zoneBoss ? (
                <Link
                  href={`/play/${selectedNode.key}`}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3.5 text-sm font-black text-white shadow-md active:scale-95"
                >
                  <SwordIcon className="h-4 w-4" />
                  <span>
                    {activeState.cleared
                      ? activeBoss
                        ? "再战刷金币"
                        : "重温剧情关卡"
                      : activeBoss && !activeState.unlocked
                        ? "踢馆挑战整区！"
                        : "开始闯关"}
                  </span>
                </Link>
              ) : (
                <div className="flex-1 rounded-2xl bg-slate-100 py-3.5 text-center text-xs font-bold text-slate-500">
                  请先完成上一关，或点上方「踢馆跳级」直接挑战本区 BOSS
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="rounded-2xl bg-slate-100 px-4 py-3.5 text-sm font-bold text-slate-600"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 已解锁副本速通抽屉 */}
      {dungeonDrawerOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setDungeonDrawerOpen(false)}
        >
          <div
            className="animate-pop w-full max-w-md space-y-3 rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">已解锁 BOSS 副本速通</h3>
                <p className="text-[11px] text-slate-500">随时重刷搞笑 BOSS 副本，轻松赚金币抽装扮盲盒</p>
              </div>
              <button
                type="button"
                onClick={() => setDungeonDrawerOpen(false)}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600"
              >
                关闭
              </button>
            </div>

            <div className="space-y-2">
              {unlockedBossNodes.map((bn) => {
                const b = BOSS_CATALOG[bn.bossKey!];
                if (!b) return null;
                return (
                  <Link
                    key={bn.key}
                    href={`/play/${bn.key}`}
                    className="flex items-center gap-3 rounded-2xl bg-amber-50/70 p-3 ring-1 ring-amber-200 transition active:scale-[0.99]"
                  >
                    <img src={b.image} alt={b.name} className="h-12 w-12 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-black text-slate-900">{b.name}</div>
                      <div className="text-[11px] text-slate-500">{b.mechanicName}</div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-black text-white">
                      刷金币 →
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
