import { isDay, londonDate } from "./format";
import { spec } from "./instruments";
import type { DailyClose, InstrumentId, MarketDataProvider, ProviderSource, Quote } from "./types";

export interface Limits {
  /** How long one request to a vendor may take. */
  timeoutMs: number;
  /** How long the whole job may take. Past it, whatever is still missing is left out this time. */
  deadlineMs: number;
}

/**
 * The page waits for these when its cached copy has expired, so they are
 * short: a vendor that cannot answer in a few seconds is passed over, and the
 * next refresh asks it again.
 */
export const QUOTE_LIMITS: Limits = { timeoutMs: 3000, deadlineMs: 5000 };
export const HISTORY_LIMITS: Limits = { timeoutMs: 4000, deadlineMs: 8000 };

/** No price on the page moves this much in a day; a bigger move means the two prices do not belong together. */
const MAX_DAY_MOVE = 0.35;
/** A yield is judged in percentage points: a fifth of a point is a big day, and a ratio misleads when yields are low. */
const MAX_YIELD_MOVE = 1;
/** A price stamped later than this is not from now; one older than the longest holiday closure is not current. */
const MAX_AHEAD_MS = 5 * 60 * 1000;
const MAX_AGE_MS = 10 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Why a quote cannot be printed, or null if it can. */
export function quoteProblem(quote: Quote, now: number = Date.now()): string | null {
  const item = spec(quote.id);
  const [min, max] = item.plausible;
  if (![quote.last, quote.previousClose].every(Number.isFinite)) return "is incomplete";
  if (quote.last < min || quote.last > max) return `has a price of ${quote.last}, outside ${min} to ${max}`;
  if (quote.previousClose < min || quote.previousClose > max) return `has a previous close of ${quote.previousClose}, outside ${min} to ${max}`;

  const moved =
    item.kind === "yield"
      ? Math.abs(quote.last - quote.previousClose) > MAX_YIELD_MOVE
      : Math.abs(quote.last / quote.previousClose - 1) > MAX_DAY_MOVE;
  if (moved) return `moves from ${quote.previousClose} to ${quote.last} in a day`;

  if (quote.day !== undefined) {
    if (quote.time !== undefined) return "has both a time and a day";
    if (!isDay(quote.day)) return "has no usable day";
    // A market east of London can be a calendar day ahead of it, never two.
    if (quote.day > londonDate(now + DAY_MS)) return `is dated ${quote.day}, which has not come yet`;
    if (quote.day < londonDate(now - MAX_AGE_MS)) return `is dated ${quote.day}, which is too old to print as current`;
    return null;
  }

  const time = quote.time;
  if (time === undefined || !Number.isFinite(time) || time <= 0) return "has no time";
  if (time > now + MAX_AHEAD_MS) return "is timed in the future";
  if (time < now - MAX_AGE_MS) return "is too old to print as current";
  return null;
}

/**
 * The vendors to ask for one instrument, in order. Two vendors stand in for
 * each other only if they price the same thing: where the first prices spot
 * Brent and the next a Brent future, the second is never asked, or the row
 * would change what it means whenever the first had a bad minute.
 */
export function chainFor(id: InstrumentId, providers: readonly MarketDataProvider[]): MarketDataProvider[] {
  const able = providers.filter((provider) => provider.supports(id));
  const name = able[0]?.names?.[id];
  return able.filter((provider) => provider.names?.[id] === name);
}

/** The vendors `chainFor` leaves out, said once for the server log. */
export function chainRefusals(ids: readonly InstrumentId[], providers: readonly MarketDataProvider[]): string[] {
  return ids.flatMap((id) => {
    const able = providers.filter((provider) => provider.supports(id));
    const chain = chainFor(id, providers);
    const first = able[0];
    return able
      .filter((provider) => !chain.includes(provider))
      .map(
        (provider) =>
          `${provider.key}: not used for ${id}: it prices "${provider.names?.[id] ?? spec(id).name}" and ${first.key}, asked first, prices "${first.names?.[id] ?? spec(id).name}"`,
      );
  });
}

