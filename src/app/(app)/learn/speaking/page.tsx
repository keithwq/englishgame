import SpeakingSession from "@/components/SpeakingSession";

export default async function SpeakingPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  const sp = await searchParams;
  return <SpeakingSession courseId={sp.courseId} />;
}
