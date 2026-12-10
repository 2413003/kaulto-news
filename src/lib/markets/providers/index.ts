import type { MarketDataProvider } from "../types";
import { fmp } from "./fmp";
import { sampleProvider } from "./sample";
import { twelveData } from "./twelvedata";

/**
 * Every vendor the page can read from, by the name used in
 * MARKET_DATA_PROVIDERS. Each entry returns its adapter, or null when its key
 * is not set. Keys are read here by name, on the server, and go nowhere else.
 */
const VENDORS: Record<string, () => MarketDataProvider | null> = {
  twelvedata: () => (process.env.TWELVE_DATA_API_KEY ? twelveData(process.env.TWELVE_DATA_API_KEY) : null),
  fmp: () => (process.env.FMP_API_KEY ? fmp(process.env.FMP_API_KEY) : null),
};

export interface ProviderSetup {
  /** off: nothing asked for. sample: made-up figures, asked for by name. live: at least one vendor is ready. */
  mode: "off" | "sample" | "live";
  providers: MarketDataProvider[];
  /** What was asked for but cannot be used, with the reason, for the server log. */
  problems: string[];
}

/**
 * Reads MARKET_DATA_PROVIDERS: a comma-separated list of vendors in order of
 * preference ("vendor-a,vendor-b"), each asked only for what those before it
 * cannot supply. Unset means the page prints no figures at all. "sample" works
 * only on its own: made-up figures are never mixed with real ones.
 */
export function providerSetup(): ProviderSetup {
  const names = (process.env.MARKET_DATA_PROVIDERS ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);

  if (names.length === 0) return { mode: "off", providers: [], problems: [] };
  if (names.length === 1 && names[0] === "sample") return { mode: "sample", providers: [sampleProvider], problems: [] };

  const providers: MarketDataProvider[] = [];
  const problems: string[] = [];
  for (const name of names) {
    if (name === "sample") {
      problems.push("sample: ignored, because sample figures are never mixed with a real vendor's");
      continue;
    }
    const vendor = VENDORS[name];
    if (!vendor) {
      problems.push(`${name}: not a vendor this site knows (known: ${Object.keys(VENDORS).join(", ") || "none"})`);
      continue;
    }
    const provider = vendor();
    if (provider) providers.push(provider);
    else problems.push(`${name}: its API key is not set`);
  }

  return { mode: providers.length > 0 ? "live" : "off", providers, problems };
}

export const KNOWN_VENDORS = Object.keys(VENDORS);
