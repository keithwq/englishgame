import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { evaluatePronunciation } from "@/lib/asr";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  text: z.string().min(1),
  audio: z.string().min(1), // base64 PCM
  language: z.string().default("en_us"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");

  const result = await evaluatePronunciation(parsed.data.text, parsed.data.audio, parsed.data.language);
  return ok(result);
}
