import GrammarSession from "@/components/GrammarSession";

export default async function GrammarPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; size?: string }>;
}) {
  const sp = await searchParams;
  return <GrammarSession courseId={sp.courseId} size={Number(sp.size) || 10} title="✏️ 语法选择" />;
}
