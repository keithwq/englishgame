"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

export default function AccountSecurityCard({ isGuest }: { isGuest: boolean }) {
  const router = useRouter();
  const [panel, setPanel] = useState<null | "password" | "delete">(null);

  // 修改密码
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);

  // 导出备份
  const [exportMsg, setExportMsg] = useState("");

  // 注销账号
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function handleExportBackup() {
    setExportMsg("导出中…");
    try {
      const r = await fetch(withBasePath("/api/data/export"));
      const j = (await r.json()) as { ok: boolean; data?: unknown };
      if (!r.ok || !j.ok) {
        setExportMsg("❌ 导出失败，请稍后重试");
        return;
      }
      const blob = new Blob([JSON.stringify(j.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `语宠闯关-学习备份-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMsg("✅ 已导出学习备份 JSON");
    } catch {
      setExportMsg("❌ 导出失败，请检查网络");
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg("");
    setPwdError("");
    setPwdBusy(true);
    try {
      const r = await fetch(withBasePath("/api/auth/password/change"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const j = (await r.json()) as { ok: boolean; error?: string };
      if (!r.ok || !j.ok) {
        setPwdError(j.error || "修改密码失败");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwdMsg("✅ 密码已修改，当前登录态已同步更新");
    } catch {
      setPwdError("网络异常，请重试");
    } finally {
      setPwdBusy(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError("");
    setDeleteBusy(true);
    try {
      const r = await fetch(withBasePath("/api/auth/account"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isGuest
            ? { confirmText: deleteConfirmText }
            : { password: deletePassword },
        ),
      });
      const j = (await r.json()) as { ok: boolean; error?: string };
      if (!r.ok || !j.ok) {
        setDeleteError(j.error || "注销失败，请检查输入");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError("网络异常，注销失败");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section
      data-account-security-card="true"
      className="kid-card rounded-[24px] p-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-game-display text-base font-black text-[#2C221E]">
            🔐 账号安全与数据
          </h2>
          <p className="text-[11px] font-medium text-[#7A685E]">
            支持导出学习档案、修改密码及合规注销账号
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {isGuest ? (
          <Link
            href="/register"
            className="rounded-2xl border border-[#F3B352] bg-[#FFF6E5] px-2 py-2.5 text-center text-xs font-black text-[#9A5B13]"
          >
            🔑 绑定设密
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setPwdMsg("");
              setPwdError("");
              setPanel(panel === "password" ? null : "password");
            }}
            className={`rounded-2xl border px-2 py-2.5 text-xs font-black transition ${
              panel === "password"
                ? "border-[#F3B352] bg-[#FFF6E5] text-[#9A5B13]"
                : "border-[#EADAC0] bg-white text-[#2C221E]"
            }`}
          >
            🔑 修改密码
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleExportBackup()}
          className="rounded-2xl border border-[#EADAC0] bg-white px-2 py-2.5 text-xs font-black text-[#2C221E] transition hover:bg-[#FAF3E8]"
        >
          📦 导出学习备份
        </button>

        <button
          type="button"
          onClick={() => {
            setDeleteError("");
            setPanel(panel === "delete" ? null : "delete");
          }}
          className={`rounded-2xl border px-2 py-2.5 text-xs font-black transition ${
            panel === "delete"
              ? "border-[#E14B3C] bg-[#FEECE9] text-[#C23B2B]"
              : "border-[#F5C5BC] bg-[#FFF8F6] text-[#C23B2B]"
          }`}
        >
          🗑️ 注销账号
        </button>
      </div>

      {exportMsg && (
        <div className="mt-2.5 rounded-xl bg-[#F3E9D8] px-3 py-1.5 text-xs font-bold text-[#2C221E]">
          {exportMsg}
        </div>
      )}

      {panel === "password" && !isGuest && (
        <form
          onSubmit={handleChangePassword}
          data-password-change-form="true"
          className="mt-3 space-y-2.5 rounded-2xl border border-[#EADAC0] bg-white p-3.5"
        >
          <div className="text-xs font-black text-[#2C221E]">修改登录密码</div>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="请输入当前密码"
            aria-label="当前密码"
            className="w-full rounded-xl border-2 border-[#E2D2B8] bg-[#FFFBF2] px-3 py-2 text-xs font-bold text-[#2C221E] outline-none focus:border-[#F3B352]"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="请输入新密码（至少 6 位）"
            aria-label="新密码"
            className="w-full rounded-xl border-2 border-[#E2D2B8] bg-[#FFFBF2] px-3 py-2 text-xs font-bold text-[#2C221E] outline-none focus:border-[#F3B352]"
          />
          {pwdError && (
            <div className="rounded-xl bg-[#FEECE9] px-3 py-1.5 text-xs font-bold text-[#C23B2B]">
              {pwdError}
            </div>
          )}
          {pwdMsg && (
            <div className="rounded-xl bg-[#EAF6EE] px-3 py-1.5 text-xs font-bold text-[#1E7A48]">
              {pwdMsg}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPanel(null)}
              className="kid-btn-secondary px-3 py-1.5 text-xs font-bold"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={pwdBusy}
              className="kid-btn-primary px-3.5 py-1.5 text-xs font-black disabled:opacity-55"
            >
              {pwdBusy ? "提交中…" : "确认修改密码"}
            </button>
          </div>
        </form>
      )}

      {panel === "delete" && (
        <form
          onSubmit={handleDeleteAccount}
          data-account-delete-form="true"
          className="mt-3 space-y-2.5 rounded-2xl border border-[#F5C5BC] bg-[#FFF5F3] p-3.5"
        >
          <div className="text-xs font-black text-[#C23B2B]">
            ⚠️ 永久注销账号与全部记录
          </div>
          <p className="text-[11px] font-medium leading-relaxed text-[#7A4A42]">
            注销后将永久删除您的账号信息、单词复习进度、通关星级、语灵伙伴、装扮及 VIP 兑换记录且无法找回。建议先点击上方「导出学习备份」。
          </p>
          {isGuest ? (
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="请输入：确认注销"
              aria-label="注销确认文本"
              className="w-full rounded-xl border-2 border-[#F5C5BC] bg-white px-3 py-2 text-xs font-bold text-[#2C221E] outline-none focus:border-[#C23B2B]"
            />
          ) : (
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="请输入登录密码确认注销"
              aria-label="注销确认密码"
              className="w-full rounded-xl border-2 border-[#F5C5BC] bg-white px-3 py-2 text-xs font-bold text-[#2C221E] outline-none focus:border-[#C23B2B]"
            />
          )}
          {deleteError && (
            <div className="rounded-xl bg-[#FEECE9] px-3 py-1.5 text-xs font-bold text-[#C23B2B]">
              {deleteError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPanel(null)}
              className="kid-btn-secondary px-3 py-1.5 text-xs font-bold"
            >
              我再想想
            </button>
            <button
              type="submit"
              disabled={deleteBusy}
              className="rounded-xl bg-[#C23B2B] px-3.5 py-1.5 text-xs font-black text-white disabled:opacity-55"
            >
              {deleteBusy ? "注销中…" : "确认永久注销"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
