/**
 * One GET that returns JSON, for the vendor adapters. The error it throws
 * carries the status and nothing else: never the address, which for some
 * vendors holds the key.
 */
export async function getJson(url: URL, headers: Record<string, string>, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: "application/json", ...headers }, signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A number, or a string that holds one ("148.85001"); anything else is NaN. */
export function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return Number.NaN;
}

/** "2026-03-12" from "2026-03-12" or "2026-03-12 16:00:00"; null when the text does not start with a date. */
export function toDate(value: unknown): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
}
