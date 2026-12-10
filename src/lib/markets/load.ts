import { spec } from "./instruments";
import type { DailyClose, InstrumentId, MarketDataProvider, ProviderSource, Quote } from "./types";

/** How long one provider may take to answer before the page goes on without it. */
const TIMEOUT_MS = 6000;

/** How long all the daily closes together may take. Past it, whatever is still missing is left out this time. */
const HISTORY_DEADLINE_MS = 20000;

/** No instrument on the page moves this much in a day; a bigger move means the two prices do not belong together. */
const MAX_DAY_MOVE = 0.35;

/** Why a quote cannot be printed, or null if it can. */
export function quoteProblem(quote: Quote): string | null {
  const [min, max] = spec(quote.id).plausible;
  if (![quote.last, quote.previousClose, quote.time].every(Number.isFinite)) return "is incomplete";
  if (quote.last < min || quote.last > max) return `price ${quote.last} is outside ${min} to ${max}`;
  if (quote.previousClose < min || quote.previousClose > max) return `previous close ${quote.previousClose} is outside ${min} to ${max}`;
  if (Math.abs(quote.last / quote.previousClose - 1) > MAX_DAY_MOVE) return `moves from ${quote.previousClose} to ${quote.last} in a day`;
  if (quote.time <= 0) return "has no time";
  return null;
}

export interface LoadedQuotes {
  quotes: Quote[];
  /** Which provider priced each instrument. */
  priced: Map<InstrumentId, MarketDataProvider>;
}

/** Vendors to credit, once each, in the order they were asked. */
export function sourcesOf(providers: Iterable<MarketDataProvider>): ProviderSource[] {
  const seen = new Map<string, ProviderSource>();
  for (const provider of providers) if (!seen.has(provider.key)) seen.set(provider.key, provider.source);
  return [...seen.values()];
}

/**
 * Ask the providers for quotes, in order: the first prices everything it
 * supports, the next is asked only for what is still missing, and so on. A
 * provider that fails or times out simply leaves its instruments to the next;
 * nothing here throws.
 */
export async function loadQuotes(
  providers: readonly MarketDataProvider[],
  ids: readonly InstrumentId[],
  report: (message: string) => void = () => {},
): Promise<LoadedQuotes> {
  const quotes: Quote[] = [];
  const priced = new Map<InstrumentId, MarketDataProvider>();

  for (const provider of providers) {
    const wanted = ids.filter((id) => !priced.has(id) && provider.supports(id));
    if (wanted.length === 0) continue;
    try {
      const answer = await provider.quotes(wanted, AbortSignal.timeout(TIMEOUT_MS));
      for (const quote of answer) {
        if (!wanted.includes(quote.id) || priced.has(quote.id)) continue;
        const problem = quoteProblem(quote);
        if (problem) {
          report(`${provider.key}: quote for ${quote.id} ${problem}; not shown`);
          continue;
        }
        quotes.push(quote);
        priced.set(quote.id, provider);
      }
    } catch (error) {
      report(`${provider.key}: quotes failed: ${describe(error)}`);
    }
  }

  return { quotes, priced };
}

export interface LoadedHistories {
  histories: Partial<Record<InstrumentId, DailyClose[]>>;
  used: MarketDataProvider[];
}

type HistoryRequest = { id: InstrumentId; from: string };

/**
 * Daily closes for each instrument from its own start date. Each instrument is
 * asked of the first provider that supports it and falls to the next on
 * failure. Requests to one provider run one at a time, so a burst of history
 * calls does not trip a per-minute limit; different providers run side by side.
 * Nothing here throws: an instrument nobody could supply is simply absent.
 */
export async function loadHistories(
  providers: readonly MarketDataProvider[],
  wanted: readonly HistoryRequest[],
  report: (message: string) => void = () => {},
): Promise<LoadedHistories> {
  const histories: LoadedHistories["histories"] = {};
  const used = new Set<MarketDataProvider>();
  // A vendor that hangs on every call must not hold the page for a timeout per instrument.
  const deadline = AbortSignal.timeout(HISTORY_DEADLINE_MS);

  // Each request carries the providers still to try for it.
  let pending = wanted.map((request) => ({ request, chain: providers.filter((provider) => provider.supports(request.id)) }));

  while (pending.length > 0) {
    const queues = new Map<MarketDataProvider, typeof pending>();
    for (const entry of pending) {
      const [provider] = entry.chain;
      if (provider) queues.set(provider, [...(queues.get(provider) ?? []), entry]);
    }

    const missed = await Promise.all(
      [...queues].map(async ([provider, entries]) => {
        const failed: typeof pending = [];
        for (const { request, chain } of entries) {
          try {
            const [min, max] = spec(request.id).plausible;
            deadline.throwIfAborted();
            const signal = AbortSignal.any([deadline, AbortSignal.timeout(TIMEOUT_MS)]);
            const closes = (await provider.history(request.id, request.from, signal)).filter(
              (point) => point.close >= min && point.close <= max,
            );
            if (closes.length === 0) throw new Error("no usable closes returned");
            histories[request.id] = closes;
            used.add(provider);
          } catch (error) {
            report(`${provider.key}: history for ${request.id} failed: ${describe(error)}`);
            failed.push({ request, chain: chain.slice(1) });
          }
        }
        return failed;
      }),
    );
    pending = missed.flat();
  }

  return { histories, used: providers.filter((provider) => used.has(provider)) };
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "timed out" : error.message;
  return String(error);
}
