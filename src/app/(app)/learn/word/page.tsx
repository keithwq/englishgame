import WordSession from "@/components/WordSession";

export default async function LearnWordPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; stageId?: string; size?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div>
      <WordSession
        courseId={sp.courseId}
        stageId={sp.stageId}
        size={Number(sp.size) || 10}
        title="📖 单词闯关"
      />
    </div>
  );
}
