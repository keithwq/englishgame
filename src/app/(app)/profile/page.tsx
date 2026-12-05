import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { BADGE_DEFS, ensureActiveCourse, ensurePet, xpProgress } from "@/lib/gamification";
import { parseEquippedCosmetics } from "@/game/content/cosmetics";
import { adventureMetaFor } from "@/game/placement";
import type { AgeModePref } from "@/game/content/adventure";
import PetAvatar from "@/components/game/PetAvatar";
import ProfileTabs from "@/components/ProfileTabs";
import ProfileSettingsCard from "@/components/profile/ProfileSettingsCard";

export default async function ProfilePage() {
  const user = (await getCurrentUser())!;
  const xp = xpProgress(user.xp);
  const [pet, { activeCourse, courses, unlockedIds }, badges] = await Promise.all([
    ensurePet(user.id),
    ensureActiveCourse(user.id),
    prisma.badge.findMany({ where: { userId: user.id }, select: { code: true } }),
  ]);

  const earned = new Set(badges.map((b) => b.code));
  const accuracy =
    user.totalReviews > 0 ? Math.round((user.correctReviews / user.totalReviews) * 100) : 0;
  const course = activeCourse ?? courses[0];

  const switchableCourses = courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    unlocked: unlockedIds.has(c.id),
  }));

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-orange-500 to-amber-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 rounded-2xl bg-white/20 p-1 backdrop-blur-xs">
            <PetAvatar
              species={pet.species}
              cosmetics={parseEquippedCosmetics(pet.equippedCosmetics)}
            />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-black">{user.name}</h1>
            <p className="text-xs opacity-90">{user.email}</p>
          </div>
          <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-black">
            Lv.{user.level}
          </span>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-xs opacity-90">
            <span>XP {xp.into}/{xp.need}</span>
            <span>距下一级 {xp.need - xp.into}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/15">
            <div className="h-full bg-white" style={{ width: `${xp.pct}%` }} />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
          <Stat label="总复习" value={user.totalReviews} />
          <Stat label="正确率" value={`${accuracy}%`} />
          <Stat label="金币" value={user.coins} />
          <Stat label="连击" value={`${user.streak}天`} />
        </div>
      </div>

      {/* 年龄风格与教材设置 */}
      <ProfileSettingsCard
        ageMode={(user.ageMode as AgeModePref) ?? "auto"}
        courses={switchableCourses}
        activeCourseId={course?.id ?? ""}
        activeCourseBadge={adventureMetaFor(course?.code ?? "ket").badge}
        coins={user.coins}
        isVip={user.membershipTier === "vip"}
      />

      {/* 徽章墙 */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <h2 className="font-black text-slate-900">徽章墙（{earned.size}/{BADGE_DEFS.length}）</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {BADGE_DEFS.map((b) => {
            const got = earned.has(b.code);
            return (
              <div
                key={b.code}
                className={`flex flex-col items-center rounded-xl p-2 text-center ${
                  got ? "bg-amber-50" : "bg-black/[0.03]"
                }`}
              >
                <span className={`text-3xl ${got ? "" : "grayscale opacity-40"}`}>{b.icon}</span>
                <span className={`mt-1 text-[10px] font-bold ${got ? "text-slate-900" : "text-slate-400"}`}>
                  {b.name}
                </span>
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
      <div className="opacity-85">{label}</div>
    </div>
  );
}
