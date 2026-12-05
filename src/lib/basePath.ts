export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

/** 为静态资源或接口路径自动补齐子路径前缀（如 `/eg`），保持根路径与子路径双重兼容 */
export function withBasePath(path: string): string {
  if (!BASE_PATH || !path.startsWith("/")) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path;
  return `${BASE_PATH}${path}`;
}
