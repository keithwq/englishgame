"use client";

import { BASE_PATH, withBasePath } from "@/lib/basePath";

let patched = false;

function ensurePatchedFetch() {
  if (patched || typeof window === "undefined" || !BASE_PATH) return;
  patched = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === "string" && input.startsWith("/api/")) {
      return origFetch(withBasePath(input), init);
    }
    return origFetch(input, init);
  };
}

ensurePatchedFetch();

export default function BasePathFetchPatch() {
  ensurePatchedFetch();
  return null;
}
