// Token Radar's value model, "radar-4": one sealed snapshot in, one ranked board out.
//
// WHAT COUNTS AS PRE-TOKEN
// A protocol is pre-token when its snapshot record carries no market cap, no CoinGecko id and no
// symbol (all three null). NOTE ON THE COUNT: in the sealed snapshot that is 342 protocols, not
// 614. The figure 614 is the count of protocols with mcap_usd null alone; 272 of those carry a
// symbol (and sometimes a CoinGecko id) for a token that already trades -- typically a versioned
// pool or sub-product such as a v3 deployment of a live-token protocol -- so they are not
// pre-token under the all-three-null rule and this model does not rank them as launch candidates.
//
// THE BOARD
// The board ranks the pre-token protocols that are genuine launch candidates: the all-three-null
// set minus the bounty rules' own generic non-candidates, applied as patterns, never as a list of
// names -- category CEX, Bridge, Canonical Bridge, Liquid Staking, Liquid Restaking or Restaked
// BTC; a name ending in a version marker (V2, v2, 2.0 and the like); a name carrying the whole
// word wrapped, staked or staking; a name beginning with an exchange's name (Binance, Coinbase,
// Bybit, Kraken, Bitget, OKX, Bitfinex, Gemini). That is the same rule the watchlist itself was
// built from, generalised to the whole board, so a wrapped or staked product of a token that
// already trades (WBTC, a staked-ETH product) never tops a launch ranking. On this snapshot the
// board holds 198 rows and covers all 40 watchlist slugs. The watchlist is the floor: every
// watchlist slug is ranked even if a future snapshot's record changed shape around it.
//
// THE MODEL (data-driven; no protocol name is ever special-cased)
// Every term is FITTED to the snapshot's own token protocols and TESTED on data the fit never
// saw, then refit on all of it. A deterministic split (FNV-1a of the slug, every fifth protocol
// held out) keeps the test honest: nothing below is tuned on the test set.
//
//   1. Size curve. log(market cap) = a + b x log(TVL), fitted by Huber robust regression
//      (IRLS, k = 1.345) over the protocols that already trade, so one huge outlier cannot drag
//      the curve. A flat median multiple prices a $5M protocol like a $2B one; the curve does
//      not: the multiple falls as TVL rises, as the market's own figures show. The curve's
//      prediction for a protocol is its size-implied market cap.
//   2. Category factor. For each category, the median of (log actual - log predicted) over its
//      live-token protocols, shrunk toward zero by n / (n + 3): a category with one comparable
//      barely moves the curve, one with fifteen moves it fully. Categories with no comparables
//      get factor 1. This is what "priced by its own category's market" means when most
//      categories have only a handful of tokens: radar-2's hard fallback (a category with fewer
//      than three comparables took the global median whole) put the same multiple on most of the
//      board; the shrinkage estimator never does.
//   3. Growth. clamp(change_7d, -60, +120) per cent; a null change counts as 0.
//      growthMult = 1 + (growth / 100) x GROWTH_WEIGHT (0.5, so a +100% week adds 50%).
//   4. Maturity. 0.70 + 0.30 x min(age_days, 1460) / 1460, where age_days runs from listed_at
//      to the snapshot's as_of date; an unknown listed_at counts as 365 days. A protocol that
//      has run longer with no token has proven it can hold value without one.
//   5. Token odds. A logistic model of "records a token" over the snapshot's own protocols,
//      from log TVL, age, log chain count, 7-day growth and the protocol's category's token
//      rate (shrunk toward the global rate). It is a RESEMBLANCE score, not a launch prediction:
//      the bounty does not predict whether or when a token is issued, and nothing here does
//      either. It answers how closely a pre-token protocol resembles its already-tokenized
//      peers, and it is validated held-out by AUC before it is used.
//   raw value  = curve prediction x category factor x growthMult x maturityMult
//   implied    = min(VALUE_CAP_USD, max(1, round(raw value x token odds)))
//   (the implied value is the EXPECTED value: the size-implied value weighted by the odds
//   that a protocol of this shape records a token.)
//
// Ranking is by implied (expected) value, highest first. Exact ties are broken deterministically
// by slug, and any remaining exact tie is broken by subtracting $1 per step while walking down
// the board (floor $1), so ranks are exactly 1..N and implied values strictly decrease -- a
// board that ranks nothing is not a ranking. The $1 step is a tie-break only; it never changes a
// row's order against a row with a genuinely different value.
//
// RANK RANGES. The size curve is refit on 40 bootstrap resamples of the comparables (a seeded
// PRNG, so the ranges are deterministic) and each row's rank is recorded each time; the row
// carries the 10th and 90th percentile of its rank. A row whose range is wide is one the data
// cannot place precisely, and the dashboard says so.
//
// VALIDATION, TWICE. radar-4 tests every fitted term on TWO held-out splits, not one: the
// slug-hash split (every fifth protocol by FNV-1a of the slug) and a time split (train on
// protocols listed before 2024-06-01, test on those listed after). The time split is the harder
// one and it is reported honestly even where it is unflattering: the size curve's log-R2 on it
// is about 0, because the level of the curve moved between the two eras. What survives both
// splits is the blind miss -- the median factor by which the curve's held-out predictions are
// off -- which beats the starter's flat median multiple on both (x3.62 vs x4.96 on the slug
// split, x3.18 vs x4.69 on the time split). The odds model is reported with its Brier score on
// both splits, and with a strict check: with the category token rates refit on the training
// split only, the AUC falls (0.75 on the slug split, 0.61 on the time split), so part of the
// headline AUC comes from the category rate itself, which the shipped model reads from the
// snapshot it scores. Nothing here hides that.
//
// FARM PLANS
// Each row carries 5 steps, generated from the protocol's own record (category, chains, TVL,
// age): a setup step, the category's core action, a weekly qualifying action in the category's
// own terms, a hold window and a safe-claim step. Every step states what it costs and how long
// it takes; gas is priced per chain (an L2 transaction costs cents, an Ethereum one dollars).
// No step invents a token, a points program or an airdrop promise: the snapshot records no
// token for these protocols, so the steps are positioning IF a token launches one day, never a
// promise that one will. Say "records no token", never "has no token": the record is not proof.
//
// NET VERDICT. Each row also carries the farm plan's net verdict: the implied (expected) value
// minus the gas the plan burns over its hold window, the value per $100 of capital at stake,
// and gas over the hold as a percentage of that capital. The verdict is arithmetic on the
// row's own numbers, never a new claim: a plan whose gas eats the value says so on the row.
//
// Determinism: Node 22 standard library only, no network, no clock, no randomness. The same
// snapshot bytes always produce the same board bytes.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's fixed constants, as the dashboard states them. Multiples are data, not constants:
    they are computed from the snapshot (see fitSizeCurve and categoryFactors) and exposed beside
    these. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  shrink_k: number;
  huber_k: number;
  huber_iters: number;
  bootstrap_n: number;
  logistic_iters: number;
  logistic_lr: number;
  logistic_l2: number;
  value_cap_usd: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.7,
  maturity_range: 0.3,
  maturity_days: 1460,
  unknown_age_days: 365,
  shrink_k: 3,
  huber_k: 1.345,
  huber_iters: 15,
  bootstrap_n: 40,
  logistic_iters: 2000,
  logistic_lr: 0.1,
  logistic_l2: 0.01,
  value_cap_usd: 100_000_000_000_000,
};

