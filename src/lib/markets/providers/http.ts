/**
 * Requests for the vendor adapters. The errors thrown here say what failed in
 * fixed words and never quote the request: for some vendors the address or a
 * header holds the key, and the runtime's own error messages can repeat them.
 */
async function request(url: URL, headers: Record<string, string>, signal: AbortSignal): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { headers, signal });
  } catch (error) {
    // Timeouts and aborts pass through as they are: the caller tells them apart by name.
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) throw error;
    const code = (error as { cause?: { code?: unknown } } | null)?.cause?.code;
    throw new Error(`request failed${typeof code === "string" ? ` (${code})` : ""}`);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

/** One GET that returns JSON. */
export async function getJson(url: URL, headers: Record<string, string>, signal: AbortSignal): Promise<unknown> {
  const response = await request(url, { Accept: "application/json", ...headers }, signal);
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) throw error;
    throw new Error("the answer is not JSON");
  }
}

/** One GET that returns text: the official feeds publish XML. */
export async function getText(url: URL, signal: AbortSignal): Promise<string> {
  const response = await request(url, { Accept: "application/xml, text/xml;q=0.9, */*;q=0.1" }, signal);
  return response.text();
}

/**
 * One download shared by everyone who asks for the same thing within `ttlMs`.
 * The official feeds change once a day and are public servers: the page may
 * refresh every minute, but they are read only this often. The download has
 * its own time limit and belongs to no single caller, so one caller giving up
 * does not spoil it for the rest; a failed download is forgotten at once.
 */
export function shared<T>(
  ttlMs: number,
  timeoutMs: number,
  load: (key: string, signal: AbortSignal) => Promise<T>,
): (key: string, signal: AbortSignal) => Promise<T> {
  const held = new Map<string, { at: number; value: Promise<T> }>();

  return (key, signal) => {
    const now = Date.now();
    for (const [name, entry] of held) if (now - entry.at > ttlMs) held.delete(name);

    let entry = held.get(key);
    if (!entry) {
      const made = { at: now, value: load(key, AbortSignal.timeout(timeoutMs)) };
      made.value.catch(() => {
        if (held.get(key) === made) held.delete(key);
      });
      held.set(key, made);
      entry = made;
    }

    const { value } = entry;
    return new Promise<T>((resolve, reject) => {
      const stop = () => reject(signal.reason);
      if (signal.aborted) return stop();
      signal.addEventListener("abort", stop, { once: true });
      value.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
    });
  };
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