export interface LoadedQuotes {
  quotes: Quote[];
  /** Which provider priced each instrument. */
  priced: Map<InstrumentId, MarketDataProvider>;
}

/** Vendors to credit, once each, in the order given. */
export function sourcesOf(providers: Iterable<MarketDataProvider>): ProviderSource[] {
  const seen = new Map<string, ProviderSource>();
  for (const provider of providers) if (!seen.has(provider.key)) seen.set(provider.key, provider.source);
  return [...seen.values()];
}

interface LoadOptions {
  limits?: Limits;
  /** The present moment, for judging a quote's time. */
  now?: number;
}

/**
 * Ask the vendors for quotes. Each instrument goes to the first vendor that
 * prices it and, if that fails, to the next; vendors are asked side by side,
 * each once per round for everything wanted of it. Whatever a vendor leaves
 * out is reported with the reason. Nothing here throws.
 */
export async function loadQuotes(
  providers: readonly MarketDataProvider[],
  ids: readonly InstrumentId[],
  report: (message: string) => void = () => {},
  options: LoadOptions = {},
): Promise<LoadedQuotes> {
  const limits = options.limits ?? QUOTE_LIMITS;
  const quotes: Quote[] = [];
  const priced = new Map<InstrumentId, MarketDataProvider>();
  const deadline = AbortSignal.timeout(limits.deadlineMs);

  let pending = ids.map((id) => ({ id, chain: chainFor(id, providers) })).filter((entry) => entry.chain.length > 0);

  while (pending.length > 0) {
    const batches = new Map<MarketDataProvider, typeof pending>();
    for (const entry of pending) batches.set(entry.chain[0], [...(batches.get(entry.chain[0]) ?? []), entry]);

    const missed = await Promise.all(
      [...batches].map(async ([provider, entries]) => {
        const wanted = entries.map((entry) => entry.id);
        const reasons = new Map<InstrumentId, string>();
        const got = new Set<InstrumentId>();
        try {
          deadline.throwIfAborted();
          const signal = AbortSignal.any([deadline, AbortSignal.timeout(limits.timeoutMs)]);
          const answer = await provider.quotes(wanted, signal, (id, reason) => reasons.set(id, reason));
          const now = options.now ?? Date.now();
          for (const quote of answer) {
            if (!wanted.includes(quote.id) || got.has(quote.id)) continue;
            const problem = quoteProblem(quote, now);
            if (problem) {
              reasons.set(quote.id, `the one sent ${problem}`);
              continue;
            }
            quotes.push(quote);
            priced.set(quote.id, provider);
            got.add(quote.id);
          }
          for (const id of wanted) {
            if (!got.has(id)) report(`${provider.key}: no quote for ${id}: ${reasons.get(id) ?? "not in the answer"}`);
          }
        } catch (error) {
          report(`${provider.key}: quotes failed (${wanted.join(", ")}): ${describe(error, deadline)}`);
        }
        return entries
          .filter((entry) => !got.has(entry.id))
          .map((entry) => ({ id: entry.id, chain: entry.chain.slice(1) }))
          .filter((entry) => entry.chain.length > 0);
      }),
    );
    pending = missed.flat();
  }

  return { quotes, priced };
}

export interface LoadedHistories {
  histories: Partial<Record<InstrumentId, DailyClose[]>>;
  /** Which vendor supplied each instrument's closes. */
  suppliers: Map<InstrumentId, MarketDataProvider>;
  /** Instruments every vendor flatly refused (not on the plan, unknown symbol): asking again soon will not help. */
  refused: Set<InstrumentId>;
}

export interface HistoryRequest {
  id: InstrumentId;
  /** The first day wanted, YYYY-MM-DD. */
  from: string;
}

interface HistoryEntry {
  request: HistoryRequest;
  chain: MarketDataProvider[];
  /** Whether every vendor tried so far refused outright. */
  refused: boolean;
}