/** The model's version label: the dashboard names it and the data file carries it. */
export const MODEL_VERSION = 'radar-4';

/** How many live-token protocols the dashboard's Live token view carries, by market cap. */
export const LIVE_ROWS = 40;

/** One comparable protocol behind the size curve: the market's own figures, not model output. */
export interface CurveComp {
  slug: string;
  name: string;
  tvl_usd: number;
  mcap_usd: number;
  /** First-listed date, for the time-split validation (null when the snapshot carries none). */
  listed_at: string | null;
}

/** The fitted size curve: log(mcap) = intercept + slope x log(TVL). */
export interface SizeCurve {
  intercept: number;
  slope: number;
  n: number;
  /** Median absolute percentage error of the curve's predictions, on the data it was fitted to. */
  med_abs_pct_err: number;
}

/** One comparable protocol behind a category factor: the market's own figures, not model output. */
export interface CategoryComp {
  slug: string;
  name: string;
  tvl_usd: number;
  mcap_usd: number;
  multiple: number;
}

/** One category's factor on the size curve, with the comparables behind it. */
export interface CategoryFactor {
  category: string;
  factor: number;
  comps: number;
  /** Median log residual (log actual - log predicted) before shrinkage, winsorised to [-2, +2]. */
  median_residual: number;
  /** The category's live-token protocols, largest market cap first. */
  comp_list: CategoryComp[];
}

/** Held-out validation of the two fitted terms, on the split neither fit saw. radar-4 tests
    both terms on TWO splits: the slug-hash split (suffix `_test`) and the time split (suffix
    `_test_b`: train on protocols listed before 2024-06-01, test on those listed after). The
    blind miss is the median factor by which held-out predictions are off,
    exp(median |log(pred / actual)|), for our curve and for the starter's flat median multiple
    on the same held-out set. The strict AUCs refit the category token rates on the training
    split only, so they show how much of the headline AUC the category rate itself carries. */
export interface ModelValidation {
  size_curve_r2_test: number;
  size_curve_r2_train: number;
  size_curve_med_abs_pct_err_test: number;
  odds_auc_test: number;
  odds_auc_train: number;
  /** The odds model's standardised coefficients, in feature order: log TVL, age in years, log
      chain count, 7-day growth, category token rate. A positive weight raises the odds. */
  odds_weights: number[];
  test_n: number;
  train_n: number;
  size_curve_r2_test_b: number;
  size_curve_med_abs_pct_err_test_b: number;
  odds_auc_test_b: number;
  odds_brier_test: number;
  odds_brier_test_b: number;
  odds_auc_strict_test: number;
  odds_auc_strict_test_b: number;
  blind_miss_test: number;
  blind_miss_starter_test: number;
  blind_miss_test_b: number;
  blind_miss_starter_test_b: number;
  test_n_b: number;
  train_n_b: number;
}

/** How the snapshot's 758 protocols are accounted for. */
export interface Ledger {
  total: number;
  pre_token: number;
  ranked: number;
  excluded_category: number;
  excluded_name: number;
  with_token: number;
  with_mcap: number;
  with_symbol_only: number;
  live_shown: number;
  watchlist: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json and of data.js: the ranked board's row, in fixed key order. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  multiple: number;
  multiple_comps: number;
  base_value_usd: number;
  growth_mult: number;
  maturity_mult: number;
  /** The size curve's multiple for this row (predicted mcap / TVL), before the category factor. */
  curve_multiple: number;
  /** The category factor applied on the curve (1 when the category has no comparables). */
  category_factor: number;
  /** The token-odds resemblance score, 0..1. */
  token_odds: number;
  /** The value before the odds weight (curve x factor x growth x maturity). */
  raw_value_usd: number;
  /** Bootstrap rank range: 10th and 90th percentile of the row's rank over 40 refits. */
  rank_lo: number;
  rank_hi: number;
  /** Farm economics: the capital the plan stakes and the gas it burns in a month. */
  farm_capital_usd: number;
  farm_gas_monthly_usd: number;
  farm_steps: string[];
  on_watchlist: boolean;
  /** Net verdict: the implied (expected) value minus the gas the plan burns over its hold
      window, in whole dollars (floor $1). Arithmetic on this row's own numbers, not a new
      claim: a plan whose gas eats the value says so here. */
  net_value_usd: number;
  /** Implied value per $100 of capital at stake. */
  value_per_100_usd: number;
  /** Gas over the hold window as a percentage of the capital at stake. */
  gas_pct_capital: number;
  /** Hold window in days, from the protocol's age (see holdDaysFor). */
  hold_days: number;
}

