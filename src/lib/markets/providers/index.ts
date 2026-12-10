import type { MarketDataProvider } from "../types";
import { ecb } from "./ecb";
import { fmp } from "./fmp";
import { sampleProvider } from "./sample";
import { treasury } from "./treasury";
import { twelveData } from "./twelvedata";

/**
 * Every source the page can read from, by the name used in
 * MARKET_DATA_PROVIDERS. The two official feeds need no key. The commercial
 * vendors each read theirs from the environment by name, on the server; it is
 * sent to the vendor in a header and goes nowhere else.
 */
const VENDORS: Record<string, { key?: string; make: (key: string) => MarketDataProvider }> = {
  treasury: { make: treasury },
  ecb: { make: ecb },
  twelvedata: { key: "TWELVE_DATA_API_KEY", make: twelveData },
  fmp: { key: "FMP_API_KEY", make: fmp },
};

/**
 * One adapter per vendor and key for the life of the server: an adapter keeps
 * what it has learnt (a symbol's identity, a feed already downloaded), which a
 * fresh one on every refresh would throw away.
 */
const made = new Map<string, MarketDataProvider>();

/** A key as a vendor issues it: visible ASCII, no spaces. Anything else is a paste gone wrong, and is never used or logged. */
const KEY_SHAPE = /^[\x21-\x7e]+$/;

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
  for (const name of new Set(names)) {
    if (name === "sample") {
      problems.push("sample: ignored, because sample figures are never mixed with a real vendor's");
      continue;
    }
    const vendor = VENDORS[name];
    if (!vendor) {
      problems.push(`${name}: not a vendor this site knows (known: ${Object.keys(VENDORS).join(", ")})`);
      continue;
    }
    const key = vendor.key ? (process.env[vendor.key] ?? "").trim() : "";
    if (vendor.key && !key) {
      problems.push(`${name}: ${vendor.key} is not set`);
      continue;
    }
    if (vendor.key && !KEY_SHAPE.test(key)) {
      problems.push(`${name}: ${vendor.key} holds something that is not an API key (it has spaces, line breaks or other characters no key has)`);
      continue;
    }
    const id = `${name}:${key}`;
    if (!made.has(id)) made.set(id, vendor.make(key));
    providers.push(made.get(id)!);
  }

  return { mode: providers.length > 0 ? "live" : "off", providers, problems };
}

export const KNOWN_VENDORS = Object.keys(VENDORS);
