import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { xpProgress, BADGE_DEFS } from "@/lib/gamification";
import ProfileTabs from "@/components/ProfileTabs";

export default async function ProfilePage() {
  const user = (await getCurrentUser())!;
  const xp = xpProgress(user.xp);
  const badges = await prisma.badge.findMany({ where: { userId: user.id }, select: { code: true } });
  const earned = new Set(badges.map((b) => b.code));
  const accuracy = user.totalReviews > 0 ? Math.round((user.correctReviews / user.totalReviews) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-ink to-ink-soft p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-5xl">{user.avatar}</span>
          <div className="flex-1">
            <h1 className="text-xl font-extrabold">{user.name}</h1>
            <p className="text-xs opacity-80">{user.email}</p>
          </div>
          <span className="rounded-full bg-brand-500 px-2.5 py-1 text-sm font-bold">Lv.{user.level}</span>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-xs opacity-80">
            <span>XP {xp.into}/{xp.need}</span>
            <span>距下一级 {xp.need - xp.into}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/20">
            <div className="h-full bg-brand-400" style={{ width: `${xp.pct}%` }} />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
          <Stat label="总复习" value={user.totalReviews} />
          <Stat label="正确率" value={`${accuracy}%`} />
          <Stat label="金币" value={user.coins} />
          <Stat label="连击" value={`${user.streak}天`} />
        </div>
      </div>

      {/* 徽章墙 */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h2 className="font-bold text-ink">徽章墙（{earned.size}/{BADGE_DEFS.length}）</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {BADGE_DEFS.map((b) => {
            const got = earned.has(b.code);
            return (
              <div key={b.code} className={`flex flex-col items-center rounded-xl p-2 text-center ${got ? "bg-amber-50" : "bg-black/[0.03]"}`}>
                <span className={`text-3xl ${got ? "" : "grayscale opacity-40"}`}>{b.icon}</span>
                <span className={`mt-1 text-[10px] font-bold ${got ? "text-ink" : "text-ink-soft"}`}>{b.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <ProfileTabs />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <div className="text-lg font-black">{value}</div>
      <div className="opacity-70">{label}</div>
    </div>
  );
}
