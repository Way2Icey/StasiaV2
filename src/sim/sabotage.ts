// Striking a house where it makes its living. A network inside a house finds out where it makes things and
// which lanes its convoys run; with that, the Spymaster can stop a site (a stoppage, the machinery broken) or
// blow it up, and the Grand Master can put unmarked ships on one of its lanes to take its convoys. Each costs
// the target what the site makes, for a while: a forge with no ore, legions with no bread. Each risks being
// traced: a house that learns who did it does not forget, and one already near war may go to it.
import { Rng } from './rng';
import { absoluteCycle, addCycles, CYCLES_PER_PHASE } from './time';
import { econ, heldSectors } from './economy';
import { seatHolder } from './query';
import { houseName, shiftRegard } from './archon';
import { logRecord } from './records';
import { ensureIntel } from './turning';
import { atWarWith, networkIn } from './networks';
import { ESTATE_SITES, quarterKind, SITE_KIND_LABEL, type SiteKind } from '../data/sites';
import { QUARTER_ECONOMY, RESOURCE_LABEL, type Resource } from '../data/economy';
import type { World } from './types';
import { copyWorld } from './copy';
import { addDeed } from './legacy';

export interface Site {
  id: string;
  house: string;
  name: string;
  kind: SiteKind;
  /** What it makes each Phase (positive flows only). */
  flow: Partial<Record<Resource, number>>;
  note: string;
  /** Where it is: a quarter of a held sector, or the holdings beyond the capital. */
  sectorId?: string;
  quarterId?: string;
}

/** What our people know about a house's living. */
export interface Known { sites: string[]; lanes: Record<string, number>; since?: import('./time').GameDate }

export type StrikeKind = 'stop' | 'blast';
export const STRIKE: Record<StrikeKind, { label: string; cost: number; components: number; phases: number; cut: number; odds: number; traced: number; regard: number }> = {
  stop: { label: 'Stop it', cost: 700, components: 0, phases: 3, cut: 0.6, odds: 0.65, traced: 0.25, regard: -12 },
  blast: { label: 'Blow it up', cost: 1800, components: 4, phases: 6, cut: 1, odds: 0.5, traced: 0.45, regard: -30 },
};

/** Every site a house makes things at. */
export function sitesOf(w: World, house: string): Site[] {
  const out: Site[] = [];
  for (const s of heldSectors(w, house)) for (const q of s.quarters) {
    const def = QUARTER_ECONOMY[q.name];
    if (!def) continue;
    const flow = Object.fromEntries(Object.entries(def.flow).filter(([, v]) => (v as number) > 0)) as Partial<Record<Resource, number>>;
    const kind = Object.keys(flow).length ? quarterKind(def.flow, q.name) : null;
    if (kind) out.push({ id: `q:${q.id}`, house, name: q.name, kind, flow, note: `In ${s.name}.`, sectorId: s.id, quarterId: q.id });
  }
  for (const d of ESTATE_SITES[house] ?? []) out.push({ id: `e:${house}:${d.key}`, house, name: d.name, kind: d.kind, flow: d.flow, note: `${d.note} Beyond the capital.` });
  return out;
}

export function knownOf(w: World, house: string): Known {
  return (ensureIntel(w).known ??= {})[house] ??= { sites: [], lanes: {} };
}
export const knownSites = (w: World, house: string): Site[] => { const k = w.intel?.known?.[house]; return k ? sitesOf(w, house).filter((s) => k.sites.includes(s.id)) : []; };
export const knownLanes = (w: World, house: string): string[] => Object.keys(w.intel?.known?.[house]?.lanes ?? {});

/** Struck: how much of a site's output is lost now, 0..1. */
export function struck(w: World, siteId: string): { cut: number; until: number } | null {
  const s = w.intel?.struck?.[siteId];
  return s && s.until > absoluteCycle(w.date) ? s : null;
}

const craft = (w: World, h: string) => seatHolder(w, h, 'spymaster')?.stats.intrigue ?? 6;

/** The odds a strike comes off, and that it is traced to us. */
export function strikeTerms(w: World, siteId: string, kind: StrikeKind): { odds: number; traced: number; cost: number; components: number } {
  const h = siteHouse(w, siteId);
  const P = w.playerHouseId;
  const net = networkIn(w, h);
  const def = STRIKE[kind];
  const war = atWarWith(w, P, h);
  const edge = (craft(w, P) - craft(w, h)) * 0.02 + (net ? net.depth * 0.06 : 0);
  const odds = Math.max(0.05, Math.min(0.9, (def.odds + edge) * (war ? 0.75 : 1)));
  const traced = Math.max(0.05, Math.min(0.85, def.traced - edge * 0.6 + (war ? 0.1 : 0)));
  return { odds: Math.round(odds * 100) / 100, traced: Math.round(traced * 100) / 100, cost: def.cost, components: def.components };
}

