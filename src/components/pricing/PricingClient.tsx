"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";
import {
  FREE_VS_VIP_ROWS,
  PRICING_PLAN_ANCHORS,
} from "@/lib/pricingConfig";
import { formatVipExpiryZh } from "@/lib/membership";
import { CheckIcon, CrownIcon, SparkleIcon } from "@/components/game/GameIcons";

type RedeemSuccess = {
  membershipTier: "vip";
  membershipExpiresAt: string;
  durationDays: number;
  batchLabel: string;
};

export default function PricingClient({
  initialCode,
  loggedIn,
  isGuest,
  isVip,
  membershipExpiresAt,
  founderBatchLabel,
  supportContact,
}: {
  initialCode: string;
  loggedIn: boolean;
  isGuest: boolean;
  isVip: boolean;
  membershipExpiresAt: string | null;
  founderBatchLabel: string | null;
  supportContact: string;
}) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [needsBind, setNeedsBind] = useState(false);
  const [redeemed, setRedeemed] = useState<RedeemSuccess | null>(null);

  const activeVipNow = isVip || redeemed !== null;
  const displayExpiry = redeemed?.membershipExpiresAt ?? membershipExpiresAt;
  const displayBatch = redeemed?.batchLabel ?? founderBatchLabel;
  const encodedPricingNext = encodeURIComponent(
    code.trim() ? `/pricing?code=${encodeURIComponent(code.trim())}` : "/pricing",
  );

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    const clean = code.trim();
    if (!clean) {
      setErrorMsg("请输入 VIP 邀请兑换码");
      return;
    }
    setBusy(true);
    setErrorMsg("");
    setNeedsBind(false);

    try {
      const res = await fetch(withBasePath("/api/vip/redeem"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        code?: string;
        data?: RedeemSuccess;
      };
      if (!res.ok || !json.ok || !json.data) {
        if (json.code === "GUEST_BIND_REQUIRED") {
          setNeedsBind(true);
        }
        setErrorMsg(json.error || "兑换失败，请检查兑换码");
        return;
      }
      setRedeemed(json.data);
      setCode("");
      router.refresh();
    } catch {
      setErrorMsg("网络异常，请稍后再试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* 顶部返回导航 */}
      <div className="flex items-center justify-between">
        <Link
          href={loggedIn ? "/profile" : "/"}
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-white/15"
        >
          ← {loggedIn ? "返回人物志" : "返回首页"}
        </Link>
        {loggedIn && (
          <Link
            href="/play?enter=play"
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-black text-[#2a1506]"
          >
            回星光庭院 →
          </Link>
        )}
      </div>

      {/* 首批创始通道主横幅 */}
      <section className="kid-card rounded-[28px] border-[#F3B352] bg-gradient-to-br from-[#FFFDF7] to-[#FFF4DD] p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0D1] px-3 py-1 text-[11px] font-black text-[#B85D0E]">
          <CrownIcon className="h-3.5 w-3.5" />
          <span>首批创始学员专属通道 · 凭邀请码免费领取限时 VIP</span>
        </div>

        <h1 className="font-game-display mt-3 text-2xl font-black text-[#2C221E]">
          语宠闯关 · 星语 VIP 会员权益
        </h1>
        <p className="mt-1 text-xs font-medium leading-relaxed text-[#6E5D54]">
          当前处于首批种子家长与学员内测阶段，线上直购通道暂未开放。输入专属邀请码即可免费获赠限时 VIP（到期后自动回退基础版，学习进度永久保留）。
        </p>

        {/* 当前会员状态 */}
        <div
          data-vip-status-card="true"
          className="mt-4 rounded-2xl border border-[#EADAC0] bg-white p-3.5"
        >
          {activeVipNow ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-black text-[#1E7A48]">
                  <CrownIcon className="h-4 w-4 text-[#D97706]" />
                  <span>VIP 权益生效中</span>
                  {displayBatch && (
                    <span className="rounded-full bg-[#FFF2D6] px-2 py-0.5 text-[10px] font-black text-[#B85D0E]">
                      {displayBatch}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-bold text-[#7A685E]">
                  有效期至：{formatVipExpiryZh(displayExpiry)}
                </p>
              </div>
              <Link
                href="/play?enter=play"
                className="kid-btn-primary px-3.5 py-2 text-xs font-black"
              >
                立即畅学 →
              </Link>
            </div>
          ) : isGuest ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-[#9A5B13]">
                  当前为试玩游客存档 · 绑定邮箱后即可领取 VIP
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#7A685E]">
                  绑定后自动继承现有通关进度、金币与语灵伙伴，绝不丢档。
                </p>
              </div>
              <Link
                href={`/register?next=${encodedPricingNext}`}
                className="kid-btn-primary shrink-0 px-3.5 py-2 text-xs font-black"
              >
                一键绑定账号 →
              </Link>
            </div>
          ) : loggedIn ? (
            <div className="text-xs font-bold text-[#5B493F]">
              当前身份：<span className="font-black text-[#2C221E]">基础冒险者（免费版）</span>
              {" · "}输入下方邀请码可立即升级限时 VIP。
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#5B493F]">
                请先登录或注册正式账号，再激活 VIP 邀请码
              </span>
              <div className="flex gap-2">
                <Link
                  href={`/login?next=${encodedPricingNext}`}
                  className="kid-btn-secondary px-3 py-1.5 text-xs font-black"
                >
                  去登录
                </Link>
                <Link
                  href={`/register?next=${encodedPricingNext}`}
                  className="kid-btn-primary px-3 py-1.5 text-xs font-black"
                >
                  注册账号
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* 兑换码激活表单 */}
        <form onSubmit={handleRedeem} className="mt-4 space-y-2.5">
          <label className="block text-xs font-black text-[#5B493F]">
            输入 VIP 邀请兑换码
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="例如 YCVIP-XXXX-XXXX"
              aria-label="VIP 兑换码"
              className="min-w-0 flex-1 rounded-xl border-2 border-[#E2D2B8] bg-white px-3.5 py-2.5 text-sm font-black tracking-wider text-[#2C221E] uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-[#B5A598] outline-none focus:border-[#F3B352]"
            />
            <button
              type="submit"
              disabled={busy}
              className="kid-btn-primary shrink-0 px-4 py-2.5 text-xs font-black disabled:opacity-55"
            >
              {busy ? "激活中…" : "立即激活"}
            </button>
          </div>

          {redeemed && (
            <div
              data-redeem-success="true"
              className="rounded-2xl border border-[#BCE5CB] bg-[#EAF6EE] p-3 text-xs font-bold text-[#1E7A48]"
            >
              🎉 激活成功！已获赠 {redeemed.durationDays} 天 VIP（批次：{redeemed.batchLabel}），有效期至{" "}
              {formatVipExpiryZh(redeemed.membershipExpiresAt)}。
            </div>
          )}

          {errorMsg && (
            <div
              data-redeem-error="true"
              className="space-y-2 rounded-2xl border border-[#F5C5BC] bg-[#FEECE9] p-3 text-xs font-bold text-[#C23B2B]"
            >
              <div>{errorMsg}</div>
              {needsBind && (
                <Link
                  href={`/register?next=${encodedPricingNext}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#C23B2B] px-3 py-1.5 text-xs font-black text-white"
                >
                  去一键绑定正式账号并保留存档 →
                </Link>
              )}
            </div>
          )}
        </form>
      </section>

      {/* 标准价格锚点 */}
      <section className="kid-card rounded-[24px] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-game-display text-base font-black text-[#2C221E]">
              标准会员定价参考（正式商用锚点）
            </h2>
            <p className="text-[11px] font-medium text-[#7A685E]">
              种子期凭邀请码 0 元体验；后续开放续费将参考以下标准定价
            </p>
          </div>
          <SparkleIcon className="h-5 w-5 text-[#D97706]" />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {PRICING_PLAN_ANCHORS.map((plan) => (
            <div
              key={plan.key}
              className={`relative flex flex-col justify-between rounded-2xl border-2 p-3 ${
                plan.key === "quarterly"
                  ? "border-[#F3B352] bg-[#FFF8EB]"
                  : "border-[#EADAC0] bg-white"
              }`}
            >
              {plan.tag && (
                <span className="mb-1 inline-block w-fit rounded-full bg-[#FFB84D] px-2 py-0.5 text-[10px] font-black text-[#2a1506]">
                  {plan.tag}
                </span>
              )}
              <div>
                <div className="text-xs font-black text-[#2C221E]">{plan.name}</div>
                <div className="mt-1 flex items-baseline gap-0.5">
                  <span className="text-lg font-black text-[#B85D0E] tabular-nums">
                    ¥{plan.priceYuan}
                  </span>
                  <span className="text-[10px] font-bold text-[#7A685E]">
                    {plan.unitLabel}
                  </span>
                </div>
                <div className="text-[10px] font-bold text-[#8B766A]">{plan.perMonthHint}</div>
              </div>
              <ul className="mt-2 space-y-1">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-1 text-[10px] leading-tight text-[#5B493F]">
                    <CheckIcon className="mt-0.5 h-2.5 w-2.5 shrink-0 text-[#1E7A48]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 免费 vs VIP 权益对比 */}
      <section className="kid-card rounded-[24px] p-4">
        <h2 className="font-game-display text-base font-black text-[#2C221E]">
          免费版 vs VIP 权益对比
        </h2>
        <div className="mt-3 divide-y divide-[#EFE3D0]">
          {FREE_VS_VIP_ROWS.map((row) => (
            <div key={row.feature} className="py-2.5 text-xs">
              <div className="font-black text-[#2C221E]">{row.feature}</div>
              <div className="mt-1 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-[#FAF3E8] px-2.5 py-1.5 text-[#7A685E]">
                  <span className="font-bold">免费：</span>
                  {row.freeDesc}
                </div>
                <div className="rounded-xl bg-[#FFF4DC] px-2.5 py-1.5 text-[#9A5B13]">
                  <span className="font-black">VIP：</span>
                  {row.vipDesc}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 客服与种子家长反馈入口 */}
      <section className="kid-card rounded-[24px] p-4">
        <h2 className="text-sm font-black text-[#2C221E]">💬 种子家长沟通与领码反馈</h2>
        <p className="mt-1 text-xs font-medium leading-relaxed text-[#5B493F]">
          {supportContact}
        </p>
      </section>
    </div>
  );
}
