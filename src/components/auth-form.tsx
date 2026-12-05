"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister ? { email, name, password } : { email, password },
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "操作失败，请重试");
        return;
      }
      router.push(isRegister ? "/onboarding" : "/camp");
      router.refresh();
    } catch {
      setError("网络错误，请检查连接");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="animate-pop rounded-3xl bg-white p-6 shadow-xl shadow-black/5 ring-1 ring-black/5">
      <div className="text-center">
        <div className="text-5xl">{isRegister ? "🎉" : "👋"}</div>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">
          {isRegister ? "创建账号" : "欢迎回来"}
        </h1>
        <p className="text-sm text-ink-soft">
          {isRegister ? "开启你的语言闯关之旅" : "登录继续学习"}
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
        {isRegister && (
          <Field
            label="昵称"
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

        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-2xl bg-brand-500 py-3.5 text-lg font-bold text-white shadow-lg shadow-brand-500/30 transition active:scale-95 disabled:opacity-60"
        >
          {loading ? "请稍候…" : isRegister ? "注册并开始" : "登录"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-soft">
        {isRegister ? "已有账号？" : "还没有账号？"}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="ml-1 font-bold text-brand-600"
        >
          {isRegister ? "去登录" : "去注册"}
        </Link>
      </p>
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
      <span className="mb-1 block text-sm font-semibold text-ink">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-black/10 bg-cream/50 px-4 py-3 text-ink outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-200"
      />
    </label>
  );
}
