import { redirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<{ stageId?: string }> }) {
  const sp = await searchParams;
  redirect(sp.stageId ? `/battle/${sp.stageId}` : "/camp");
}