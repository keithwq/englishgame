import WordSession from "@/components/WordSession";

export default async function ListenPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; size?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div>
      <WordSession
        courseId={sp.courseId}
        size={Number(sp.size) || 10}
        questionType="listen"
        title="🎧 听力训练"
      />
    </div>
  );
}
