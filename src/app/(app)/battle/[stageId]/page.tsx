import BattleScreen from "@/components/battle/BattleScreen";

export default async function BattlePage({ params }: { params: Promise<{ stageId: string }> }) {
  const { stageId } = await params;
  return (
    <div className="pb-4">
      <BattleScreen stageId={stageId} />
    </div>
  );
}