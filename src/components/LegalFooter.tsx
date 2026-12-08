import Link from "next/link";

export default function LegalFooter({
  variant = "dark",
}: {
  variant?: "dark" | "light";
}) {
  const icpRecord = process.env.NEXT_PUBLIC_ICP_RECORD?.trim();
  const isLight = variant === "light";

  return (
    <footer
      data-legal-footer="true"
      className={`text-center text-[11px] leading-relaxed ${
        isLight ? "text-[#7A685E]" : "text-amber-100/65"
      }`}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
        <Link
          href="/legal/terms"
          className={isLight ? "hover:text-[#2C221E] underline-offset-2 hover:underline" : "hover:text-amber-100 underline-offset-2 hover:underline"}
        >
          用户协议
        </Link>
        <span>·</span>
        <Link
          href="/legal/privacy"
          className={isLight ? "hover:text-[#2C221E] underline-offset-2 hover:underline" : "hover:text-amber-100 underline-offset-2 hover:underline"}
        >
          隐私政策
        </Link>
        <span>·</span>
        <Link
          href="/legal/children-privacy"
          className={isLight ? "hover:text-[#2C221E] underline-offset-2 hover:underline" : "hover:text-amber-100 underline-offset-2 hover:underline"}
        >
          儿童个人信息保护说明
        </Link>
      </div>
      {icpRecord && (
        <div className="mt-1">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:underline"
          >
            {icpRecord}
          </a>
        </div>
      )}
    </footer>
  );
}
