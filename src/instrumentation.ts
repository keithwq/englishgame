import { resolveJwtSecret } from "@/lib/auth";

export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    resolveJwtSecret(process.env);
  }
}
