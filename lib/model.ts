// Token Radar's value model, "radar-2": one sealed snapshot in, one ranked board out.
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
//   multiple   = the MEDIAN mcap_usd / tvl_usd across the protocol's own category, taken over
//                that category's protocols WITH a token (tvl > 0, mcap > 0). A category needs at
//                least MIN_COMPS comparables; with fewer, the row falls back to the global median
//                across all token protocols. The per-row multiple and its comp count are recorded
//                on the row, and the whole table is exposed in data.js so the dashboard can show it.
//   base       = tvl_usd x multiple
//   growth     = clamp(change_7d, -60, +120) per cent; a null change counts as 0
//   growthMult = 1 + (growth / 100) x GROWTH_WEIGHT (0.5, so a +100% week adds 50%)
//                (the task's fraction form, clamp(change_7d / 100, -0.60, +1.20), is the same
//                arithmetic; the constants are kept in per-cent form because the dashboard
//                displays them with a % sign)
//   maturity   = 0.70 + 0.30 x min(age_days, 1460) / 1460, where age_days runs from listed_at to
//                the snapshot's as_of date; an unknown listed_at counts as 365 days. A protocol
//                that has run longer with no token has proven it can hold value without one.
//   implied    = min(VALUE_CAP_USD, max(1, round(base x growthMult x maturityMult)))
//
// Ranking is by implied value, highest first. Exact ties are broken deterministically by slug,
// and any remaining exact tie is broken by subtracting $1 per step while walking down the board
// (floor $1), so ranks are exactly 1..N and implied values strictly decrease -- a board that
// ranks nothing is not a ranking. The $1 step is a tie-break only; it never changes a row's
// order against a row with a genuinely different value.
//
// FARM PLANS
// Each row carries 5 steps, generated from the protocol's own record (category, chains, TVL,
// age): a setup step, the category's core action, a weekly qualifying action, a hold window and
// a safe-claim step. Every step states what it costs and how long it takes. No step invents a
// token, a points program or an airdrop promise: the snapshot records no token for these
// protocols, so the steps are positioning IF a token launches one day, never a promise that one
// will. Say "records no token", never "has no token": the record is not proof.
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
    they are computed from the snapshot (see categoryMultiples) and exposed beside these. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  min_comps: number;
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
  min_comps: 3,
  value_cap_usd: 100_000_000_000_000,
};

/** The model's version label: the dashboard names it and the data file carries it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the dashboard's Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** One comparable protocol behind a category multiple: the market's own figures, not model output. */
export interface CategoryComp {
  slug: string;
  name: string;
  tvl_usd: number;
  mcap_usd: number;
  multiple: number;
}

/** One category's comparable multiple: the median mcap/TVL of its token protocols, with the
    comparables themselves listed so the dashboard can show the evidence behind the number. */
export interface CategoryMultiple {
  category: string;
  multiple: number;
  comps: CategoryComp[];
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
  farm_steps: string[];
  on_watchlist: boolean;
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
  categories: CategoryMultiple[];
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

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/**
 * The category comparables: for each category, the median mcap/TVL across that category's
 * protocols with a token (tvl > 0, mcap > 0). Categories with fewer than MIN_COMPS comparables
 * fall back to the global median across all token protocols; the table records the multiple the
 * row actually uses and how many comparables stood behind it. Table order is by category name,
 * so the output is deterministic.
 */
export function categoryMultiples(snapshot: Snapshot): { table: CategoryMultiple[]; globalMultiple: number; globalComps: number } {
  const byCategory = new Map<string, SnapshotProtocol[]>();
  const all: number[] = [];
  for (const p of snapshot.protocols) {
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) continue;
    all.push(p.mcap_usd / p.tvl_usd);
    if (p.category !== null) {
      const arr = byCategory.get(p.category) ?? [];
      arr.push(p);
      byCategory.set(p.category, arr);
    }
  }
  if (all.length === 0) throw new SnapshotError('snapshot.json has no protocol with a token to compare against');
  const globalMultiple = round6(median(all));
  const table: CategoryMultiple[] = [...byCategory.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([category, members]) => {
      const ratios = members.map((p) => (p.mcap_usd as number) / p.tvl_usd);
      const comps: CategoryComp[] = [...members]
        .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
        .map((p) => ({
          slug: p.slug,
          name: p.name,
          tvl_usd: p.tvl_usd,
          mcap_usd: p.mcap_usd as number,
          multiple: round6((p.mcap_usd as number) / p.tvl_usd),
        }));
      return {
        category,
        multiple: ratios.length >= MODEL.min_comps ? round6(median(ratios)) : globalMultiple,
        comps,
      };
    });
  return { table, globalMultiple, globalComps: all.length };
}