function siteHouse(w: World, siteId: string): string {
  if (siteId.startsWith('e:')) return siteId.split(':')[1]!;
  const qid = siteId.slice(2);
  for (const p of Object.values(w.planets)) for (const s of p.sectors) if (s.quarters.some((q) => q.id === qid)) return p.houseId ?? '';
  return '';
}

export function cannotStrike(w: World, siteId: string, kind: StrikeKind): string | null {
  const P = w.playerHouseId;
  const h = siteHouse(w, siteId);
  if (!h || h === P) return 'Choose a site of another house.';
  if (!seatHolder(w, P, 'spymaster')) return 'We have no Spymaster.';
  const net = networkIn(w, h);
  if (!net || net.ready > absoluteCycle(w.date)) return `We need people inside House ${houseName(w, h)} first.`;
  if (!w.intel?.known?.[h]?.sites.includes(siteId)) return 'Our people have not found it yet.';
  if (struck(w, siteId)) return 'It is already down.';
  const last = w.intel?.strikeCool?.[h];
  if (last && absoluteCycle(w.date) - last < CYCLES_PER_PHASE * 2) return `House ${houseName(w, h)} is on its guard: wait a Phase or two.`;
  const t = strikeTerms(w, siteId, kind);
  const e = econ(w, P);
  if (e.stock.othes < t.cost) return `It costs ${t.cost.toLocaleString('en-US')} othes.`;
  if (e.stock.components < t.components) return `The charges need ${t.components} components.`;
  return null;
}

/** Strike a site: paid at once; it comes off or it doesn't, and either way it may be traced. */
export function strikeSite(input: World, siteId: string, kind: StrikeKind): World {
  const why = cannotStrike(input, siteId, kind);
  if (why) throw new Error(why);
  const w = copyWorld(input);
  const rng = new Rng(w.rng);
  const P = w.playerHouseId;
  const h = siteHouse(w, siteId);
  const site = sitesOf(w, h).find((s) => s.id === siteId)!;
  const def = STRIKE[kind];
  const t = strikeTerms(w, siteId, kind);
  econ(w, P).stock.othes -= t.cost;
  if (t.components) econ(w, P).stock.components -= t.components;
  const intel = ensureIntel(w);
  (intel.strikeCool ??= {})[h] = absoluteCycle(w.date);
  const H = houseName(w, h);
  const hit = rng.chance(t.odds);
  const traced = rng.chance(hit ? t.traced : t.traced * 1.3);
  const effects = [`−${t.cost.toLocaleString('en-US')} othes${t.components ? `, −${t.components} components` : ''}`];
  if (hit) {
    const until = absoluteCycle(w.date) + def.phases * CYCLES_PER_PHASE;
    (intel.struck ??= {})[siteId] = { cut: def.cut, until };
    // The house loses what the site makes, for as long as it is down.
    const flow = Object.fromEntries(Object.entries(site.flow).map(([r, v]) => [r, -Math.round((v as number) * def.cut)]));
    econ(w, h).boons = [...(econ(w, h).boons ?? []), { id: `sab${w.nextId++}`, label: `${site.name} ${kind === 'blast' ? 'in ruins' : 'stopped'}`, flow, until: addCycles(w.date, def.phases * CYCLES_PER_PHASE) }];
    if (site.sectorId && kind === 'blast') { const sec = Object.values(w.planets).flatMap((p) => p.sectors).find((s) => s.id === site.sectorId); if (sec) sec.unrest = Math.min(100, sec.unrest + 20); }
    const lost = Object.entries(site.flow).map(([r, v]) => `${Math.round((v as number) * def.cut).toLocaleString('en-US')} ${RESOURCE_LABEL[r as Resource].toLowerCase()}`).join(', ');
    effects.push(`House ${H} loses ${lost} a Phase for ${def.phases} Phases`);
    logRecord(w, { kind: 'intrigue', type: 'intrigue', severity: 2, seat: 'spymaster', houseIds: [P, h], text: kind === 'blast' ? `${site.name} of House ${H} burns. Our people were never there.` : `${site.name} of House ${H} has stopped: broken machinery, a stoppage nobody can explain.`, effects });
  } else {
    logRecord(w, { kind: 'intrigue', type: 'intrigue', severity: 2, seat: 'spymaster', houseIds: [P, h], text: `Our people could not do it at ${site.name}: the guards were changed, or someone talked.`, effects });
  }
  // Who did it is remembered: in secret, inside the house, unless it is traced.
  const spy = seatHolder(w, P, 'spymaster');
  const deed = kind === 'blast' ? `the burning of ${site.name}` : `the wrecking of ${site.name}`;
  if (hit && !traced && spy) addDeed(w, spy.id, 'shadow', `Brought about ${deed}, House ${H}'s, and no one outside the house knows`, 2, true);
  if (traced) {
    if (spy) addDeed(w, spy.id, 'infamy', `Blamed for ${deed}${hit ? '' : ', which failed'}`, hit ? 2 : 1);
    const ruler = w.houses[P]?.rulerId;
    if (ruler && hit) addDeed(w, ruler, 'infamy', `Ordered ${deed}, House ${H}'s`, 1);
    shiftRegard(w, h, P, def.regard * (hit ? 1 : 0.6));
    intel.wrongs.push({ by: P, against: h, text: kind === 'blast' ? `They blew up ${site.name}.` : `They wrecked ${site.name}.`, year: w.date.year });
    // Found out: the network that made it possible is the first thing they look for.
    const net = networkIn(w, h);
    if (net && rng.chance(0.5)) { net.burned = true; }
    logRecord(w, { kind: 'intrigue', type: 'intrigue', severity: 3, seat: 'spymaster', houseIds: [P, h], text: `House ${H} knows it was us${net?.burned ? ', and has rolled up our people inside it' : ''}.`, effects: [`House ${H}'s regard for us falls`] });
  }
  w.rng = rng.state;
  return w;
}

