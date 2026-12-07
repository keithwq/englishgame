export type RetryOptions = {
  maxRetries?: number;
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  onRetry?: (attempt: number, error: unknown) => void;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** 格式化 TTS 异常摘要，提取 stderr/message 并限制长度 */
export function formatTtsErrorSummary(err: unknown): string {
  const raw =
    err && typeof err === "object" && "stderr" in err && typeof (err as { stderr?: unknown }).stderr === "string"
      ? (err as { stderr: string }).stderr.trim() || (err instanceof Error ? err.message : String(err))
      : err instanceof Error
        ? err.message
        : String(err ?? "unknown error");
  return raw.replace(/\s+/g, " ").trim().slice(0, 200);
}

/** 轻量级异步退避重试包装器（默认最多重试 1 次、退避 300ms） */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  opts: RetryOptions = {},
): Promise<T> {
  const maxRetries = Math.max(0, opts.maxRetries ?? 1);
  const delayMs = Math.max(0, opts.delayMs ?? 300);
  const sleep = opts.sleep ?? defaultSleep;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        opts.onRetry?.(attempt + 1, err);
        if (delayMs > 0) {
          await sleep(delayMs);
        }
      }
    }
  }
  throw lastError;
}
