export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col px-6 pt-safe pb-10">
      <div className="mx-auto mt-12 w-full max-w-sm">{children}</div>
    </main>
  );
}