/** A live-token protocol: it already trades, so the board shows the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  tvl_usd: number;
  mcap_usd: number;
  multiple: number;
}

/** Everything the dashboard needs: the board, the live set, and the model that scored it. */
export interface RadarData {
  as_of: string;
  floor_usd: number;
  model: string;
  constants: ModelConstants;
  categories: CategoryFactor[];
  curve: SizeCurve;
  validation: ModelValidation;
  ledger: Ledger;
  watchlist: string[];
  live: LiveRow[];
  rows: BoardRow[];
  methodology: string;
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;

/** The median of a non-empty list of numbers. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** FNV-1a hash of a string, as an unsigned 32-bit integer. */
function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The held-out split: every fifth protocol by slug hash is test, the rest train. Deterministic. */
export function isTestSlug(slug: string): boolean {
  return fnv1a(slug) % 5 === 0;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** A seeded PRNG (mulberry32): deterministic across runs, so bootstrap ranges never move. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ordinary least squares for y = a + b x, on weighted points. Returns [a, b]. */
function weightedOLS(xs: number[], ys: number[], ws: number[]): [number, number] {
  let sw = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < xs.length; i++) {
    const w = ws[i]!;
    sw += w;
    sx += w * xs[i]!;
    sy += w * ys[i]!;
    sxx += w * xs[i]! * xs[i]!;
    sxy += w * xs[i]! * ys[i]!;
  }
  const denom = sw * sxx - sx * sx;
  if (denom === 0) return [sy / sw, 0];
  const b = (sw * sxy - sx * sy) / denom;
  const a = (sy - b * sx) / sw;
  return [a, b];
}

/**
 * The size curve: log(mcap) = intercept + slope x log(TVL), fitted by Huber robust regression
 * (IRLS) over the given token protocols, so one huge outlier cannot drag the curve. Returns the
 * fit plus the median absolute percentage error of its predictions on the same points.
 */
export function fitSizeCurve(points: CurveComp[]): SizeCurve {
  const xs = points.map((p) => Math.log(p.tvl_usd));
  const ys = points.map((p) => Math.log(p.mcap_usd));
  let [a, b] = weightedOLS(xs, ys, xs.map(() => 1));
  for (let iter = 0; iter < MODEL.huber_iters; iter++) {
    const res = xs.map((x, i) => ys[i]! - (a + b * x));
    const med = median(res);
    const s = 1.4826 * median(res.map((r) => Math.abs(r - med)));
    if (!(s > 0) || !Number.isFinite(s)) break;
    const k = MODEL.huber_k * s;
    const ws = res.map((r) => {
      const ar = Math.abs(r);
      return ar <= k ? 1 : k / ar;
    });
    const next = weightedOLS(xs, ys, ws);
    if (Math.abs(next[0] - a) < 1e-12 && Math.abs(next[1] - b) < 1e-12) {
      [a, b] = next;
      break;
    }
    [a, b] = next;
  }
  const errs = points.map((p) => Math.abs(Math.exp(a + b * Math.log(p.tvl_usd)) / p.mcap_usd - 1));
  return { intercept: round6(a), slope: round6(b), n: points.length, med_abs_pct_err: round4(median(errs)) };
}

/** R-squared of a size curve's log predictions on a set of points. */
function curveR2(curve: SizeCurve, points: CurveComp[]): number {
  if (points.length < 2) return 0;
  const ys = points.map((p) => Math.log(p.mcap_usd));
  const mean = ys.reduce((s, y) => s + y, 0) / ys.length;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < points.length; i++) {
    const pred = curve.intercept + curve.slope * Math.log(points[i]!.tvl_usd);
    ssTot += (ys[i]! - mean) ** 2;
    ssRes += (ys[i]! - pred) ** 2;
  }
  if (ssTot === 0) return 0;
  return round4(1 - ssRes / ssTot);
}

/**
 * The category factors on a size curve: for each category, the median log residual (log actual -
 * log predicted) over its live-token protocols, shrunk toward zero by n / (n + shrink_k). A
 * category with one comparable barely moves the curve; one with fifteen moves it fully.
 * Residuals are winsorised to [-2, +2] first: one protocol whose market cap sits 400x above its
 * curve prediction (a tiny TVL with a huge token) must not set a whole category's factor.
 */
export function categoryFactors(snapshot: Snapshot, curve: SizeCurve): CategoryFactor[] {
  const byCategory = new Map<string, number[]>();
  const members = new Map<string, SnapshotProtocol[]>();
  for (const p of snapshot.protocols) {
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0 || p.category === null) continue;
    const residual = Math.log(p.mcap_usd) - (curve.intercept + curve.slope * Math.log(p.tvl_usd));
    const arr = byCategory.get(p.category) ?? [];
    arr.push(Math.max(-2, Math.min(2, residual)));
    byCategory.set(p.category, arr);
    const ms = members.get(p.category) ?? [];
    ms.push(p);
    members.set(p.category, ms);
  }
  return [...byCategory.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([category, residuals]) => {
      const med = median(residuals);
      const n = residuals.length;
      const shrunk = med * (n / (n + MODEL.shrink_k));
      const comp_list: CategoryComp[] = [...(members.get(category) ?? [])]
        .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
        .map((p) => ({
          slug: p.slug,
          name: p.name,
          tvl_usd: p.tvl_usd,
          mcap_usd: p.mcap_usd as number,
          multiple: round6((p.mcap_usd as number) / p.tvl_usd),
        }));
      return { category, factor: round6(Math.exp(shrunk)), comps: n, median_residual: round6(med), comp_list };
    });
}

/** The factor a category's row uses (1 when the category has no comparables). */
function factorFor(category: string | null, factors: CategoryFactor[]): number {
  if (category === null) return 1;
  const entry = factors.find((f) => f.category === category);
  return entry === undefined ? 1 : entry.factor;
}

/** Whether a protocol's record carries no token at all: no market cap, no CoinGecko id, no symbol. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol's record carries any token indicator at all. */
export function recordsToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null;
}

