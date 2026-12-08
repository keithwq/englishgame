import { getCurrentUser } from "@/lib/auth";
import { isGuestEmail } from "@/lib/membership";
import AuthForm from "@/components/auth-form";

function normalizeNextPath(raw: string | undefined): string | undefined {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return undefined;
  return raw;
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const isGuestUpgrade = Boolean(user && isGuestEmail(user.email));
  return (
    <AuthForm
      mode="register"
      nextPath={normalizeNextPath(next)}
      isGuestUpgrade={isGuestUpgrade}
    />
  );
}
