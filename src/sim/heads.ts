// The council's heads-up: each councillor watches their own part of the house and speaks before it bites.
// The Steward on the stores, the treasury and the markets; the Grand Master on the lanes; the Spymaster on
// what our people inside other houses have found to hit. Worked out live for the Hall, and said aloud (once,
// in the record) when something first needs saying or gets worse.
import { econ, netPerPhase, phaseLedger, quotaFor, buyPrice, sellPrice, RESERVE } from './economy';
import { seatHolder } from './query';
import { logRecord } from './records';
import { houseName } from './archon';
import { absoluteCycle, CYCLES_PER_ORBIT, CYCLES_PER_PHASE } from './time';
import { networksOf } from './networks';
import { knownLanes, knownSites, struck } from './sabotage';
import { LANE_BY_ID, laneName } from './lanes';
import { BASE_PRICE, GOODS, RESOURCE_LABEL, type Good, type Resource } from '../data/economy';
import type { LedgerLine, World } from './types';

export interface HeadsUp {
  key: string;
  seat: 'steward' | 'grandMaster' | 'spymaster';
  /** 1 worth knowing, 2 act soon, 3 act now. */
  level: 1 | 2 | 3;
  title: string;
  text: string;
  /** Where to deal with it. */
  go?: { kind: 'economy' } | { kind: 'exchange' } | { kind: 'lanes'; view?: 'lanes' } | { kind: 'intel' } | { kind: 'war' };
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const lower = (r: Resource) => RESOURCE_LABEL[r].toLowerCase();
/** Metals, provisions and components are many; othes, navisium and fuel are one store. */
const many = (r: Resource) => r === 'metals' || r === 'provisions' || r === 'components';
const v = (r: Resource, one: string, more: string) => (many(r) ? more : one);
const SYSTEM: Partial<Record<LedgerLine['kind'], string>> = { quarter: 'the holdings', food: 'feeding the people', forces: 'the forces at home', war: 'the war', stipend: 'the court and council', develop: 'building', mission: 'passages and watches', quota: 'the Numarade' };

/** What the council would tell us now, gravest first. */
export function councilHeadsUp(w: World): HeadsUp[] {
  const P = w.playerHouseId;
  const e = econ(w, P);
  const lines = phaseLedger(w, P);
  const net = netPerPhase(lines);
  net.navisium += quotaFor(w, P) / (CYCLES_PER_ORBIT / CYCLES_PER_PHASE);
  const out: HeadsUp[] = [];
  const topDraw = (r: Resource) => {
    const by = new Map<string, number>();
    for (const l of lines) if (l.resource === r && l.amount < 0) by.set(SYSTEM[l.kind] ?? l.label.toLowerCase(), (by.get(SYSTEM[l.kind] ?? l.label.toLowerCase()) ?? 0) + l.amount);
    const top = [...by.entries()].sort((a, b) => a[1] - b[1])[0];
    return top ? `${top[0]} (${fmt(-top[1])} a Phase)` : 'the house';
  };
  // The stores: how long each lasts at the rate it is going.
  for (const r of ['othes', ...GOODS] as Resource[]) {
    if (net[r] >= 0) continue;
    const phases = Math.max(0, e.stock[r]) / -net[r];
    if (phases >= 6) continue;
    const level = phases < 1.5 ? 3 : phases < 3.5 ? 2 : 1;
    const when = phases < 1 ? 'before the Phase is out' : `in about ${Math.max(1, Math.round(phases))} Phase${Math.round(phases) === 1 ? '' : 's'}`;
    const fix = r === 'othes' ? 'Cut what we pay out, raise taxes, or sell stores.' : seatHolder(w, P, 'steward') && (w.economy as { exchange?: { policy?: Partial<Record<Good, { buy?: string }>> } }).exchange?.policy?.[r as Good]?.buy === 'off' ? 'You have told me never to buy it: I will not, unless you say.' : 'I will buy what we lack while the othes last, at whatever the Exchange asks.';
    out.push({ key: `store:${r}`, seat: 'steward', level, title: `${RESOURCE_LABEL[r]} ${v(r, 'runs', 'run')} out ${when}`, text: `We hold ${fmt(e.stock[r])} and use ${fmt(-net[r])} more than we make each Phase; most of it goes on ${topDraw(r)}. ${fix}`, go: r === 'othes' ? { kind: 'economy' } : { kind: 'exchange' } });
  }
  // What we make: sectors whose unrest is cutting their quarters' output.
  const restless = Object.values(w.planets).filter((p) => p.houseId === P).flatMap((p) => p.sectors).filter((s) => s.unrest >= 40 && s.quarters.some((q) => lines.some((l) => l.quarterId === q.id && l.amount > 0))).sort((a, b) => b.unrest - a.unrest);
  if (restless.length === 1) {
    const s = restless[0]!;
    out.push({ key: `unrest:${s.id}`, seat: 'steward', level: s.unrest >= 70 ? 3 : 2, title: `${s.name} is restless`, text: `Unrest there is ${Math.round(s.unrest)}: its quarters make ${Math.round(s.unrest / 2)}% less than they could. Calm it before it costs more.`, go: { kind: 'economy' } });
  } else if (restless.length > 1) {
    const worst = restless[0]!;
    out.push({ key: 'unrest', seat: 'steward', level: worst.unrest >= 70 ? 3 : 2, title: `${restless.length} of our sectors are restless`, text: `${restless.slice(0, 4).map((s) => `${s.name} (${Math.round(s.unrest)})`).join(', ')}${restless.length > 4 ? ', and more' : ''}. Unrest cuts what their quarters make, by up to half. Calm them before it costs more.`, go: { kind: 'economy' } });
  }
  // The markets: a good time to sell what we have too much of, or to buy what we will need.
  for (const g of GOODS) {
    const sell = sellPrice(w, g, P), buy = buyPrice(w, P, g);
    const spare = e.stock[g] - RESERVE[g] * 3;
    if (spare > 0 && sell >= BASE_PRICE[g] * 1.35) out.push({ key: `sell:${g}`, seat: 'steward', level: 1, title: `${RESOURCE_LABEL[g]} ${v(g, 'sells', 'sell')} high`, text: `The Exchange pays ${sell.toFixed(1)} for ${lower(g)}, well above its usual ${BASE_PRICE[g]}. We have ${fmt(spare)} more than we need.`, go: { kind: 'exchange' } });
    const phases = net[g] < 0 ? Math.max(0, e.stock[g]) / -net[g] : Infinity;
    if (phases < 10 && buy <= BASE_PRICE[g] * 0.8) out.push({ key: `buy:${g}`, seat: 'steward', level: 1, title: `${RESOURCE_LABEL[g]} ${v(g, 'is', 'are')} cheap`, text: `It is ${buy.toFixed(1)} on the Exchange, below its usual ${BASE_PRICE[g]}, and ours will not last ten Phases. A good time to lay some in.`, go: { kind: 'exchange' } });
  }
  // Something of ours down, or our convoys being taken.
  for (const id of Object.keys(w.intel?.struck ?? {})) if (id.startsWith(`e:${P}:`) && struck(w, id)) out.push({ key: `hit:${id}`, seat: 'steward', level: 2, title: 'One of our sites is down', text: 'Someone broke it. Until it is repaired we make less than the ledger is used to.', go: { kind: 'economy' } });
  const recent = (w.lanes?.done ?? []).filter((c) => c.owner === P && (c.fate === 'taken' || c.fate === 'seized' || c.fate === 'lost') && absoluteCycle(w.date) - absoluteCycle(c.arrives) < CYCLES_PER_ORBIT);
  const byLane = new Map<string, number>();
  for (const c of recent) byLane.set(c.lane, (byLane.get(c.lane) ?? 0) + 1);
  for (const [lane, n] of byLane) if (n >= 2 && !(w.lanes?.watches ?? []).some((x) => x.house === P && x.lane === lane)) {
    const L = LANE_BY_ID[lane];
    out.push({ key: `lane:${lane}`, seat: 'grandMaster', level: n >= 3 ? 3 : 2, title: `The ${L ? laneName(w, L) : lane} lane is bleeding us`, text: `${n} of our convoys taken or lost there this Orbit. A watch would make our runs far safer.`, go: { kind: 'lanes', view: 'lanes' } });
  }
  // The Spymaster: what our people inside have found to hit.
  for (const n of networksOf(w)) {
    const sites = knownSites(w, n.house), lanes = knownLanes(w, n.house);
    if (!sites.length && !lanes.length) continue;
    const big = [...sites].sort((a, b) => Object.values(b.flow).reduce((x, y) => x + (y ?? 0), 0) - Object.values(a.flow).reduce((x, y) => x + (y ?? 0), 0))[0];
    out.push({ key: `spy:${n.house}`, seat: 'spymaster', level: 1, title: `We know where House ${houseName(w, n.house)} makes its living`, text: `${sites.length} of its sites${big ? ` (${big.name} the richest)` : ''}, and ${lanes.length} lane${lanes.length === 1 ? '' : 's'} its convoys run. If we want to hurt it, we can.`, go: { kind: 'intel' } });
  }
  return out.sort((a, b) => b.level - a.level);
}

/** Each Phase: say aloud what is new or worse since the council last spoke. */
export function advanceHeadsUp(w: World): void {
  // `heads[key]` is how grave it is now; `heads['said:' + key]` when it was last said and how grave, so a
  // warning that comes and goes is not said again within the Orbit (or the year, for the Spymaster's news)
  // unless it has got worse.
  const last = (w.heads ??= {});
  const now = councilHeadsUp(w);
  const at = absoluteCycle(w.date);
  const keys = new Set(now.map((h) => h.key));
  for (const h of now) {
    const was = last[h.key] ?? 0;
    last[h.key] = h.level;
    if (was >= h.level) continue;
    if (h.level < 2 && !h.key.startsWith('spy:')) continue;
    const said = last[`said:${h.key}`], saidLevel = last[`lv:${h.key}`] ?? 0;
    const quiet = h.key.startsWith('spy:') ? CYCLES_PER_ORBIT * 5 : CYCLES_PER_ORBIT;
    if (said !== undefined && at - said < quiet && h.level <= saidLevel) continue;
    last[`said:${h.key}`] = at; last[`lv:${h.key}`] = h.level;
    logRecord(w, { kind: 'council', type: 'economy', severity: h.level, seat: h.seat, houseIds: [w.playerHouseId], text: `${h.title}. ${h.text}` });
  }
  for (const k of Object.keys(last)) {
    if (k.startsWith('said:') || k.startsWith('lv:')) { const base = k.replace(/^(said|lv):/, ''); if (!keys.has(base) && at - (last[`said:${base}`] ?? 0) > CYCLES_PER_ORBIT * 5) delete last[k]; continue; }
    if (!keys.has(k)) delete last[k];
  }
}
