import { withBasePath } from "@/lib/basePath";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col justify-center overflow-hidden bg-[#0a081c] px-5 py-8 pt-safe pb-safe text-white select-none">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: `url('${withBasePath("/game-art/bg-camp-night.png")}')` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070618]/85 via-[#0e0b24]/55 to-[#070618]/95" />
      <div className="relative z-10 mx-auto w-full max-w-sm">{children}</div>
    </main>
  );
}
