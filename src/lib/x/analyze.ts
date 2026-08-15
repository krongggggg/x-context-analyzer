/**
 * Shared analysis helpers. Post fetch + analysis now live in x-search.ts
 * (Responses API + x_search + vision). This module keeps prompt helpers
 * and availability checks used by the pipeline/UI.
 */
import { isXaiAvailable } from "./credentials.server";

export const MAX_PROMPT_CHARS = 2000;

export function normalizePrompt(raw: string | undefined | null): string | null {
  if (raw == null) return null;
  const trimmed = String(raw).trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  if (trimmed.length > MAX_PROMPT_CHARS) {
    return trimmed.slice(0, MAX_PROMPT_CHARS);
  }
  return trimmed;
}

export function isGrokAvailable(): boolean {
  return isXaiAvailable();
}