/** "HTTP 403": the vendor will not serve this, however often it is asked. Too many requests, or too slow, is another matter. */
function isRefusal(error: unknown): boolean {
  const status = error instanceof Error ? /^HTTP (4\d\d)$/.exec(error.message)?.[1] : undefined;
  return status !== undefined && status !== "408" && status !== "429";
}

/**
 * Daily closes for each instrument from its own start date. Each instrument is
 * asked of the first vendor that prices it and handed to the next the moment
 * that fails. Requests to one vendor run one at a time, so a burst of history
 * calls does not trip a per-minute limit; different vendors run side by side.
 * A vendor that has timed out once is not waited for again where another can
 * supply the instrument. Nothing here throws: an instrument nobody could
 * supply is simply absent.
 */
export async function loadHistories(
  providers: readonly MarketDataProvider[],
  wanted: readonly HistoryRequest[],
  report: (message: string) => void = () => {},
  limits: Limits = HISTORY_LIMITS,
): Promise<LoadedHistories> {
  const histories: LoadedHistories["histories"] = {};
  const suppliers = new Map<InstrumentId, MarketDataProvider>();
  const refused = new Set<InstrumentId>();
  const unasked: InstrumentId[] = [];
  const deadline = AbortSignal.timeout(limits.deadlineMs);

  const queues = new Map<MarketDataProvider, HistoryEntry[]>();
  const working = new Map<MarketDataProvider, Promise<void>>();
  const slow = new Set<MarketDataProvider>();

  const enqueue = (entry: HistoryEntry) => {
    const [provider] = entry.chain;
    if (!provider) {
      if (entry.refused) refused.add(entry.request.id);
      return;
    }
    queues.set(provider, [...(queues.get(provider) ?? []), entry]);
    if (!working.has(provider)) working.set(provider, work(provider));
  };

  async function work(provider: MarketDataProvider): Promise<void> {
    for (let entry = queues.get(provider)?.shift(); entry; entry = queues.get(provider)?.shift()) {
      const { request, chain } = entry;
      const rest = chain.slice(1);
      if (deadline.aborted) {
        unasked.push(request.id);
        continue;
      }
      // Once a vendor has kept the page waiting, anything another vendor can supply goes straight there.
      if (slow.has(provider) && rest.length > 0) {
        enqueue({ request, chain: rest, refused: false });
        continue;
      }
      try {
        const [min, max] = spec(request.id).plausible;
        const signal = AbortSignal.any([deadline, AbortSignal.timeout(limits.timeoutMs)]);
        const closes = (await provider.history(request.id, request.from, signal)).filter(
          (point) => point.close >= min && point.close <= max,
        );
        if (closes.length === 0) throw new Error("no usable closes returned");
        histories[request.id] = closes;
        suppliers.set(request.id, provider);
      } catch (error) {
        if (deadline.aborted) {
          unasked.push(request.id);
          continue;
        }
        if (isTimeout(error)) slow.add(provider);
        report(`${provider.key}: history for ${request.id} failed: ${describe(error, deadline)}`);
        enqueue({ request, chain: rest, refused: entry.refused && isRefusal(error) });
      }
    }
    working.delete(provider);
  }

  for (const request of wanted) {
    const chain = chainFor(request.id, providers);
    if (chain.length > 0) enqueue({ request, chain, refused: true });
  }
  // A failure can start a vendor that had already finished, so wait until none is working.
  while (working.size > 0) await Promise.all([...working.values()]);

  if (unasked.length > 0) report(`history not fetched in time for ${[...new Set(unasked)].join(", ")}: the time allowed ran out`);

  return { histories, suppliers, refused };
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}

function describe(error: unknown, deadline: AbortSignal): string {
  if (deadline.aborted) return "the time allowed ran out";
  if (isTimeout(error)) return "timed out";
  return error instanceof Error ? error.message : String(error);
}
