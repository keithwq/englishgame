import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { BADGE_DEFS, ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { formatVipExpiryZh } from "@/lib/membership";
import { parseEquippedCosmetics, petSpeciesDef } from "@/game/content/cosmetics";
import { dedupeInscribedWords } from "@/lib/wordDedupe";
import { buildWeeklyStudyReport, shouldShowGuestBindPrompt } from "@/lib/studyReport";
import { adventureMetaFor } from "@/game/placement";
import {
  AGE_TIER_META,
  computeCampaignProgress,
  countOtherCourseClears,
  getClearedStarsForCourse,
  resolveAgeTier,
  type AgeModePref,
} from "@/game/campaign";
import { getUserWeakWords } from "@/lib/weak-words";
import PetAvatar from "@/components/game/PetAvatar";
import LegalFooter from "@/components/LegalFooter";
import ProfileChronicleClient from "@/components/profile/ProfileChronicleClient";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(todayStart.getTime() - 6 * 86400 * 1000);

  const [
    pet,
    { activeCourse, courses, unlockedIds },
    badges,
    clearedNodes,
    inscribedRows,
    inscribedCount,
    weeklySessions,
    weeklyNewWords,
    weeklyClearedWeakWords,
    weeklyReviewRows,
    latestRedeem,
  ] = await Promise.all([
    ensurePet(user.id),
    ensureActiveCourse(user.id),
    prisma.badge.findMany({ where: { userId: user.id }, select: { code: true } }),
    prisma.userNodeProgress.findMany({
      where: { userId: user.id, stars: { gt: 0 } },
      select: { nodeKey: true, courseCode: true, stars: true },
    }),
    prisma.userWordProgress.findMany({
      where: { userId: user.id, reps: { gt: 0 } },
      orderBy: [{ lastReview: "desc" }],
      take: 24,
      select: {
        everWrong: true,
        word: { select: { text: true, meaning: true, phonetic: true } },
      },
    }),
    prisma.userWordProgress.count({
      where: { userId: user.id, reps: { gt: 0 } },
    }),
    prisma.studySession.findMany({
      where: { userId: user.id, startedAt: { gte: weekStart } },
      select: {
        type: true,
        startedAt: true,
        endedAt: true,
        correct: true,
        total: true,
        minigame: true,
      },
    }),
    prisma.userWordProgress.count({
      where: { userId: user.id, reps: { gt: 0 }, createdAt: { gte: weekStart } },
    }),
    prisma.userWordProgress.count({
      where: {
        userId: user.id,
        everWrong: false,
        wrongCount: { gt: 0 },
        lastReview: { gte: weekStart },
      },
    }),
    prisma.reviewLog.findMany({
      where: { userId: user.id, reviewedAt: { gte: weekStart } },
      select: { wordId: true },
    }),
    prisma.vipRedeemLog.findFirst({
      where: { userId: user.id },
      orderBy: { redeemedAt: "desc" },
      select: { batchLabel: true },
    }),
  ]);

  const weeklyReport = buildWeeklyStudyReport({
    sessions: weeklySessions,
    todayStart,
    weeklyNewWords,
    weeklyReviewedWords: new Set(weeklyReviewRows.map((r) => r.wordId)).size,
    weeklyClearedWeakWords,
  });

  const course = activeCourse ?? courses[0];
  const courseCode = course?.code ?? "ket";
  const ageTier = resolveAgeTier(courseCode, user.ageMode);
  const weakWords = course ? await getUserWeakWords(user.id, course.id, 6) : [];

  const clearedStars = getClearedStarsForCourse(clearedNodes, courseCode);
  const otherCourseClears = countOtherCourseClears(clearedNodes, courseCode);
  const campaign = computeCampaignProgress(ageTier, clearedStars);
  const campaignPct =
    campaign.totalCount > 0 ? Math.round((campaign.clearedCount / campaign.totalCount) * 100) : 0;

  const earned = new Set(badges.map((b) => b.code));
  const isGuest = user.email.endsWith("@guest.lexipet.local");
  const showGuestBindBanner = shouldShowGuestBindPrompt({
    isGuest,
    clearedStages: clearedNodes.length,
    coins: user.coins,
  });
  const speciesDef = petSpeciesDef(pet.species);

  const switchableCourses = courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    unlocked: unlockedIds.has(c.id),
  }));

  const inscribedWords = dedupeInscribedWords(
    inscribedRows.map((r) => ({
      word: r.word.text,
      meaning: r.word.meaning,
      phonetic: r.word.phonetic,
      everWrong: r.everWrong,
    })),
  );

  return (
    <div className="space-y-4">
      {/* 游客试玩存档防丢提醒 */}
      {showGuestBindBanner && (
        <div
          data-guest-bind-banner="true"
          className="kid-card rounded-[24px] border-[#F3B352] bg-[#FFF8EA] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-black text-[#9A5B13]">
                🔒 游客试玩中 · 一键绑定账号防存档丢失
              </div>
              <p className="mt-0.5 text-xs font-medium leading-relaxed text-[#6E5D54]">
                已积累 {clearedNodes.length} 关进度与 {user.coins} 金币，清除浏览器缓存可能导致试玩记录丢失；绑定邮箱后将自动继承全部进度与语灵。
              </p>
            </div>
            <Link
              href="/register"
              className="kid-btn-primary shrink-0 px-3.5 py-2 text-xs font-black"
            >
              绑定保留存档 →
            </Link>
          </div>
        </div>
      )}

      {/* 旅人人物志主卡 */}
      <div className="kid-card rounded-[28px] p-5">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 rounded-2xl border border-[#EFE3D0] bg-[#FFF5DF] p-1">
            <PetAvatar
              species={pet.species}
              cosmetics={parseEquippedCosmetics(pet.equippedCosmetics)}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-[#B86814]">星语旅人志</div>
            <h1 className="font-game-display truncate text-xl font-black text-[#2C221E]">
              {user.name}
            </h1>
            <p className="truncate text-xs font-bold text-[#7A685E]">
              {pet.name} · {speciesDef.name} Lv.{pet.level}
            </p>
          </div>
          <Link
            href="/play?enter=play"
            className="kid-btn-primary shrink-0 px-3.5 py-2 text-xs font-black"
          >
            回庭院 →
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#F3E9D8] px-3.5 py-2 text-xs">
          {isGuest ? (
            <>
              <span className="font-bold text-[#5B493F]">🛡️ 试玩存档 · 尚未绑定邮箱</span>
              <Link href="/register" className="font-black text-[#B85D0E] hover:underline">
                绑定保存 →
              </Link>
            </>
          ) : (
            <span className="truncate font-bold text-[#5B493F]">{user.email}</span>
          )}
        </div>

        {/* 首批 VIP 会员状态与兑换直达入口 */}
        <div
          data-profile-vip-bar="true"
          className={`mt-2.5 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
            user.isVip
              ? "border-[#F3B352] bg-[#FFF6E5]"
              : "border-[#EADAC0] bg-[#FAF3E8]"
          }`}
        >
          {user.isVip ? (
            <>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 font-black text-[#9A5B13]">
                  <span>👑 VIP 权益生效中</span>
                  {latestRedeem?.batchLabel && (
                    <span className="rounded-full bg-[#FFE8B6] px-2 py-0.5 text-[10px]">
                      {latestRedeem.batchLabel}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-bold text-[#7A685E]">
                  有效期至：{formatVipExpiryZh(user.membershipExpiresAt)}
                </div>
              </div>
              <Link
                href="/pricing"
                className="shrink-0 font-black text-[#B85D0E] hover:underline"
              >
                续期/权益 →
              </Link>
            </>
          ) : (
            <>
              <span className="font-bold text-[#5B493F]">
                👑 凭首批邀请码免费领限时 VIP，畅学 11 门课程
              </span>
              <Link
                href="/pricing"
                className="shrink-0 rounded-xl bg-[#FFB84D] px-2.5 py-1 text-[11px] font-black text-[#2a1506]"
              >
                领 VIP →
              </Link>
            </>
          )}
        </div>

        <div className="mt-3">
          <div className="flex justify-between text-xs font-bold text-[#7A685E]">
            <span className="font-black text-[#2C221E]">{AGE_TIER_META[ageTier].chapterTitle}</span>
            <span>
              {campaign.currentStage ? campaign.currentStage.title : "本线主线已通关"}
            </span>
          </div>
          {otherCourseClears > 0 && (
            <div className="mt-1 text-[11px] font-bold text-[#B86814]">
              当前课程独立计算进度 · 其他课程已通关 {otherCourseClears} 关
            </div>
          )}
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EFE4D2]">
            <div
              className="h-full bg-gradient-to-r from-[#FFB84D] to-[#2BB673] transition-all"
              style={{ width: `${campaignPct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
          <Stat label="冒险进度" value={`${campaign.clearedCount}/${campaign.totalCount}`} />
          <Stat label="星语词印" value={inscribedCount} />
          <Stat label="待收服词灵" value={weakWords.length} />
          <Stat label="金币" value={user.coins} />
        </div>
      </div>

      <ProfileChronicleClient
        weeklyReport={weeklyReport}
        inscribedWords={inscribedWords}
        weakWordCount={weakWords.length}
        weakWords={weakWords.map((w) => ({
          word: w.word,
          meaning: w.meaning,
          phonetic: w.phonetic,
        }))}
        isGuest={isGuest}
        ageMode={(user.ageMode as AgeModePref) ?? "auto"}
        courses={switchableCourses}
        activeCourseId={course?.id ?? ""}
        activeCourseBadge={adventureMetaFor(courseCode).badge}
        coins={user.coins}
        isVip={user.isVip}
      >
        {/* 星语勋章墙 */}
        <div className="kid-card rounded-[24px] p-4">
          <h2 className="font-game-display font-black text-[#2C221E]">
            星语勋章墙（{earned.size}/{BADGE_DEFS.length}）
          </h2>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {BADGE_DEFS.map((b) => {
              const got = earned.has(b.code);
              return (
                <div
                  key={b.code}
                  title={b.desc}
                  className={`flex flex-col items-center rounded-2xl border p-2 text-center ${
                    got
                      ? "border-[#F3B352] bg-[#FFF6E5]"
                      : "border-[#EADAC0] bg-white opacity-70"
                  }`}
                >
                  <span className={`text-3xl ${got ? "" : "grayscale opacity-35"}`}>{b.icon}</span>
                  <span
                    className={`mt-1 text-[10px] font-bold ${
                      got ? "text-[#2C221E]" : "text-[#8B766A]"
                    }`}
                  >
                    {b.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </ProfileChronicleClient>

      <div className="pt-1 pb-2">
        <LegalFooter variant="dark" />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-[#EADAC0] bg-white py-1.5">
      <div className="text-base font-black text-[#2C221E]">{value}</div>
      <div className="text-[10px] font-bold text-[#7A685E]">{label}</div>
    </div>
  );
}
