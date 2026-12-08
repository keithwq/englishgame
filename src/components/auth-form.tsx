"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { withBasePath } from "@/lib/basePath";
import LegalFooter from "@/components/LegalFooter";

export default function AuthForm({
  mode,
  nextPath,
  isGuestUpgrade = false,
}: {
  mode: "login" | "register";
  nextPath?: string;
  isGuestUpgrade?: boolean;
}) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (isRegister && !agreedTerms) {
      setError("请先阅读并勾选同意《用户协议》《隐私政策》及《儿童个人信息保护说明》");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(withBasePath(`/api/auth/${mode}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister
            ? { email, name, password, agreedTerms: true }
            : { email, password },
        ),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { upgradedFromGuest?: boolean };
      };
      if (!res.ok || !json.ok) {
        setError(json.error || "操作失败，请重试");
        return;
      }
      let fallbackTarget = "/play";
      if (json.data?.upgradedFromGuest) {
        fallbackTarget = "/profile";
      } else if (isRegister) {
        fallbackTarget = "/onboarding";
      }
      router.push(nextPath || fallbackTarget);
      router.refresh();
    } catch {
      setError("网络错误，请检查连接");
    } finally {
      setLoading(false);
    }
  }

  const nextQuery = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
  let headingText = "回到星光庭院";
  if (isRegister) {
    headingText = isGuestUpgrade ? "绑定正式账号" : "保存你的冒险存档";
  }
  let submitLabel = "进入庭院 →";
  if (loading) {
    submitLabel = "请稍候…";
  } else if (isRegister) {
    submitLabel = isGuestUpgrade ? "绑定并保留存档 →" : "保存并进入 →";
  }

  return (
    <div className="kid-card animate-pop rounded-[28px] p-6">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F0DFC4] bg-[#FFF5DF] p-1.5">
          <img
            src={withBasePath("/game-art/v9/pet-fox.png")}
            alt="语灵"
            className="h-full w-full object-contain"
          />
        </div>
        <h1 className="font-game-display mt-3 text-2xl font-black text-[#2C221E]">
          {headingText}
        </h1>
        <p className="mt-1 text-xs font-bold text-[#7A685E]">
          {isRegister ? "保存语灵伙伴、装扮和故事书页" : "读取你的语灵冒险进度"}
        </p>
      </div>

      {isRegister && isGuestUpgrade && (
        <div
          data-guest-upgrade-banner="true"
          className="mt-4 rounded-2xl border border-[#F3B352] bg-[#FFF6E5] px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#9A5B13]"
        >
          🔒 正在绑定当前试玩存档 · 原有通关进度、金币与语灵将完整保留
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3">
        {isRegister && (
          <Field
            label="冒险者昵称"
            value={name}
            onChange={setName}
            placeholder="给自己起个名字"
            autoComplete="nickname"
          />
        )}
        <Field
          label="邮箱"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <Field
          label="密码"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder={isRegister ? "至少 6 位" : "请输入密码"}
          autoComplete={isRegister ? "new-password" : "current-password"}
        />

        {isRegister && (
          <label className="flex items-start gap-2 rounded-xl bg-[#FAF3E8] px-3 py-2 text-[11px] font-medium leading-relaxed text-[#5B493F]">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              aria-label="同意用户协议、隐私政策与儿童个人信息保护说明"
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#D97706]"
            />
            <span>
              我已阅读并同意
              <Link href="/legal/terms" className="mx-0.5 font-black text-[#B85D0E] underline">
                《用户协议》
              </Link>
              、
              <Link href="/legal/privacy" className="mx-0.5 font-black text-[#B85D0E] underline">
                《隐私政策》
              </Link>
              与
              <Link
                href="/legal/children-privacy"
                className="mx-0.5 font-black text-[#B85D0E] underline"
              >
                《儿童个人信息保护说明》
              </Link>
              （未满 14 周岁请由监护人同意）。
            </span>
          </label>
        )}

        {error && (
          <div className="rounded-xl bg-[#FEECE9] px-3 py-2 text-xs font-bold text-[#C23B2B]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="kid-btn-primary mt-2 py-3.5 text-base font-black disabled:opacity-60"
        >
          {submitLabel}
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#7A685E]">
        <Link href="/" className="hover:text-[#2C221E]">
          ← 返回封面
        </Link>
        <div>
          {isRegister ? "已有账号？" : "还没有账号？"}
          <Link
            href={`${isRegister ? "/login" : "/register"}${nextQuery}`}
            className="ml-1 font-black text-[#B86814] hover:underline"
          >
            {isRegister ? "去登录" : "去注册"}
          </Link>
        </div>
      </div>

      <div className="mt-4 border-t border-[#EFE3D0] pt-3">
        <LegalFooter variant="light" />
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-extrabold text-[#5B493F]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full rounded-xl border-2 border-[#E2D2B8] bg-white px-4 py-3 text-sm font-bold text-[#2C221E] placeholder:text-[#B5A598] outline-none transition focus:border-[#F3B352]"
      />
    </label>
  );
}