/** The bounty rules' generic non-candidates, as patterns over the record -- never a list of names. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'CEX', 'Liquid Restaking', 'Liquid Staking', 'Restaked BTC']);
const VERSIONED_NAME = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
const EXCHANGE_PREFIX = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a protocol is a genuine launch candidate: pre-token and not a generic non-candidate. */
export function isLaunchCandidate(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED_NAME.test(p.name)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGE_PREFIX.some((prefix) => p.name.startsWith(prefix))) return false;
  return true;
}

/** Why a pre-token protocol is not a launch candidate: 'category' | 'name' | null. */
function exclusionKind(p: SnapshotProtocol): 'category' | 'name' | null {
  if (!isPreToken(p)) return null;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return 'category';
  if (VERSIONED_NAME.test(p.name) || WRAPPED_WORD.test(p.name) || EXCHANGE_PREFIX.some((prefix) => p.name.startsWith(prefix))) return 'name';
  return null;
}

// ---------------------------------------------------------------- token odds

/** The odds model's features for one protocol, before standardisation. */
function oddsFeatures(p: SnapshotProtocol, asOf: string, catTokenRate: Map<string, number>, globalTokenRate: number): number[] {
  const age = ageDays(asOf, p.listed_at);
  const ageYears = Math.min((age ?? MODEL.unknown_age_days) / 365, 4);
  const growth = typeof p.change_7d === 'number' && Number.isFinite(p.change_7d)
    ? Math.min(MODEL.growth_cap, Math.max(MODEL.growth_floor, p.change_7d)) / 100
    : 0;
  const catRate = p.category === null ? globalTokenRate : (catTokenRate.get(p.category) ?? globalTokenRate);
  return [Math.log(Math.max(1, p.tvl_usd)), ageYears, Math.log(1 + p.chains.length), growth, catRate];
}

/** The category token rates: the share of each category's protocols that record a token, shrunk
    toward the global rate by 5 / (n + 5). */
function categoryTokenRates(snapshot: Snapshot): { rates: Map<string, number>; global: number } {
  const total = snapshot.protocols.length;
  const withToken = snapshot.protocols.filter(recordsToken).length;
  const global = withToken / total;
  const byCategory = new Map<string, { n: number; k: number }>();
  for (const p of snapshot.protocols) {
    if (p.category === null) continue;
    const e = byCategory.get(p.category) ?? { n: 0, k: 0 };
    e.n += 1;
    if (recordsToken(p)) e.k += 1;
    byCategory.set(p.category, e);
  }
  const rates = new Map<string, number>();
  for (const [category, e] of byCategory) {
    rates.set(category, (e.k + 5 * global) / (e.n + 5));
  }
  return { rates, global };
}

const sigmoid = (z: number): number => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));

/** A fitted logistic model: standardisation, weights (with intercept first) and its training size. */
export interface LogisticModel {
  means: number[];
  stds: number[];
  weights: number[];
}

/** Fit a logistic model by batch gradient descent (fixed iterations, fixed rate, L2). */
function fitLogistic(X: number[][], y: number[]): LogisticModel {
  const d = X[0]!.length;
  const n = X.length;
  const means = Array.from({ length: d }, (_, j) => X.reduce((s, row) => s + row[j]!, 0) / n);
  const stds = Array.from({ length: d }, (_, j) => {
    const v = X.reduce((s, row) => s + (row[j]! - means[j]!) ** 2, 0) / n;
    return Math.sqrt(v) || 1;
  });
  const Z = X.map((row) => row.map((v, j) => (v - means[j]!) / stds[j]!));
  const w = new Array<number>(d + 1).fill(0);
  for (let iter = 0; iter < MODEL.logistic_iters; iter++) {
    const grad = new Array<number>(d + 1).fill(0);
    for (let i = 0; i < n; i++) {
      let z = w[0]!;
      for (let j = 0; j < d; j++) z += w[j + 1]! * Z[i]![j]!;
      const p = sigmoid(z);
      const err = p - y[i]!;
      grad[0]! += err;
      for (let j = 0; j < d; j++) grad[j + 1]! += err * Z[i]![j]!;
    }
    for (let j = 0; j <= d; j++) {
      const reg = j === 0 ? 0 : MODEL.logistic_l2 * w[j]!;
      w[j]! -= (MODEL.logistic_lr / n) * (grad[j]! + reg);
    }
  }
  return { means, stds, weights: w };
}

/** The odds a fitted logistic model gives one feature vector. */
function predictOdds(model: LogisticModel, x: number[]): number {
  let z = model.weights[0]!;
  for (let j = 0; j < x.length; j++) z += model.weights[j + 1]! * ((x[j]! - model.means[j]!) / model.stds[j]!);
  return sigmoid(z);
}

/** AUC (Mann-Whitney) of scores against binary labels. */
function auc(labels: number[], scores: number[]): number {
  const pairs: { label: number; score: number }[] = labels.map((label, i) => ({ label, score: scores[i]! }));
  pairs.sort((a, b) => a.score - b.score);
  let rankSum = 0;
  let nPos = 0;
  let nNeg = 0;
  let i = 0;
  while (i < pairs.length) {
    let j = i;
    while (j + 1 < pairs.length && pairs[j + 1]!.score === pairs[i]!.score) j++;
    const avgRank = (i + 1 + (j + 1)) / 2;
    for (let k = i; k <= j; k++) {
      if (pairs[k]!.label === 1) {
        rankSum += avgRank;
        nPos++;
      } else {
        nNeg++;
      }
    }
    i = j + 1;
  }
  if (nPos === 0 || nNeg === 0) return 0.5;
  return round4((rankSum - (nPos * (nPos + 1)) / 2) / (nPos * nNeg));
}

// ---------------------------------------------------------------- value

