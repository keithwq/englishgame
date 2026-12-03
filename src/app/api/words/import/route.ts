import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";

type ParsedWord = { text: string; meaning: string };

function parseWords(content: string, format?: string): ParsedWord[] {
  const fmt = (format ?? "").toLowerCase();
  if (fmt === "json" || content.trim().startsWith("[")) {
    try {
      const arr = JSON.parse(content);
      if (Array.isArray(arr)) {
        return arr
          .map((x) => ({ text: String(x.text ?? "").trim(), meaning: String(x.meaning ?? x.definition ?? "").trim() }))
          .filter((w) => w.text && w.meaning);
      }
    } catch {
      /* fall through */
    }
  }
  const out: ParsedWord[] = [];
  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    let parts: string[] = [];
    if (t.includes("\t")) parts = t.split("\t");
    else if (t.includes(",")) parts = t.split(",");
    else if (t.includes(" - ")) parts = t.split(" - ");
    else parts = t.split(/\s+/);
    const text = parts[0]?.trim();
    const meaning = parts.slice(1).join(" ").trim();
    if (text && meaning) out.push({ text, meaning });
  }
  return out;
}

const schema = z.object({
  name: z.string().min(1).max(40),
  content: z.string().min(1),
  format: z.string().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const words = parseWords(parsed.data.content, parsed.data.format);
  if (words.length === 0) return fail("未能解析出任何单词，请检查格式（每行：单词,释义）");

  const book = await prisma.customWordBook.create({
    data: { userId: user.id, name: parsed.data.name, words: words as unknown as object },
  });
  return ok({ bookId: book.id, name: book.name, count: words.length, sample: words.slice(0, 3) });
}
