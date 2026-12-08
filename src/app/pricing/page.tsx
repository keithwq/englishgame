import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isGuestEmail } from "@/lib/membership";
import { getSupportContact } from "@/lib/pricingConfig";
import LegalFooter from "@/components/LegalFooter";
import PricingClient from "@/components/pricing/PricingClient";

export const dynamic = "force-dynamic";

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const [{ code }, user] = await Promise.all([searchParams, getCurrentUser()]);

  let founderBatchLabel: string | null = null;
  if (user) {
    const latestRedeem = await prisma.vipRedeemLog.findFirst({
      where: { userId: user.id },
      orderBy: { redeemedAt: "desc" },
      select: { batchLabel: true },
    });
    founderBatchLabel = latestRedeem?.batchLabel ?? null;
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#14102d] via-[#19143c] to-[#0e0b22] px-4 py-6 text-white">
      <div className="mx-auto w-full max-w-md space-y-4">
        <PricingClient
          initialCode={typeof code === "string" ? code.trim() : ""}
          loggedIn={Boolean(user)}
          isGuest={Boolean(user && isGuestEmail(user.email))}
          isVip={Boolean(user?.isVip)}
          membershipExpiresAt={
            user?.membershipExpiresAt ? user.membershipExpiresAt.toISOString() : null
          }
          founderBatchLabel={founderBatchLabel}
          supportContact={getSupportContact()}
        />
        <LegalFooter variant="dark" />
      </div>
    </div>
  );
}