/** Each Phase: our networks find out where their houses make things and which lanes their convoys run. */
export function advanceSabotage(w: World, rng: Rng): void {
  const P = w.playerHouseId;
  for (const n of w.intel?.networks ?? []) {
    if (n.burned || n.for !== P || n.ready > absoluteCycle(w.date)) continue;
    const k = knownOf(w, n.house);
    const unknown = sitesOf(w, n.house).filter((s) => !k.sites.includes(s.id));
    const found = unknown.slice(0, n.depth >= 2 ? unknown.length : 1 + (rng.chance(0.4) ? 1 : 0));
    for (const s of found) k.sites.push(s.id);
    // Their convoys' lanes: a deep network knows every run; a new one hears of some.
    const fresh: string[] = [];
    for (const c of Object.values(w.lanes?.convoys ?? {})) {
      if (c.owner !== n.house || !rng.chance(n.depth >= 2 ? 1 : 0.4)) continue;
      if (!k.lanes[c.lane]) fresh.push(c.lane);
      k.lanes[c.lane] = (k.lanes[c.lane] ?? 0) + 1;
    }
    if (found.length || fresh.length) {
      const H = houseName(w, n.house);
      const what = [found.length ? `${found.length === 1 ? found[0]!.name : `${found.length} of its sites`} (${found.map((s) => SITE_KIND_LABEL[s.kind].toLowerCase()).join(', ')})` : '', fresh.length ? `${fresh.length} of the lanes its convoys run` : ''].filter(Boolean).join(', and ');
      logRecord(w, { kind: 'intrigue', type: 'intrigue', severity: 1, seat: 'spymaster', houseIds: [P, n.house], text: `Our people inside House ${H} have found ${what}.` });
    }
  }
  // Struck sites come back.
  for (const [id, s] of Object.entries(w.intel?.struck ?? {})) if (s.until <= absoluteCycle(w.date)) delete w.intel!.struck![id];
}

/** The lanes a house's convoys run that our people know of: where unmarked ships can wait for them. */
export function cannotRaidLane(w: World, laneId: string, target: string): string | null {
  if (!target || target === w.playerHouseId) return 'Choose a house to raid.';
  if (!knownLanes(w, target).includes(laneId)) return `Our people have not seen House ${houseName(w, target)}'s convoys on that lane.`;
  return null;
}

/** Unmarked ships take a convoy: the chance they are recognised. */
export function raidTraced(w: World, target: string): number {
  return Math.max(0.08, Math.min(0.6, 0.2 + (craft(w, target) - craft(w, w.playerHouseId)) * 0.015));
}

/** Their convoy taken by our unmarked ships: what it costs them, and whether they find out who. */
export function takenByRaid(w: World, rng: Rng, target: string, laneName: string): void {
  const P = w.playerHouseId;
  if (!rng.chance(raidTraced(w, target))) return;
  shiftRegard(w, target, P, -15);
  const gm = seatHolder(w, P, 'grandMaster');
  if (gm) addDeed(w, gm.id, 'infamy', `Sent unmarked ships against House ${houseName(w, target)}'s convoys`, 1);
  ensureIntel(w).wrongs.push({ by: P, against: target, text: `Their ships, unmarked, took our convoy on the ${laneName} lane.`, year: w.date.year });
  logRecord(w, { kind: 'intrigue', type: 'intrigue', severity: 3, seat: 'grandMaster', houseIds: [P, target], text: `A crew of ours was recognised taking House ${houseName(w, target)}'s convoy on the ${laneName} lane. They know whose the unmarked ships are.` });
}