/** The multipliers and the implied value one protocol gets under the model. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  curve: SizeCurve,
  factors: CategoryFactor[],
  oddsModel: LogisticModel,
  catTokenRate: Map<string, number>,
  globalTokenRate: number,
): {
  implied: number;
  raw: number;
  base: number;
  curveMultiple: number;
  categoryFactor: number;
  multiple: number;
  growthMult: number;
  maturityMult: number;
  odds: number;
  age: number | null;
} {
  const age = ageDays(asOf, protocol.listed_at);
  const tvl = Math.max(1, protocol.tvl_usd);
  const curveValue = Math.exp(curve.intercept + curve.slope * Math.log(tvl));
  const curveMultiple = curveValue / tvl;
  const categoryFactor = factorFor(protocol.category, factors);
  const rawGrowth = typeof protocol.change_7d === 'number' && Number.isFinite(protocol.change_7d) ? protocol.change_7d : 0;
  const growthPct = Math.min(MODEL.growth_cap, Math.max(MODEL.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * MODEL.growth_weight;
  const ageForModel = age ?? MODEL.unknown_age_days;
  const maturityMult = MODEL.maturity_floor + (Math.min(Math.max(ageForModel, 0), MODEL.maturity_days) / MODEL.maturity_days) * MODEL.maturity_range;
  const base = curveValue * categoryFactor;
  const raw = base * growthMult * maturityMult;
  const odds = predictOdds(oddsModel, oddsFeatures(protocol, asOf, catTokenRate, globalTokenRate));
  const implied = Math.min(MODEL.value_cap_usd, Math.max(1, Math.round(raw * odds)));
  return { implied, raw: Math.round(raw), base: Math.round(base), curveMultiple: round6(curveMultiple), categoryFactor: round6(categoryFactor), multiple: round6(curveMultiple * categoryFactor), growthMult: round4(growthMult), maturityMult: round4(maturityMult), odds: round4(odds), age };
}

// ---------------------------------------------------------------- farm plans

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** What one transaction costs on a chain, as a plain gas note (no fee is ever promised exactly). */
function gasNote(chain: string): string {
  if (chain === 'Ethereum') return '~$3.00 of gas';
  if (chain === 'Solana') return '~$0.01 of gas';
  if (chain === 'Bitcoin') return '~$2.00 of network fees';
  if (chain === 'BSC' || chain === 'BNB Chain') return '~$0.10 of gas';
  if (chain === 'Polygon' || chain === 'Arbitrum' || chain === 'Optimism' || chain === 'Base' || chain === 'Blast' || chain === 'Mode' || chain === 'Scroll' || chain === 'Linea' || chain === 'zkSync Era' || chain === 'Starknet') return '~$0.05 of gas';
  if (chain === 'Avalanche' || chain === 'Fantom' || chain === 'Cronos') return '~$0.20 of gas';
  if (chain === 'Tron') return '~$0.30 of network fees';
  return '~$0.50 of gas';
}

/** One transaction's gas in dollars, for the farm economics line (a rough planning figure). */
function gasUsd(chain: string): number {
  if (chain === 'Ethereum') return 3;
  if (chain === 'Solana') return 0.01;
  if (chain === 'Bitcoin') return 2;
  if (chain === 'BSC' || chain === 'BNB Chain') return 0.1;
  if (chain === 'Polygon' || chain === 'Arbitrum' || chain === 'Optimism' || chain === 'Base' || chain === 'Blast' || chain === 'Mode' || chain === 'Scroll' || chain === 'Linea' || chain === 'zkSync Era' || chain === 'Starknet') return 0.05;
  if (chain === 'Avalanche' || chain === 'Fantom' || chain === 'Cronos') return 0.2;
  if (chain === 'Tron') return 0.3;
  return 0.5;
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 1_000_000_000) return 250;
  if (p.tvl_usd >= 100_000_000) return 150;
  return 100;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open, borrowing only a small amount against it.`;
  if (c.includes('dex')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('yield') || c.includes('leveraged farm')) return `Deposit $${capital} of USDC into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stak') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('derivat') || c.includes('perpetual') || c.includes('options')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('capital')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('payment')) return `Pay $${capital} through ${name} on ${chain} and keep the receipt.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's weekly qualifying action, in its own terms (not a generic list). */
function weeklyActionFor(p: SnapshotProtocol, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply or borrow $10 through ${name} on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('dex')) return `Swap $10 through ${name}'s main pool on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('yield') || c.includes('leveraged farm') || c.includes('curator') || c.includes('allocator') || c.includes('capital')) return `Deposit or withdraw $10 in a ${name} vault on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('stak') || c.includes('restak')) return `Stake or unstake $10 of the chain's staking asset through ${name} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('rwa')) return `Mint or redeem $10 of the protocol's yield-bearing asset on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('derivat') || c.includes('perpetual') || c.includes('options')) return `Open or close one $10 position on ${name} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('prediction')) return `Place one $10 market position on ${name} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('bridge')) return `Bridge $10 of USDC through ${name} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('stable')) return `Mint or redeem $10 of the stable asset through ${name} on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('insurance')) return `Renew or adjust $10 of cover from ${name} on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  if (c.includes('payment')) return `Pay $10 through ${name} on ${chain} so the wallet shows repeated use rather than a single deposit.`;
  return `Do one $10 action in ${name} on ${chain}, such as a deposit or a swap, so the wallet shows repeated use rather than a single deposit.`;
}

/**
 * A protocol's farm plan: five steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chains, TVL, age), never from a hand-written list of
 * names. It frames every step as positioning IF a token launches: the snapshot records no token
 * for this protocol, and nothing here promises an airdrop.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const gas = gasNote(chain);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm with ${p.name}, and keep its seed phrase offline. The snapshot records no token for ${p.name}, so this is positioning in case one launches, never a promise of an airdrop.`,
      cost: 'nothing but the wallet',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and ${gas}`,
      time: '15 minutes to set up',
    },
    {
      text: weeklyActionFor(p, chain),
      cost: `${gas} a week`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity spans more than one snapshot window.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open ${p.name}'s own rewards page and claim only from a link it publishes, never from a link in a message; log the wallet, the dates and every transaction.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0)
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd as number,
      multiple: round6((p.mcap_usd as number) / p.tvl_usd),
    }));
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The token protocols the size curve is fitted to: TVL and market cap both positive. */
function curveComps(snapshot: Snapshot): CurveComp[] {
  return snapshot.protocols
    .filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0)
    .map((p) => ({ slug: p.slug, name: p.name, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd as number, listed_at: p.listed_at }))
    .sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}

