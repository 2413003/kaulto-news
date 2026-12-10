import type { Instrument, MarketsChart } from "./types";

/** Illustrative market data. Replace with a live feed; the components only need this shape. */
export const instruments: readonly Instrument[] = [
  { id: "spx", name: "S&P 500", value: "6,842.31", changePct: 0.42, series: [6790, 6788, 6795, 6801, 6798, 6806, 6812, 6809, 6815, 6821, 6818, 6826, 6830, 6827, 6833, 6838, 6835, 6840, 6844, 6842] },
  { id: "ndx", name: "Nasdaq 100", value: "24,918.60", changePct: 0.71, series: [24690, 24702, 24695, 24720, 24741, 24735, 24760, 24778, 24770, 24795, 24812, 24806, 24830, 24851, 24845, 24870, 24889, 24880, 24905, 24919] },
  { id: "ftse", name: "FTSE 100", value: "9,214.05", changePct: -0.18, series: [9236, 9240, 9233, 9238, 9230, 9226, 9231, 9224, 9220, 9225, 9218, 9221, 9215, 9219, 9212, 9216, 9210, 9213, 9211, 9214] },
  { id: "sxxp", name: "Stoxx 600", value: "571.42", changePct: 0.26, series: [569.6, 569.9, 569.7, 570.1, 570.0, 570.4, 570.2, 570.6, 570.5, 570.9, 570.7, 571.0, 570.9, 571.2, 571.0, 571.3, 571.2, 571.5, 571.3, 571.4] },
  { id: "nky", name: "Nikkei 225", value: "46,380.12", changePct: 1.04, series: [45890, 45920, 45905, 45960, 46010, 45990, 46050, 46090, 46070, 46130, 46170, 46150, 46210, 46250, 46230, 46290, 46330, 46310, 46360, 46380] },
  { id: "hsi", name: "Hang Seng", value: "25,610.44", changePct: -0.52, series: [25760, 25745, 25752, 25730, 25738, 25715, 25722, 25700, 25708, 25685, 25692, 25670, 25678, 25655, 25662, 25640, 25648, 25625, 25632, 25610] },
  { id: "us10y", name: "US 10-year", value: "4.18%", changePct: -0.71, changeText: "−3 bp", series: [4.22, 4.22, 4.21, 4.22, 4.21, 4.21, 4.2, 4.21, 4.2, 4.2, 4.19, 4.2, 4.19, 4.19, 4.18, 4.19, 4.18, 4.19, 4.18, 4.18] },
  { id: "eurusd", name: "EUR/USD", value: "1.1642", changePct: 0.12, series: [1.1626, 1.1628, 1.1627, 1.163, 1.1629, 1.1632, 1.1631, 1.1634, 1.1633, 1.1636, 1.1635, 1.1638, 1.1637, 1.1639, 1.1638, 1.1641, 1.164, 1.1643, 1.1641, 1.1642] },
  { id: "usdjpy", name: "USD/JPY", value: "148.36", changePct: -0.31, series: [148.84, 148.8, 148.82, 148.76, 148.78, 148.71, 148.73, 148.66, 148.68, 148.61, 148.63, 148.56, 148.58, 148.51, 148.53, 148.46, 148.48, 148.41, 148.39, 148.36] },
  { id: "brent", name: "Brent crude", value: "$68.40", changePct: -0.84, series: [69.0, 68.95, 68.98, 68.9, 68.92, 68.84, 68.86, 68.78, 68.8, 68.72, 68.74, 68.66, 68.68, 68.6, 68.62, 68.54, 68.5, 68.46, 68.43, 68.4] },
  { id: "gold", name: "Gold", value: "$3,912.50", changePct: 0.63, series: [3887, 3889, 3888, 3892, 3891, 3895, 3894, 3898, 3897, 3901, 3900, 3904, 3903, 3906, 3905, 3909, 3908, 3911, 3910, 3912] },
  { id: "copper", name: "Copper", value: "$10,480", changePct: 1.12, series: [10362, 10370, 10366, 10381, 10390, 10386, 10401, 10410, 10406, 10421, 10430, 10426, 10441, 10450, 10446, 10461, 10470, 10466, 10476, 10480] },
  { id: "btc", name: "Bitcoin", value: "$104,250", changePct: 2.1, series: [102100, 102260, 102180, 102420, 102600, 102510, 102760, 102950, 102860, 103100, 103290, 103200, 103440, 103630, 103540, 103790, 103980, 103890, 104120, 104250] },
];

export const marketsChart: MarketsChart = {
  title: "Global equities, year to date",
  headline: "Japan leads a broad rally in global shares",
  note: "Rebased to 100 at the start of the year. Sample data.",
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  series: [
    { name: "World", values: [100, 101.8, 100.9, 98.2, 101.5, 103.9, 105.6, 104.8, 107.2, 108.9, 110.4, 112.1] },
    { name: "US", values: [100, 102.1, 100.4, 97.1, 101.2, 104.6, 106.9, 106.0, 108.8, 110.9, 112.6, 114.8] },
    { name: "Europe", values: [100, 103.0, 104.2, 101.6, 104.4, 105.1, 105.9, 104.7, 106.0, 107.3, 108.1, 109.0] },
    { name: "Japan", values: [100, 100.6, 99.2, 96.4, 100.1, 103.3, 106.2, 105.4, 108.6, 111.5, 113.9, 116.3] },
  ],
  highlight: "Japan",
};

export function instrument(id: string): Instrument {
  const found = instruments.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown instrument: ${id}`);
  return found;
}

/** The six instruments in the ribbon under the masthead. */
export const stripInstruments: readonly Instrument[] = ["spx", "sxxp", "nky", "us10y", "eurusd", "brent"].map(instrument);

/** The markets table on the page: shares, then rates and currencies, then commodities. */
export const tableInstruments: readonly Instrument[] = [
  "spx",
  "ftse",
  "sxxp",
  "nky",
  "us10y",
  "eurusd",
  "brent",
  "gold",
].map(instrument);

/**
 * The day's move in the instrument's own units ("+28.62"), worked out from the
 * last value and the percentage so the two columns can never disagree. Yields
 * quote their move in basis points, which is what `changeText` already holds.
 */
export function netChange(item: Instrument): string {
  if (item.changeText) return item.changeText;
  const digits = item.value.split(".")[1]?.replace(/\D/g, "").length ?? 0;
  const last = Number(item.value.replace(/[^0-9.]/g, ""));
  const net = last - last / (1 + item.changePct / 100);
  const sign = net > 0 ? "+" : net < 0 ? "−" : "";
  return `${sign}${Math.abs(net).toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export const marketsAsOf = "As of 16:30 GMT · delayed 15 min";
