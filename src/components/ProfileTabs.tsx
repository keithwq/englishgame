"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import WordList from "@/components/WordList";

type Tab = "words" | "wrong" | "favorite" | "import" | "backup";

export default function ProfileTabs({
  hideLogout = false,
  courseId,
  weakWordCount = 0,
}: { hideLogout?: boolean; courseId?: string; weakWordCount?: number } = {}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("words");

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: "words", label: "全部", icon: "📖" },
    { key: "wrong", label: "待收服", icon: "🟠" },
    { key: "favorite", label: "收藏", icon: "⭐" },
    { key: "import", label: "导入", icon: "📥" },
    { key: "backup", label: "备份", icon: "☁️" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition ${
              tab === t.key
                ? "bg-[#FFB84D] text-white font-black shadow-xs"
                : "bg-[#F3E9D8] text-[#5B493F]"
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === "wrong" && weakWordCount > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#F5C5BC] bg-[#FFF0ED] px-3.5 py-2.5">
          <span className="text-xs font-bold text-[#8B534B]">
            当前有 {weakWordCount} 个薄弱词待消错
          </span>
          <Link
            href="/play?enter=revenge"
            className="shrink-0 rounded-xl bg-[#E14B3C] px-3 py-1.5 text-xs font-black text-white active:scale-95"
          >
            ⚔️ 立即特训这 {weakWordCount} 个弱词 →
          </Link>
        </div>
      )}

      {(tab === "words" || tab === "wrong" || tab === "favorite") && (
        <WordList
          filter={tab === "words" ? "all" : tab}
          courseId={tab === "words" ? courseId : undefined}
        />
      )}

      {tab === "import" && <ImportPanel />}
      {tab === "backup" && <BackupPanel />}

      {!hideLogout && (
        <button
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" });
            router.push("/login");
            router.refresh();
          }}
          className="w-full rounded-2xl bg-[#FEECE9] py-3 font-bold text-[#C23B2B] active:scale-95"
        >
          退出登录
        </button>
      )}
    </div>
  );
}

function ImportPanel() {
  const [name, setName] = useState("");
  const [content, setContent] = useState("apple,苹果\nbanana,香蕉\ncat,猫");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setMsg("");
    const r = await fetch("/api/words/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name || "我的单词本", content }),
    });
    const j = await r.json();
    setLoading(false);
    if (j.ok) setMsg(`✅ 导入成功，共 ${j.data.count} 个单词`);
    else setMsg("❌ " + (j.error || "失败"));
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#EADAC0] bg-white p-4">
      <div>
        <label className="mb-1 block text-xs font-extrabold text-[#5B493F]">词书名称</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="我的单词本"
          className="w-full rounded-xl border-2 border-[#E2D2B8] bg-[#FFFBF2] px-3 py-2 text-sm font-bold text-[#2C221E] outline-none focus:border-[#F3B352]"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-extrabold text-[#5B493F]">单词内容（每行：单词,释义）</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          className="w-full rounded-xl border-2 border-[#E2D2B8] bg-[#FFFBF2] px-3 py-2 font-mono text-sm text-[#2C221E] outline-none focus:border-[#F3B352]"
        />
        <p className="mt-1 text-xs text-[#8B766A]">
          {`支持 CSV（单词,释义）、TXT（单词 - 释义）、JSON（[{"text":"","meaning":""}]）`}
        </p>
      </div>
      <button onClick={submit} disabled={loading} className="kid-btn-primary w-full py-2.5 text-sm font-black disabled:opacity-60">
        {loading ? "导入中…" : "导入词书"}
      </button>
      {msg && <div className="rounded-xl bg-[#F3E9D8] px-3 py-2 text-xs font-bold text-[#2C221E]">{msg}</div>}
    </div>
  );
}

function BackupPanel() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  async function exportData() {
    setMsg("导出中…");
    const r = await fetch("/api/data/export");
    const j = await r.json();
    const blob = new Blob([JSON.stringify(j.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `语宠闯关-备份-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg("✅ 已导出备份文件");
  }

  async function importData(file: File) {
    setMsg("导入中…");
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      const r = await fetch("/api/data/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const j = await r.json();
      if (j.ok) {
        setMsg(`✅ 恢复进度 ${j.data.importedProgress} 条，词书 ${j.data.importedBooks} 本`);
        router.refresh();
      } else setMsg("❌ " + (j.error || "失败"));
    } catch {
      setMsg("❌ 文件格式错误，请选择导出的 JSON 备份");
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#EADAC0] bg-white p-4">
      <p className="text-xs font-medium text-[#7A685E]">导出所有冒险进度、收藏与自建词书为 JSON 文件。</p>
      <button onClick={exportData} className="kid-btn-primary w-full py-2.5 text-sm font-black">⬇️ 导出备份</button>
      <button onClick={() => fileRef.current?.click()} className="kid-btn-secondary w-full py-2.5 text-sm font-black">⬆️ 导入备份</button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ""; }} />
      {msg && <div className="rounded-xl bg-[#F3E9D8] px-3 py-2 text-xs font-bold text-[#2C221E]">{msg}</div>}
    </div>
  );
}