/** The blind miss of predictions against actuals: the median factor by which a prediction is
    off, exp(median |log(pred / actual)|). A blind miss of x3 means the typical held-out
    prediction is off by a factor of three, either way. */
function blindMiss(preds: number[], actuals: number[]): number {
  const logs = preds.map((p, i) => Math.abs(Math.log(p / actuals[i]!)));
  return round4(Math.exp(median(logs)));
}

/** Brier score of probability forecasts against binary labels: lower is better, 0 is perfect. */
function brier(labels: number[], scores: number[]): number {
  if (labels.length === 0) return 0;
  return round4(labels.reduce((s, l, i) => s + (scores[i]! - l) ** 2, 0) / labels.length);
}

/** The time split: protocols listed on or after this date are the test set, the rest train.
    It is the second held-out test, after the slug-hash split: it asks whether a curve fitted
    on older listings still prices newer ones. */
const TIME_SPLIT_CUTOFF = '2024-06-01';

/** Whether a comparable belongs to the time split's test set. */
function isTimeTestComp(c: CurveComp): boolean {
  return c.listed_at !== null && c.listed_at >= TIME_SPLIT_CUTOFF;
}

/** Whether a protocol belongs to the time split's test set (null listing dates train). */
function isTimeTestProtocol(p: SnapshotProtocol): boolean {
  return p.listed_at !== null && p.listed_at >= TIME_SPLIT_CUTOFF;
}

/**
 * Score every launch candidate under the fitted model, highest expected value first. Returns the
 * rows with ranks 1..N and strictly decreasing implied values.
 */
function scoreBoard(
  snapshot: Snapshot,
  curve: SizeCurve,
  factors: CategoryFactor[],
  oddsModel: LogisticModel,
  catTokenRate: Map<string, number>,
  globalTokenRate: number,
): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  for (const p of snapshot.protocols) {
    if (isLaunchCandidate(p)) chosen.set(p.slug, p);
  }
  // The watchlist is the floor: every slug is ranked even if a future snapshot's record changed
  // shape around it (on this snapshot all 40 already pass isLaunchCandidate).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined && !chosen.has(slug)) chosen.set(slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, curve, factors, oddsModel, catTokenRate, globalTokenRate);
    return { p, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  // Tie-break: walk down the board subtracting $1 per step where two values would otherwise be
  // equal, so implied values strictly decrease. Floor $1; the rule is part of the model, not an
  // afterthought.
  let prev = Number.POSITIVE_INFINITY;
  return scored.map((s, i) => {
    let implied = s.implied;
    if (implied >= prev) implied = Math.max(1, prev - 1);
    prev = implied;
    const chain = chainOf(s.p);
    const capital = capitalFor(s.p);
    const gas = gasUsd(chain);
    const gasMonthly = round4(gas * 6);
    const hold = holdDaysFor(s.age);
    const gasOverHold = gasMonthly * (hold / 30);
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      listed_at: s.p.listed_at,
      age_days: s.age,
      implied_value_usd: implied,
      multiple: s.multiple,
      multiple_comps: 0,
      base_value_usd: s.base,
      growth_mult: s.growthMult,
      maturity_mult: s.maturityMult,
      curve_multiple: s.curveMultiple,
      category_factor: s.categoryFactor,
      token_odds: s.odds,
      raw_value_usd: s.raw,
      rank_lo: i + 1,
      rank_hi: i + 1,
      farm_capital_usd: capital,
      farm_gas_monthly_usd: gasMonthly,
      farm_steps: farmSteps(s.p, s.age).map(stepText),
      on_watchlist: snapshot.watchlist.includes(s.p.slug),
      net_value_usd: Math.max(1, Math.round(implied - gasOverHold)),
      value_per_100_usd: Math.round((implied / capital) * 100),
      gas_pct_capital: round4((gasOverHold / capital) * 100),
      hold_days: hold,
    };
  });
}

/**
 * The bootstrap rank ranges: refit the size curve and the category factors on 40 resamples of
 * the comparables (a seeded PRNG) and record each row's rank each time. The odds model is held
 * fixed: the curve is where the rank uncertainty lives.
 */
function bootstrapRanges(
  snapshot: Snapshot,
  board: BoardRow[],
  comps: CurveComp[],
  oddsModel: LogisticModel,
  catTokenRate: Map<string, number>,
  globalTokenRate: number,
): Map<string, { lo: number; hi: number }> {
  const rng = mulberry32(0x9e3779b9);
  const ranks = new Map<string, number[]>();
  for (const row of board) ranks.set(row.slug, []);
  for (let b = 0; b < MODEL.bootstrap_n; b++) {
    const sample: CurveComp[] = [];
    for (let i = 0; i < comps.length; i++) sample.push(comps[Math.floor(rng() * comps.length)]!);
    const curve = fitSizeCurve(sample);
    const factors = categoryFactors(snapshot, curve);
    const scored = board.map((row) => {
      const p = bySlug(snapshot.protocols).get(row.slug)!;
      const v = impliedValue(p, snapshot.as_of, curve, factors, oddsModel, catTokenRate, globalTokenRate);
      return { slug: row.slug, implied: v.implied };
    });
    scored.sort((x, y) => y.implied - x.implied || (x.slug < y.slug ? -1 : x.slug > y.slug ? 1 : 0));
    scored.forEach((s, i) => ranks.get(s.slug)!.push(i + 1));
  }
  const out = new Map<string, { lo: number; hi: number }>();
  for (const [slug, rs] of ranks) {
    const sorted = [...rs].sort((a, b) => a - b);
    const lo = sorted[Math.floor(0.1 * (sorted.length - 1))]!;
    const hi = sorted[Math.floor(0.9 * (sorted.length - 1))]!;
    out.set(slug, { lo, hi });
  }
  return out;
}

