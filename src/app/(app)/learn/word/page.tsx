import SpellBattleSession from "@/components/SpellBattleSession";

export default async function LearnWordPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; stageId?: string; size?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div>
      <SpellBattleSession
        courseId={sp.courseId}
        stageId={sp.stageId}
        size={Number(sp.size) || 10}
        title="⚔️ 拼词闯关"
      />
    </div>
  );
}
