import { getCurrentUser } from "@/lib/auth";
import { feedPet } from "@/lib/gamification";
import { fail, ok } from "@/lib/api";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  const res = await feedPet(user.id);
  if (!res.ok) return fail(res.reason, 400);
  return ok(res);
}