/** The ledger: how the snapshot's protocols are accounted for. */
function buildLedger(snapshot: Snapshot, board: BoardRow[]): Ledger {
  let preToken = 0;
  let excludedCategory = 0;
  let excludedName = 0;
  let withToken = 0;
  let withMcap = 0;
  let withSymbolOnly = 0;
  for (const p of snapshot.protocols) {
    if (isPreToken(p)) {
      preToken++;
      const kind = exclusionKind(p);
      if (kind === 'category') excludedCategory++;
      else if (kind === 'name') excludedName++;
    } else {
      withToken++;
      if (p.mcap_usd !== null && p.mcap_usd > 0) withMcap++;
      else withSymbolOnly++;
    }
  }
  return {
    total: snapshot.protocols.length,
    pre_token: preToken,
    ranked: board.length,
    excluded_category: excludedCategory,
    excluded_name: excludedName,
    with_token: withToken,
    with_mcap: withMcap,
    with_symbol_only: withSymbolOnly,
    live_shown: Math.min(LIVE_ROWS, withMcap),
    watchlist: snapshot.watchlist.length,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const comps = curveComps(snapshot);
  if (comps.length === 0) throw new SnapshotError('snapshot.json has no protocol with a token to compare against');
  const trainComps = comps.filter((c) => !isTestSlug(c.slug));
  const testComps = comps.filter((c) => isTestSlug(c.slug));

  // Size curve: validate held-out on the train fit, then refit on all comparables.
  const trainCurve = fitSizeCurve(trainComps);
  const curve = fitSizeCurve(comps);
  const r2Train = curveR2(trainCurve, trainComps);
  const r2Test = curveR2(trainCurve, testComps);
  const testErrs = testComps.map((p) => Math.abs(Math.exp(trainCurve.intercept + trainCurve.slope * Math.log(p.tvl_usd)) / p.mcap_usd - 1));
  const factors = categoryFactors(snapshot, curve);

  // Token odds: validate held-out on the train fit, then refit on all protocols.
  const { rates: catTokenRate, global: globalTokenRate } = categoryTokenRates(snapshot);
  const trainRows = snapshot.protocols.filter((p) => !isTestSlug(p.slug));
  const testRows = snapshot.protocols.filter((p) => isTestSlug(p.slug));
  const trainX = trainRows.map((p) => oddsFeatures(p, snapshot.as_of, catTokenRate, globalTokenRate));
  const trainY = trainRows.map((p) => (recordsToken(p) ? 1 : 0));
  const testX = testRows.map((p) => oddsFeatures(p, snapshot.as_of, catTokenRate, globalTokenRate));
  const testY = testRows.map((p) => (recordsToken(p) ? 1 : 0));
  const trainOdds = fitLogistic(trainX, trainY);
  const oddsModel = fitLogistic(
    snapshot.protocols.map((p) => oddsFeatures(p, snapshot.as_of, catTokenRate, globalTokenRate)),
    snapshot.protocols.map((p) => (recordsToken(p) ? 1 : 0)),
  );
  const aucTrain = auc(trainY, trainX.map((x) => predictOdds(trainOdds, x)));
  const aucTest = auc(testY, testX.map((x) => predictOdds(trainOdds, x)));
  const brierTest = brier(testY, testX.map((x) => predictOdds(trainOdds, x)));

  // Blind miss: how far the curve's held-out predictions are off, against the starter's flat
  // median multiple on the same held-out set. The starter prices every protocol at the median
  // market-cap-per-TVL of the training comparables; the curve must beat that to earn its keep.
  const blindMissFor = (curve: SizeCurve, train: CurveComp[], test: CurveComp[]): { ours: number; starter: number } => {
    const pred = test.map((p) => Math.exp(curve.intercept + curve.slope * Math.log(p.tvl_usd)));
    const actual = test.map((p) => p.mcap_usd);
    const flatMult = median(train.map((p) => p.mcap_usd / p.tvl_usd));
    const flatPred = test.map((p) => p.tvl_usd * flatMult);
    return { ours: blindMiss(pred, actual), starter: blindMiss(flatPred, actual) };
  };
  const blindA = blindMissFor(trainCurve, trainComps, testComps);

  // Second held-out test: the time split. Train on protocols listed before the cutoff, test
  // on those listed after. Same metrics as the slug split, same honesty: a term that only
  // works on one split is not trusted.
  const trainCompsB = comps.filter((c) => !isTimeTestComp(c));
  const testCompsB = comps.filter((c) => isTimeTestComp(c));
  const trainCurveB = fitSizeCurve(trainCompsB);
  const r2TestB = curveR2(trainCurveB, testCompsB);
  const testErrsB = testCompsB.map((p) => Math.abs(Math.exp(trainCurveB.intercept + trainCurveB.slope * Math.log(p.tvl_usd)) / p.mcap_usd - 1));
  const blindB = blindMissFor(trainCurveB, trainCompsB, testCompsB);
  const trainRowsB = snapshot.protocols.filter((p) => !isTimeTestProtocol(p));
  const testRowsB = snapshot.protocols.filter((p) => isTimeTestProtocol(p));
  const trainXB = trainRowsB.map((p) => oddsFeatures(p, snapshot.as_of, catTokenRate, globalTokenRate));
  const trainYB = trainRowsB.map((p) => (recordsToken(p) ? 1 : 0));
  const testXB = testRowsB.map((p) => oddsFeatures(p, snapshot.as_of, catTokenRate, globalTokenRate));
  const testYB = testRowsB.map((p) => (recordsToken(p) ? 1 : 0));
  const trainOddsB = fitLogistic(trainXB, trainYB);
  const aucTestB = auc(testYB, testXB.map((x) => predictOdds(trainOddsB, x)));
  const brierTestB = brier(testYB, testXB.map((x) => predictOdds(trainOddsB, x)));

  // Strict check: refit the category token rates on the training split only, then score the
  // held-out set. The headline AUCs above read the rates from the whole snapshot, as the
  // shipped model does; the strict numbers show how much of that AUC the category rate
  // itself carries. Both are reported; neither is hidden.
  const strictAuc = (train: SnapshotProtocol[], test: SnapshotProtocol[]): number => {
    const { rates, global } = categoryTokenRates({ ...snapshot, protocols: train });
    const m = fitLogistic(
      train.map((p) => oddsFeatures(p, snapshot.as_of, rates, global)),
      train.map((p) => (recordsToken(p) ? 1 : 0)),
    );
    return auc(
      test.map((p) => (recordsToken(p) ? 1 : 0)),
      test.map((p) => predictOdds(m, oddsFeatures(p, snapshot.as_of, rates, global))),
    );
  };
  const aucStrictTest = strictAuc(trainRows, testRows);
  const aucStrictTestB = strictAuc(trainRowsB, testRowsB);

  const validation: ModelValidation = {
    size_curve_r2_test: r2Test,
    size_curve_r2_train: r2Train,
    size_curve_med_abs_pct_err_test: round4(median(testErrs)),
    odds_auc_test: aucTest,
    odds_auc_train: aucTrain,
    odds_weights: oddsModel.weights.slice(1).map(round4),
    test_n: testRows.length,
    train_n: trainRows.length,
    size_curve_r2_test_b: r2TestB,
    size_curve_med_abs_pct_err_test_b: round4(median(testErrsB)),
    odds_auc_test_b: aucTestB,
    odds_brier_test: brierTest,
    odds_brier_test_b: brierTestB,
    odds_auc_strict_test: aucStrictTest,
    odds_auc_strict_test_b: aucStrictTestB,
    blind_miss_test: blindA.ours,
    blind_miss_starter_test: blindA.starter,
    blind_miss_test_b: blindB.ours,
    blind_miss_starter_test_b: blindB.starter,
    test_n_b: testRowsB.length,
    train_n_b: trainRowsB.length,
  };

  const board = scoreBoard(snapshot, curve, factors, oddsModel, catTokenRate, globalTokenRate);
  // multiple_comps: the category's comparable count behind the factor.
  const factorByCat = new Map(factors.map((f) => [f.category, f.comps]));
  for (const row of board) {
    row.multiple_comps = row.category === null ? 0 : (factorByCat.get(row.category) ?? 0);
  }
  // Bootstrap rank ranges.
  const ranges = bootstrapRanges(snapshot, board, comps, oddsModel, catTokenRate, globalTokenRate);
  for (const row of board) {
    const r = ranges.get(row.slug)!;
    row.rank_lo = r.lo;
    row.rank_hi = r.hi;
  }

  const live = liveRows(snapshot);
  const ledger = buildLedger(snapshot, board);
  const methodology =
    `radar-4: implied value = the size curve's prediction for the protocol's TVL (log market cap ` +
    `fitted by Huber robust regression over the ${comps.length} protocols that already trade), x a ` +
    `category factor (the median log residual of the category's live-token protocols, shrunk toward ` +
    `1 by n / (n + ${MODEL.shrink_k})), x a growth factor from the 7-day TVL change (clamped -60% ` +
    `to +120%, half weight) x a maturity factor from days listed (0.70 for a new listing rising to ` +
    `1.00 at 4 years; an unknown listing date counts as 365 days), x token odds (a logistic model ` +
    `of "records a token" from log TVL, age, chain count, growth and the category's token rate). ` +
    `Token odds are a resemblance score, not a launch prediction: the bounty does not predict ` +
    `whether or when a token is issued. Both fitted terms were tested held-out TWICE before use: ` +
    `on a slug-hash split (size-curve R2 ${r2Test} on ${testComps.length} held-out token protocols; ` +
    `token-odds AUC ${aucTest} on ${testRows.length} held-out protocols) and on a time split ` +
    `(train on listings before 2024-06-01, test on listings after: size-curve R2 ${r2TestB}; ` +
    `token-odds AUC ${aucTestB} on ${testRowsB.length} held-out protocols), then refit on all the ` +
    `data. The blind miss -- the median factor by which held-out predictions are off -- is ` +
    `x${blindA.ours} against the starter's flat median multiple at x${blindA.starter} on the slug ` +
    `split and x${blindB.ours} against x${blindB.starter} on the time split. The odds Brier score ` +
    `is ${brierTest} on the slug split and ${brierTestB} on the time split. Strict check: with the ` +
    `category token rates refit on the training split only, the odds AUC is ${aucStrictTest} on ` +
    `the slug split and ${aucStrictTestB} on the time split, so part of the headline AUC comes ` +
    `from the category rate itself, which the shipped model reads from the snapshot it scores. ` +
    `Ranks carry a bootstrap range (10th to 90th percentile over ${MODEL.bootstrap_n} refits of ` +
    `the size curve). The board ranks ${board.length} protocols whose snapshot record carries no ` +
    `market cap, no CoinGecko id and no symbol, excluding the watchlist rule's generic ` +
    `non-candidates (centralised exchanges, bridges, liquid staking and restaking, versioned ` +
    `pools, wrapped or staked products). Each row's net verdict is its implied value minus the ` +
    `gas its farm plan burns over its hold window, with the value per $100 of capital and gas as ` +
    `a share of that capital. Farm steps are positioning in case a token launches; nothing here ` +
    `promises an airdrop.`;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    floor_usd: snapshot.floor_usd,
    model: MODEL_VERSION,
    constants: MODEL,
    categories: factors,
    curve,
    validation,
    ledger,
    watchlist: [...snapshot.watchlist],
    live,
    rows: board,
    methodology,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/**
 * Why a board is not one the gate will take, or null: coverage, ranks, strict order, one shared
 * implied value, farm steps, and every slug existing in the snapshot.
 */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const known = new Set(snapshot.protocols.map((p) => p.slug));
  const seen = new Set<string>();
  for (const r of board) {
    if (!known.has(r.slug)) return `${r.slug} is not a protocol in the snapshot`;
    if (seen.has(r.slug)) return `${r.slug} appears twice on the board`;
    seen.add(r.slug);
  }
  const missing = snapshot.watchlist.filter((s) => !seen.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd >= board[i - 1]!.implied_value_usd) return `row ${i + 1} does not sit strictly below row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > MODEL.value_cap_usd) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.trim().length < 20 || s.trim().length > 600) return `${r.slug} has a farm step of ${s.trim().length} characters`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
