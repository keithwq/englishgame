import Link from "next/link";
import LegalFooter from "@/components/LegalFooter";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#14102d] via-[#19143c] to-[#0e0b22] px-4 py-6 text-white">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <div className="flex items-center justify-between text-xs font-bold">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-amber-100 hover:bg-white/15"
          >
            ← 返回首页
          </Link>
          <div className="flex items-center gap-2 text-amber-100/80">
            <Link href="/legal/terms" className="hover:text-white">
              用户协议
            </Link>
            <span>·</span>
            <Link href="/legal/privacy" className="hover:text-white">
              隐私政策
            </Link>
            <span>·</span>
            <Link href="/legal/children-privacy" className="hover:text-white">
              儿童隐私保护
            </Link>
          </div>
        </div>
        <main className="kid-card rounded-[28px] p-6 text-[#2C221E]">{children}</main>
        <LegalFooter variant="dark" />
      </div>
    </div>
  );
}
