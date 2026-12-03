import { redirect } from "next/navigation";
import SpellBattleSession from "@/components/SpellBattleSession";

export default async function BossPage({
  searchParams,
}: {
  searchParams: Promise<{ stageId?: string }>;
}) {
  const sp = await searchParams;
  if (!sp.stageId) redirect("/courses");
  return <SpellBattleSession stageId={sp.stageId} size={10} boss title="👹 拼词决战" />;
}
