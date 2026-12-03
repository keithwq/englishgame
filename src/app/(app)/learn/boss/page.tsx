import { redirect } from "next/navigation";
import GrammarBossSession from "@/components/GrammarBossSession";

export default async function BossPage({
  searchParams,
}: {
  searchParams: Promise<{ stageId?: string }>;
}) {
  const sp = await searchParams;
  if (!sp.stageId) redirect("/courses");
  return <GrammarBossSession stageId={sp.stageId} />;
}
