"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { withBasePath } from "@/lib/basePath";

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
      router.push(isRegister ? "/onboarding" : "/play");
      router.refresh();
    } catch {
      setError("网络错误，请检查连接");
    } finally {
      setLoading(false);
    }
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
          {isRegister ? "保存你的冒险存档" : "回到星光庭院"}
        </h1>
        <p className="mt-1 text-xs font-bold text-[#7A685E]">
          {isRegister ? "保存语灵伙伴、装扮和故事书页" : "读取你的语灵冒险进度"}
        </p>
      </div>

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
          {loading ? "请稍候…" : isRegister ? "保存并进入 →" : "进入庭院 →"}
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#7A685E]">
        <Link href="/" className="hover:text-[#2C221E]">
          ← 返回封面
        </Link>
        <div>
          {isRegister ? "已有账号？" : "还没有账号？"}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="ml-1 font-black text-[#B86814] hover:underline"
          >
            {isRegister ? "去登录" : "去注册"}
          </Link>
        </div>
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
