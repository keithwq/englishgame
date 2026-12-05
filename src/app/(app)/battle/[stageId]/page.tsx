import BattleScreen from "@/components/battle/BattleScreen";

export default async function BattlePage({ params }: { params: Promise<{ stageId: string }> }) {
  const { stageId } = await params;
  return <BattleScreen stageId={stageId} backHref="/trials" />;
}