/** The multiple a category's row uses, with its comp count (global fallback when it has none). */
function multipleFor(category: string | null, table: CategoryMultiple[], globalMultiple: number): { multiple: number; comps: number } {
  if (category === null) return { multiple: globalMultiple, comps: 0 };
  const entry = table.find((t) => t.category === category);
  if (entry === undefined) return { multiple: globalMultiple, comps: 0 };
  return { multiple: entry.multiple, comps: entry.comps.length };
}

/** Whether a protocol's record carries no token at all: no market cap, no CoinGecko id, no symbol. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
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

/** The multipliers and the implied value one protocol gets under the model. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  table: CategoryMultiple[],
  globalMultiple: number,
): { implied: number; multiple: number; comps: number; base: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const { multiple, comps } = multipleFor(protocol.category, table, globalMultiple);
  const rawGrowth = typeof protocol.change_7d === 'number' && Number.isFinite(protocol.change_7d) ? protocol.change_7d : 0;
  const growthPct = Math.min(MODEL.growth_cap, Math.max(MODEL.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * MODEL.growth_weight;
  const ageForModel = age ?? MODEL.unknown_age_days;
  const maturityMult = MODEL.maturity_floor + (Math.min(Math.max(ageForModel, 0), MODEL.maturity_days) / MODEL.maturity_days) * MODEL.maturity_range;
  const base = protocol.tvl_usd * multiple;
  const implied = Math.min(MODEL.value_cap_usd, Math.max(1, Math.round(base * growthMult * maturityMult)));
  return { implied, multiple, comps, base, growthMult, maturityMult, age };
}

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
  return '~$0.50 of gas';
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
      text: `Do one qualifying action each week, such as a deposit, a swap, a borrow or a vote, so the wallet shows repeated use rather than a single deposit.`,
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

/** The protocols the board ranks, strongest first, with ranks 1..N and strictly decreasing values. */
export function buildBoard(snapshot: Snapshot): BoardRow[] {
  const { table, globalMultiple } = categoryMultiples(snapshot);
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
    const v = impliedValue(p, snapshot.as_of, table, globalMultiple);
    return { p, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  // Tie-break: walk down the board subtracting $1 per step where two values would otherwise be
  // equal, so implied values strictly decrease. Floor $1; on this snapshot no tie needs it, but
  // the rule is part of the model, not an afterthought.
  let prev = Number.POSITIVE_INFINITY;
  return scored.map((s, i) => {
    let implied = s.implied;
    if (implied >= prev) implied = Math.max(1, prev - 1);
    prev = implied;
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
      multiple_comps: s.comps,
      base_value_usd: Math.round(s.base),
      growth_mult: round4(s.growthMult),
      maturity_mult: round4(s.maturityMult),
      farm_steps: farmSteps(s.p, s.age).map(stepText),
      on_watchlist: snapshot.watchlist.includes(s.p.slug),
    };
  });
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot);
  const { table, globalMultiple, globalComps } = categoryMultiples(snapshot);
  const live = liveRows(snapshot);
  const methodology =
    `radar-2: implied value = TVL x the median mcap/TVL of the protocol's own category among ` +
    `protocols that already trade (at least ${MODEL.min_comps} comparables, else the global median ` +
    `${globalMultiple} from ${globalComps} token protocols), x a growth factor from the 7-day TVL ` +
    `change (clamped -60% to +120%, half weight) x a maturity factor from days listed (0.70 for a ` +
    `new listing rising to 1.00 at 4 years; an unknown listing date counts as 365 days). The board ` +
    `ranks ${board.length} protocols whose snapshot record carries no market cap, no CoinGecko id ` +
    `and no symbol, excluding the watchlist rule's generic non-candidates (centralised exchanges, ` +
    `bridges, liquid staking and restaking, versioned pools, wrapped or staked products). Farm steps ` +
    `are positioning in case a token launches; nothing here promises an airdrop.`;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    floor_usd: snapshot.floor_usd,
    model: MODEL_VERSION,
    constants: MODEL,
    categories: table,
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
