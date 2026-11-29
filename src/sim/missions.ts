// Missions: the house sends one of its people to do something somewhere.
// Milestone 2 has two kinds: Investigate (look into a person) and Scout
// (survey a world). Everything resolves turn by turn, deterministically.
import { AIM_LABEL } from './houses';
import { touch } from './circle';
import { rivalsFrom } from './grounds';
import { award, tally } from './careers';
import { offerPupil, pupilsFor } from './training';
import { logRecord } from './records';
import { afterMission, kindredOf, shiftBoth, synergy } from './relationships';
import { addGlory } from './ambitions';
import { Rng } from './rng';
import { isAway, missionsChanged } from './court';
import { ageOf } from './characters';
import { displayName, shortName } from './names';
import { findSector, seatHolder } from './query';
import { believed, knowledgeOf, learn, viewOf, type CharacterView } from './knowledge';
import { absoluteCycle, addCycles, CYCLES_PER_ORBIT, type GameDate } from './time';
import { SPECIES } from '../data/species';
import { attitude, relation, shiftRelation } from './relations';
import { canAfford, missionCost, pay } from './economy';
import { fieldSlots, MOOD_ON_RETURN, shiftMood, tiredOnLaunch, unwilling } from './mood';
import { discover, FIND_CHANCE } from './discovery';
import { mayLeadEnvoy } from './politics';
import { counselled, COUNSEL_BONUS, isAgent } from './household';
import { newsSinceLastLook, rivalFind } from './growth';
import { FLAGS_BY_ID } from '../data/flags';
import { traitLabel } from '../data/traits';
import type { Approach, Character, Mission, MissionKind, Outcome, SpeciesId, World } from './types';
import { copyWorld } from './copy';

// ---------------------------------------------------------------- geography

const DISTANCES: Record<string, number> = {
  'alerion-prime|serath-reach': 6,
  'alerion-prime|torvann-ashfall': 10,
  'alerion-prime|shaaliin-lyreth': 8,
  'serath-reach|shaaliin-lyreth': 8,
  'serath-reach|torvann-ashfall': 10,
  'shaaliin-lyreth|torvann-ashfall': 10,
};

/** Travel time in cycles between two worlds (always even: whole turns). */
export function travelCycles(a: string, b: string): number {
  if (a === b) return 2;
  const key = [a, b].sort().join('|');
  return DISTANCES[key] ?? 10;
}

export const TASK_CYCLES: Record<MissionKind, Record<Approach, number>> = {
  investigate: { careful: 30, quick: 18 },
  scout: { careful: 24, quick: 12 },
  envoy: { careful: 24, quick: 12 },
};

export const MISSION_LABEL: Record<MissionKind, string> = {
  investigate: 'Investigate',
  scout: 'Scout',
  envoy: 'Envoy',
};

export const OUTCOME_LABEL: Record<Outcome, string> = {
  triumph: 'Triumph',
  success: 'Success',
  partial: 'Partial',
  failure: 'Failure',
  disaster: 'Disaster',
};

// ---------------------------------------------------------------- who and what

export function partyOf(m: Mission): string[] {
  return [m.leaderId, ...(m.companions ?? [])];
}

export function activeMissionOf(world: World, characterId: string): Mission | undefined {
  return Object.values(world.missions).find((m) => m.stage !== 'done' && partyOf(m).includes(characterId));
}

/** Most people a leader can take along. */
export const MAX_COMPANIONS = 2;
/** Near-adults (this share of adulthood) may lead a first command, with someone seasoned alongside. */
export const FIRST_COMMAND_AGE = 0.8;

const isYoung = (world: World, c: Character) => ageOf(c, world.date) < SPECIES[c.species].adulthood;
const hadFirstCommand = (world: World, c: Character) => (world.careers?.titles[c.id] ?? []).some((t) => t.title.startsWith('First command'));

/** Young people our teachers think ready to lead something small. */
export function readyForCommand(world: World, houseId: string): Character[] {
  return Object.values(world.characters).filter((c) => {
    if (!c.alive || c.houseId !== houseId || c.tier !== 'full' || hadFirstCommand(world, c)) return false;
    const a = ageOf(c, world.date) / SPECIES[c.species].adulthood;
    if (a < FIRST_COMMAND_AGE || a >= 1.2 || activeMissionOf(world, c.id)) return false;
    const taught = Object.values(world.training?.enrolments ?? {}).some((e) => e.studentId === c.id) || Object.keys(world.careers?.of[c.id] ?? {}).length > 0;
    return taught && (c.stats.leadership + c.stats.tactics + c.stats.perception) / 3 >= 8;
  });
}

export function activeMissions(world: World, houseId?: string): Mission[] {
  return Object.values(world.missions)
    .filter((m) => m.stage !== 'done' && (!houseId || m.houseId === houseId))
    .sort((a, b) => absoluteCycle(a.stageEnds) - absoluteCycle(b.stageEnds));
}

export function pastMissions(world: World, houseId?: string): Mission[] {
  return Object.values(world.missions)
    .filter((m) => m.stage === 'done' && (!houseId || m.houseId === houseId))
    .sort((a, b) => absoluteCycle(b.ended ?? b.launched) - absoluteCycle(a.ended ?? a.launched));
}

export interface Availability {
  ok: boolean;
  reason?: string;
  /** The Highroy can order them to go anyway. */
  forceable?: boolean;
}

/** Can this person go, and if they refuse, can the Highroy make them? */
export function availability(world: World, houseId: string, c: Character): Availability {
  const no = (reason: string, forceable = false): Availability => ({ ok: false, reason, forceable });
  if (!c.alive) return no('Dead');
  if (c.houseId !== houseId) return no('Not of your house');
  if (c.tier !== 'full') return no('Not someone you can send');
  if (ageOf(c, world.date) < SPECIES[c.species].adulthood * FIRST_COMMAND_AGE) return no('Too young');
  if (c.flags.some((f) => f.id === 'captive' || f.id === 'missing')) return no('Unaccounted for');
  if (activeMissionOf(world, c.id)) return no('Already on a mission');
  if (c.flags.some((f) => f.id === 'wounded')) return no('Wounded');
  if (c.flags.some((f) => f.id === 'ill')) return no('Ill');
  if (c.seat === 'highroy') return { ok: true };
  const why = unwilling(world, c);
  return why ? no(why, true) : { ok: true };
}

/** Why this person won't go of their own accord, or null if they will. */
export function cannotLead(world: World, houseId: string, c: Character): string | null {
  const a = availability(world, houseId, c);
  return a.ok ? null : a.reason!;
}

function checkGoer(world: World, spec: MissionSpec, c: Character): string | null {
  const a = availability(world, spec.houseId, c);
  if (a.ok) return null;
  if (a.forceable && spec.force?.includes(c.id)) return null;
  return a.reason!;
}

/** Missions out vs the field slots the retinue's mood allows. */
export function slotsFor(world: World, houseId: string): { used: number; total: number } {
  return { used: activeMissions(world, houseId).length, total: fieldSlots(world, houseId) };
}

/** The whole party's skill: the leader's, plus a quarter of each companion's. Those forced along give less. */
export function partySkill(kind: MissionKind, leader: Character, companions: Character[], forced: string[] = []): number {
  const f = (c: Character, full: number, grudging: number) => (forced.includes(c.id) ? grudging : full);
  // Counsel from the Elder sharpens the leader; an agent of the Spymaster knows the trade.
  const sharp = (counselled(leader) ? 1 + COUNSEL_BONUS : 1) * (kind === 'investigate' && isAgent(leader) ? 1.1 : 1);
  return skillFor(kind, leader) * f(leader, 1, 0.85) * sharp + companions.reduce((s, c) => s + skillFor(kind, c) * 0.25 * f(c, 1, 0.8), 0);
}

export function skillFor(kind: MissionKind, c: Character): number {
  const s = c.stats;
  if (kind === 'investigate') return s.intrigue * 0.45 + s.insight * 0.3 + s.perception * 0.25;
  if (kind === 'envoy') return s.diplomacy * 0.45 + s.eloquence * 0.3 + s.negotiation * 0.25;
  return s.perception * 0.4 + s.stealth * 0.3 + s.intellect * 0.3;
}

/** How well the leader suits the job, as a word. */
export function fitLabel(skill: number): string {
  if (skill >= 15) return 'Excellent';
  if (skill >= 12) return 'Good';
  if (skill >= 9) return 'Fair';
  return 'Poor';
}

export interface MissionSpec {
  kind: MissionKind;
  houseId: string;
  leaderId: string;
  targetId?: string;
  targetPlanetId?: string;
  targetHouseId?: string;
  /** Scout a particular sector (following a lead). */
  targetSectorId?: string;
  /** The lead being followed up. */
  leadId?: string;
  /** Up to two people going with the leader. */
  companions?: string[];
  /** People the Highroy orders to go against their wishes. */
  force?: string[];
  approach: Approach;
}

interface Resolved {
  leader: Character;
  companions: Character[];
  target?: Character;
  planetId: string;
  sectorId: string;
  targetHouseId: string;
}

function resolveSpec(world: World, spec: MissionSpec, checkLeader = true): Resolved | string {
  const leader = world.characters[spec.leaderId];
  if (!leader) return 'No such leader.';
  if (checkLeader) {
    const why = checkGoer(world, spec, leader);
    if (why) return why;
    if (spec.kind === 'envoy' && !mayLeadEnvoy(leader)) return 'Only the Speaker, an envoy of the house or the Highroy can lead an envoy mission.';
  }
  const companions = (spec.companions ?? []).map((id) => world.characters[id]).filter((c): c is Character => !!c);
  if (companions.length > MAX_COMPANIONS) return `At most ${MAX_COMPANIONS} can go with the leader.`;
  if (checkLeader && isYoung(world, leader)) {
    if (spec.kind === 'envoy') return 'Too young to speak for the house.';
    if (!companions.some((c) => !isYoung(world, c))) return 'A first command needs someone seasoned alongside.';
  }
  if (new Set([leader.id, ...companions.map((c) => c.id)]).size !== companions.length + 1) return 'Someone is listed twice.';
  if (checkLeader) {
    for (const c of companions) {
      const why = checkGoer(world, spec, c);
      if (why) return `${shortName(c.name)}: ${why}`;
    }
  }
  if (spec.kind === 'investigate') {
    const target = spec.targetId ? world.characters[spec.targetId] : undefined;
    if (!target || !target.alive) return 'No one to investigate.';
    if (target.id === leader.id) return 'They cannot investigate themselves.';
    return { leader, companions, target, planetId: target.location.planetId, sectorId: target.location.sectorId, targetHouseId: target.houseId };
  }
  if (spec.kind === 'envoy') {
    const h = spec.targetHouseId ? world.houses[spec.targetHouseId] : undefined;
    if (!h || h.id === spec.houseId) return 'Choose a house to visit.';
    spec = { ...spec, targetPlanetId: h.capitalPlanetId };
  }
  const planet = spec.targetPlanetId ? world.planets[spec.targetPlanetId] : undefined;
  if (!planet) return 'No world to scout.';
  const portRank = { none: 0, 'landing field': 1, spaceport: 2, starport: 3 } as const;
  const sector = planet.sectors.find((s) => s.id === spec.targetSectorId)
    ?? [...planet.sectors].sort((a, b) => portRank[b.port] - portRank[a.port])[0]!;
  return { leader, companions, planetId: planet.id, sectorId: sector.id, targetHouseId: planet.houseId };
}

// ---------------------------------------------------------------- odds

/** How hard the job is, judged from what `observer` believes (or the truth). */
function difficulty(world: World, kind: MissionKind, r: Resolved, observer: string | null): number {
  const houseIntrigue = world.houses[r.targetHouseId]?.personality.intrigue ?? 0.5;
  if (kind === 'scout') return houseIntrigue * 8 + 6;
  if (kind === 'envoy') {
    const h = world.houses[r.targetHouseId]!;
    const regard = relation(world, h.id, r.leader.houseId);
    return 6 + h.personality.isolation * 8 + Math.max(0, -regard) / 8 + (h.tier === 'great' ? 2 : 0);
  }
  const t = r.target!;
  let discretion = t.hidden.discretion;
  let insight = t.stats.insight;
  let perception = t.stats.perception;
  if (observer) {
    const v = viewOf(world, observer, t);
    discretion = v.hidden ? believed(v.hidden.discretion) : 10;
    insight = believed(v.stats.insight);
    perception = believed(v.stats.perception);
  }
  const paranoid = t.traits.some((x) => x.id === 'paranoid') && (!observer || viewOf(world, observer, t).traits.some((x) => x.id === 'paranoid')) ? 3 : 0;
  return discretion * 0.5 + insight * 0.3 + perception * 0.2 + paranoid + houseIntrigue * 4;
}

function watcherSkill(world: World, r: Resolved): number {
  const spy = seatHolder(world, r.targetHouseId, 'spymaster');
  const spyEye = spy ? (spy.stats.insight + spy.stats.perception) / 2 : 8;
  const own = r.target ? r.target.stats.perception * 0.8 : 0;
  // Counter-intelligence: a spymaster watching their own house, and patrols.
  const tasks = world.courts?.[r.targetHouseId]?.tasks;
  const bonus = (tasks?.spymaster?.task === 'watchHouse' && spy ? 3 : 0) + (tasks?.grandMaster?.task === 'patrol' ? 1.5 : 0);
  return Math.max(spyEye, own) + bonus;
}

function detectionChance(world: World, r: Resolved, approach: Approach, watcher = watcherSkill(world, r)): number {
  const sneak = (r.leader.stats.stealth + r.leader.stats.deception) / 2;
  // A bigger party is easier to spot.
  const p = (0.02 + Math.max(0, watcher - sneak) * 0.007) * (1 + 0.25 * r.companions.length);
  return Math.min(0.5, approach === 'quick' ? p * 2 : p);
}

function progressRoll(rng: Rng, skill: number, diff: number, approach: Approach): number {
  const g = Math.max(0, skill - diff * 0.5 + rng.gauss() * 2.5);
  return g * (approach === 'quick' ? 1.5 : 1);
}

function outcomeFor(progress: number, noticed: boolean): Outcome {
  let o: Outcome = progress >= 40 ? 'triumph' : progress >= 25 ? 'success' : progress >= 12 ? 'partial' : 'failure';
  if (noticed && o === 'triumph') o = 'success';
  else if (noticed && o === 'success' && progress < 40) o = 'partial';
  return o;
}

export interface Forecast {
  ok: true;
  travel: number;
  task: number;
  total: number;
  returns: GameDate;
  fit: string;
  /** Chance of success or better, 0..1, as the house judges it. */
  success: number;
  /** Chance of being noticed at some point. */
  noticed: number;
  /** How confident the estimate is, from what is known about the target. */
  confidence: string;
  /** Othes it costs to send them. */
  cost: number;
  affordable: boolean;
  /** Field slots in use and available. */
  slots: { used: number; total: number };
  /** Leader just back: they'll go, but grumble. */
  tired: boolean;
}

export function forecast(world: World, spec: MissionSpec): Forecast | { ok: false; reason: string } {
  const r = resolveSpec(world, spec);
  if (typeof r === 'string') return { ok: false, reason: r };
  const travel = travelCycles(r.leader.location.planetId, r.planetId);
  const task = TASK_CYCLES[spec.kind][spec.approach];
  const rolls = task / 2;
  const skill = partySkill(spec.kind, r.leader, r.companions, spec.force) * synergy(world, [r.leader.id, ...r.companions.map((c) => c.id)]);
  const diff = difficulty(world, spec.kind, r, spec.houseId);
  // The house guesses the watchers from what it knows of the target's spymaster.
  const p = spec.kind === 'envoy' ? 0 : detectionChance(world, r, spec.approach);
  const rng = Rng.fromSeed(`forecast|${spec.kind}|${spec.leaderId}|${spec.targetId ?? spec.targetPlanetId ?? spec.targetHouseId}|${spec.approach}`);
  let good = 0;
  const N = 300;
  for (let i = 0; i < N; i++) {
    let prog = 0;
    let noticed = false;
    for (let k = 0; k < rolls; k++) {
      prog += progressRoll(rng, skill, diff, spec.approach);
      if (!noticed && rng.chance(p)) noticed = true;
    }
    const o = outcomeFor(prog, noticed);
    if (o === 'triumph' || o === 'success') good++;
  }
  const depth = spec.kind === 'investigate' && r.target ? knowledgeOf(world, spec.houseId, r.target.id).depth : spec.kind === 'envoy' ? knowledgeOf(world, spec.houseId, world.houses[r.targetHouseId]?.rulerId ?? '').depth : 50;
  return {
    ok: true,
    travel,
    task,
    total: travel * 2 + task,
    returns: addCycles(world.date, travel * 2 + task),
    fit: fitLabel(skill),
    success: good / N,
    noticed: 1 - Math.pow(1 - p, rolls),
    confidence: depth >= 60 ? 'Firm' : depth >= 30 ? 'Rough' : 'A guess',
    cost: missionCost(spec.kind, spec.approach),
    affordable: canAfford(world, spec.houseId, { othes: missionCost(spec.kind, spec.approach) }),
    slots: slotsFor(world, spec.houseId),
    tired: [r.leader, ...r.companions].some((c) => tiredOnLaunch(world, c)),
  };
}

// ---------------------------------------------------------------- launching

/** Send someone out. Returns a new world (input untouched) and the mission id. */
export function launchMission(input: World, spec: MissionSpec): { world: World; id: string } {
  const world = copyWorld(input);
  const id = launchInPlace(world, spec);
  return { world, id };
}

/** Launch on a world already cloned for this turn (used by rival houses). */
export function launchInPlace(world: World, spec: MissionSpec): string {
  const r = resolveSpec(world, spec);
  if (typeof r === 'string') throw new Error(r);
  const cost = missionCost(spec.kind, spec.approach);
  if (!canAfford(world, spec.houseId, { othes: cost })) throw new Error('Not enough othes.');
  const slots = slotsFor(world, spec.houseId);
  if (slots.used >= slots.total) throw new Error('Every field slot is taken.');
  const party = [r.leader, ...r.companions];
  const forced = party.filter((c) => !availability(world, spec.houseId, c).ok).map((c) => c.id);
  for (const c of party) if (tiredOnLaunch(world, c)) shiftMood(c, -3);
  // Ordered out against their wishes: they go, and they remember.
  for (const id of forced) { const c = world.characters[id]!; shiftMood(c, -10); c.hidden.loyalty = Math.max(1, c.hidden.loyalty - 0.5); }
  // Riding out with the Highroy himself is an honour.
  if (r.leader.seat === 'highroy') for (const c of r.companions) if (!forced.includes(c.id)) shiftMood(c, 3);
  const travel = travelCycles(r.leader.location.planetId, r.planetId);
  const task = TASK_CYCLES[spec.kind][spec.approach];
  const id = `m${world.nextId++}`;
  if (world.economy) pay(world, spec.houseId, { othes: cost }, `${MISSION_LABEL[spec.kind]}: ${shortName(r.leader.name)}`, 'mission');
  const where = placeName(world, r.sectorId);
  const m: Mission = {
    id,
    kind: spec.kind,
    houseId: spec.houseId,
    leaderId: r.leader.id,
    targetId: r.target?.id,
    targetHouseId: spec.kind === 'envoy' ? r.targetHouseId : undefined,
    targetPlanetId: r.planetId,
    targetSectorId: r.sectorId,
    approach: spec.approach,
    leadId: spec.leadId,
    companions: r.companions.map((c) => c.id),
    forced,
    stage: 'travel',
    launched: world.date,
    stageEnds: addCycles(world.date, travel),
    travelCycles: travel,
    taskCycles: task,
    origin: { ...r.leader.location },
    progress: 0,
    rolls: 0,
    noticed: false,
    leaderKnowsNoticed: false,
    log: [],
  };
  // Kindred spirits seek each other out: if there is room, the leader's naturally comes along.
  if (m.companions!.length < MAX_COMPANIONS) {
    const inParty = new Set([...party.map((c) => c.id)]);
    const k = kindredOf(world, r.leader.id, (c) => !inParty.has(c.id) && c.seat !== 'highroy' && !isYoung(world, c) && availability(world, spec.houseId, c).ok && !isAway(world, c.id));
    const roll = Rng.fromSeed(`kin|${id}|${world.date.year}|${world.date.cycle}`);
    if (k && roll.chance(0.6)) {
      m.companions!.push(k.c.id);
      party.push(k.c);
      m.log.push({ date: world.date, text: `${shortName(k.c.name)} comes too, unasked: they and ${shortName(r.leader.name)} are kindred spirits (${k.why}).` });
      shiftBoth(world, r.leader.id, k.c.id, 3, `kindred spirits: ${k.why}`);
    }
  }
  if (isYoung(world, r.leader) && !hadFirstCommand(world, r.leader)) m.log.push({ date: world.date, text: `${shortName(r.leader.name)}'s first command.` });
  // A teacher does not leave their pupils behind: their personal charges go too.
  const pupils = pupilsFor(world, party.map((c) => c.id));
  if (pupils.length) {
    m.pupils = pupils;
    m.log.push({ date: world.date, text: `${pupils.map((p) => shortName(world.characters[p]!.name)).join(' and ')} ${pupils.length > 1 ? 'come' : 'comes'} along to learn, as pupils do.` });
  }
  const withWhom = r.companions.length ? ` with ${r.companions.map((c) => shortName(c.name)).join(' and ')}` : '';
  m.log.push({ date: world.date, text: `${shortName(r.leader.name)} sets out${withWhom} for ${where}${spec.approach === 'quick' ? ', travelling light and fast' : ''}.` });
  for (const id of forced) m.log.push({ date: world.date, text: `${shortName(world.characters[id]!.name)} goes only because the Highroy ordered it.` });
  world.missions[id] = m;
  missionsChanged();
  for (const x of [m.leaderId, ...(m.companions ?? [])]) touch(world, x);
  if (m.houseId === world.playerHouseId) {
    // The academy's head may ask that one of the pupils go along.
    const rng = new Rng(world.rng);
    offerPupil(world, rng, id, (c) => skillFor(m.kind, c));
    world.rng = rng.state;
    world.feed.push({
      date: world.date,
      kind: 'mission',
      text: `${displayName(r.leader.name)}${withWhom} leaves to ${describeJob(world, m)}.`,
      characterIds: party.map((c) => c.id),
      missionId: id,
    });
  }
  return id;
}

/** What the pupils who went along take from it: a lesson whatever happened, and sometimes a scar. */
const LEARN_CHANCE: Record<Outcome, number> = { triumph: 0.9, success: 0.75, partial: 0.55, failure: 0.45, disaster: 0.6 };
function pupilsLearn(world: World, rng: Rng, m: Mission, outcome: Outcome): string[] {
  const out: string[] = [];
  const stats: Record<MissionKind, (keyof Character['stats'])[]> = {
    investigate: ['intrigue', 'insight', 'perception'], scout: ['perception', 'tactics', 'stealth'], envoy: ['diplomacy', 'eloquence', 'insight'],
  } as Record<MissionKind, (keyof Character['stats'])[]>;
  for (const id of m.pupils ?? []) {
    const c = world.characters[id];
    if (!c?.alive) continue;
    c.lastMission = world.date;
    tally(world, id, 'missions');
    const pool = stats[m.kind] ?? ['perception'];
    if (rng.chance(LEARN_CHANCE[outcome] * (0.6 + c.hidden.potential / 25))) {
      const k = rng.pick(pool);
      c.stats[k] = Math.min(20, c.stats[k] + 1);
      out.push(`${shortName(c.name)} came back knowing more of ${String(k)} than they left with.`);
    }
    if (outcome === 'triumph') { addGlory(world, id, 1); shiftMood(c, 6); }
    if (outcome === 'disaster' && rng.chance(0.25)) {
      c.flags.push({ id: 'wounded', since: world.date, until: addCycles(world.date, CYCLES_PER_ORBIT / 2) });
      out.push(`${shortName(c.name)} was hurt. Too young to be there, some will say.`);
    }
  }
  return out;
}

/** A line in the player's Chronicle, for things the player's house would see. */
function tell(world: World, kind: 'intrigue' | 'world', text: string, characterIds?: string[]) {
  world.feed.push({ date: world.date, kind, text, characterIds });
}

function houseName(world: World, id: string): string {
  return `House ${world.houses[id]?.name ?? id}`;
}

export function describeJob(world: World, m: Mission): string {
  if (m.kind === 'investigate') {
    const t = m.targetId ? world.characters[m.targetId] : undefined;
    return `look into ${t ? displayName(t.name) : 'someone'}`;
  }
  if (m.kind === 'envoy') return `visit the court of House ${world.houses[m.targetHouseId ?? '']?.name ?? '?'}`;
  return `scout ${world.planets[m.targetPlanetId]?.name ?? 'a world'}`;
}

function placeName(world: World, sectorId: string): string {
  const f = findSector(world, sectorId);
  return f ? `${f.sector.name}, ${f.planet.name}` : 'parts unknown';
}

// ---------------------------------------------------------------- each turn

/** Called once per turn by advanceTurn (world already cloned). */
export function advanceMissions(world: World, rng: Rng): void {
  const now = absoluteCycle(world.date);
  for (const m of Object.values(world.missions)) {
    if (m.stage === 'done') continue;
    const leader = world.characters[m.leaderId];
    if (!leader || !leader.alive) {
      end(world, m, 'failure', `${leader ? shortName(leader.name) : 'The leader'} did not live to finish it.`);
      continue;
    }
    if (m.stage === 'task') {
      const taskStart = absoluteCycle(m.stageEnds) - m.taskCycles;
      if (now > taskStart) taskTurn(world, m, leader, rng);
      if (m.stage !== 'task') continue; // captured
    }
    // Advance through any stages whose time is up.
    while ((m.stage as Mission['stage']) !== 'done' && now >= absoluteCycle(m.stageEnds)) {
      if (m.stage === 'travel') {
        m.stage = 'task';
        m.stageEnds = addCycles(m.stageEnds, m.taskCycles);
        for (const id of [...partyOf(m), ...(m.pupils ?? [])]) { const p = world.characters[id]; if (p) p.location = { planetId: m.targetPlanetId, sectorId: m.targetSectorId }; }
        m.log.push({ date: world.date, text: `Arrived at ${placeName(world, m.targetSectorId)}. Work begins.` });
        if (m.kind === 'envoy' && m.targetHouseId === world.playerHouseId && m.houseId !== world.playerHouseId) {
          learn(world, world.playerHouseId, leader.id, 20);
          tell(world, 'world', `An envoy of ${houseName(world, m.houseId)}, ${displayName(leader.name)}, arrives at our court.`, [leader.id]);
        }
      } else if (m.stage === 'task') {
        m.outcome = outcomeFor(m.progress, m.noticed);
        m.stage = 'return';
        m.stageEnds = addCycles(m.stageEnds, m.travelCycles);
        m.log.push({ date: world.date, text: `The work is done. ${shortName(leader.name)} heads home.` });
      } else if (m.stage === 'return') {
        for (const id of [...partyOf(m), ...(m.pupils ?? [])]) { const p = world.characters[id]; if (p?.alive && !world.captives?.[id]) p.location = { ...m.origin }; }
        deliver(world, m, leader, rng);
      }
    }
  }
}

/** Word to a mission in the field: change how they go about it. Quick is faster, and easier to notice. */
export function setMissionApproach(input: World, id: string, approach: Approach): World {
  const w = copyWorld(input);
  const m = w.missions[id];
  if (!m || m.stage === 'done' || m.stage === 'return' || m.approach === approach) return w;
  if (m.stage === 'task') {
    const left = absoluteCycle(m.stageEnds) - absoluteCycle(w.date);
    const scaled = Math.max(2, Math.round(left * (approach === 'quick' ? 0.6 : 1.5)));
    m.stageEnds = addCycles(w.date, scaled);
  }
  m.approach = approach;
  m.log.push({ date: w.date, text: approach === 'quick' ? 'Word from home: press on, and faster.' : 'Word from home: slow down, take care.' });
  return w;
}

/** Call a mission home now: they keep what they have learned so far. */
export function recallMission(input: World, id: string): World {
  const w = copyWorld(input);
  const m = w.missions[id];
  if (!m || m.stage === 'done' || m.stage === 'return') return w;
  if (m.stage === 'travel') {
    const gone = Math.max(2, m.travelCycles - (absoluteCycle(m.stageEnds) - absoluteCycle(w.date)));
    m.outcome = 'failure';
    m.stage = 'return';
    m.stageEnds = addCycles(w.date, gone);
  } else {
    m.outcome = outcomeFor(m.progress * 0.85, m.noticed);
    m.stage = 'return';
    m.stageEnds = addCycles(w.date, m.travelCycles);
  }
  m.log.push({ date: w.date, text: 'Called home. They turn back with what they have.' });
  return w;
}

function taskTurn(world: World, m: Mission, leader: Character, rng: Rng) {
  const r = resolveSpec({ ...world, missions: {} }, {
    kind: m.kind, houseId: m.houseId, leaderId: m.leaderId, targetId: m.targetId, targetPlanetId: m.targetPlanetId, targetHouseId: m.targetHouseId, targetSectorId: m.targetSectorId, companions: m.companions, approach: m.approach,
  }, false);
  if (typeof r === 'string') {
    end(world, m, 'failure', `The trail went cold: ${r.toLowerCase()}`);
    return;
  }
  const gain = progressRoll(rng, partySkill(m.kind, leader, r.companions, m.forced) * synergy(world, [leader.id, ...r.companions.map((c) => c.id)]), difficulty(world, m.kind, r, null), m.approach);
  m.progress += gain;
  m.rolls += 1;
  const LINES = {
    investigate: ['A good day: a servant talks, a record turns up.', 'Nothing. Doors stay shut.'],
    scout: ['Covered a lot of ground today.', 'Slow going. Patrols everywhere.'],
    envoy: ['Received warmly at court. A long dinner, good words.', 'Kept waiting in antechambers all day.'],
  } as const;
  if (gain >= 9) m.log.push({ date: world.date, text: LINES[m.kind][0] });
  else if (gain < 2) m.log.push({ date: world.date, text: LINES[m.kind][1] });

  if (m.kind === 'envoy') {
    if (!m.noticed && isAgent(leader) && rng.chance(detectionChance(world, r, m.approach) / 2)) caughtUnderCover(world, m, leader, r.targetHouseId);
    return;
  }
  if (m.noticed) return;
  const watcher = watcherSkill(world, r);
  if (!rng.chance(detectionChance(world, r, m.approach, watcher))) return;

  m.noticed = true;
  m.leaderKnowsNoticed = rng.chance(Math.min(0.9, leader.stats.perception / 22));
  if (m.leaderKnowsNoticed) m.log.push({ date: world.date, text: `${shortName(leader.name)} is sure they have been seen.` });

  const escape = (leader.stats.agility + leader.stats.reflexes) / 2;
  const capture = Math.min(0.6, (m.approach === 'quick' ? 0.2 : 0.08) + Math.max(0, watcher - escape) * 0.015);
  if (rng.chance(capture)) {
    leader.flags.push({ id: 'captive', since: world.date, detail: `held by House ${world.houses[r.targetHouseId]?.name}`, knownBy: [r.targetHouseId] });
    leader.flags.push({ id: 'missing', since: world.date });
    learn(world, r.targetHouseId, leader.id, 40);
    world.captives ??= {};
    world.captives[leader.id] = { characterId: leader.id, heldBy: r.targetHouseId, since: world.date, missionId: m.id, interrogated: false };
    leader.location = { planetId: m.targetPlanetId, sectorId: m.targetSectorId };
    if (r.targetHouseId === world.playerHouseId) {
      tell(world, 'intrigue', `Caught: ${displayName(leader.name)}, an agent of ${houseName(world, m.houseId)}, was seized in ${placeName(world, m.targetSectorId)}${r.target ? ` asking after ${shortName(r.target.name)}` : ''}. They are ours to deal with.`, [leader.id, ...(r.target ? [r.target.id] : [])]);
    }
    m.log.push({ date: world.date, text: 'No word since this cycle.' });
    end(world, m, 'disaster', `${displayName(leader.name)} has not reported in. They were last heard from at ${placeName(world, m.targetSectorId)}.`);
    return;
  }
  // Seen, but got away: the other house now knows a face.
  learn(world, r.targetHouseId, leader.id, 25);
  if (r.targetHouseId === world.playerHouseId && m.houseId !== world.playerHouseId) {
    tell(world, 'intrigue', `Our people spotted an agent of ${houseName(world, m.houseId)} in ${placeName(world, m.targetSectorId)}${r.target ? `, asking after ${shortName(r.target.name)}` : ''}. ${shortName(leader.name)} slipped away.`, [leader.id, ...(r.target ? [r.target.id] : [])]);
  }
  leader.flags.push({
    id: 'exposed', since: world.date, until: addCycles(world.date, CYCLES_PER_ORBIT * 3),
    detail: `to House ${world.houses[r.targetHouseId]?.name}`, knownBy: [r.targetHouseId, ...(m.leaderKnowsNoticed ? [m.houseId] : [])],
  });
}

/** An envoy who is also an agent, caught spying at a foreign court. */
function caughtUnderCover(world: World, m: Mission, leader: Character, hostHouseId: string) {
  m.noticed = true;
  m.leaderKnowsNoticed = true;
  shiftRelation(world, hostHouseId, m.houseId, -10);
  learn(world, hostHouseId, leader.id, 30);
  for (const f of leader.flags) if (f.id === 'agent' && !f.knownBy?.includes(hostHouseId)) f.knownBy = [...(f.knownBy ?? []), hostHouseId];
  leader.flags.push({ id: 'exposed', since: world.date, until: addCycles(world.date, CYCLES_PER_ORBIT * 3), detail: `to House ${world.houses[hostHouseId]?.name}`, knownBy: [hostHouseId, m.houseId] });
  m.log.push({ date: world.date, text: `${shortName(leader.name)} was seen where an envoy has no business being.` });
  if (m.houseId === world.playerHouseId) tell(world, 'intrigue', `${displayName(leader.name)} was caught spying under diplomatic cover at the court of ${houseName(world, hostHouseId)}. They are furious.`, [leader.id]);
  else if (hostHouseId === world.playerHouseId) tell(world, 'intrigue', `The envoy of ${houseName(world, m.houseId)}, ${displayName(leader.name)}, was caught spying at our court.`, [leader.id]);
}

function end(world: World, m: Mission, outcome: Outcome, text: string) {
  const leader = world.characters[m.leaderId];
  for (const id of partyOf(m)) {
    const p = world.characters[id];
    if (!p?.alive || world.captives?.[id]) continue;
    p.lastMission = world.date;
    if (outcome !== 'disaster') shiftMood(p, id === m.leaderId ? MOOD_ON_RETURN[outcome] : Math.round(MOOD_ON_RETURN[outcome] / 2));
    if (outcome === 'disaster' && id !== m.leaderId) p.location = { ...m.origin };
  }
  void leader;
  m.stage = 'done';
  m.outcome = outcome;
  m.ended = world.date;
  m.report = text;
  m.findings = [];
  if (m.houseId === world.playerHouseId) {
    logRecord(world, { kind: 'mission', type: 'mission', severity: 2, text: `${MISSION_LABEL[m.kind]} — ${OUTCOME_LABEL[outcome]}.`, detail: text, who: [{ id: m.leaderId, part: 'led the mission' }, ...(m.companions ?? []).map((id) => ({ id, part: 'went along' }))], missionId: m.id, placeId: m.targetSectorId ?? m.targetPlanetId, source: 'word from the field' });
  }
}

// ---------------------------------------------------------------- the report

const GAINS: Record<MissionKind, Record<Exclude<Outcome, 'disaster'>, [number, number]>> = {
  // [full tier, minor tier]
  investigate: { triumph: [65, 65], success: [45, 45], partial: [25, 25], failure: [8, 8] },
  scout: { triumph: [35, 20], success: [25, 12], partial: [12, 6], failure: [3, 0] },
  envoy: { triumph: [20, 0], success: [15, 0], partial: [8, 0], failure: [3, 0] },
};

const ENVOY_REGARD: Record<Exclude<Outcome, 'disaster'>, number> = { triumph: 20, success: 12, partial: 5, failure: -4 };

function deliver(world: World, m: Mission, leader: Character, rng: Rng) {
  const outcome = (m.outcome ?? 'failure') as Exclude<Outcome, 'disaster'>;
  const findings: string[] = [];

  if (m.kind === 'investigate' && m.targetId) {
    const t = world.characters[m.targetId]!;
    const before = viewOf(world, m.houseId, t);
    learn(world, m.houseId, t.id, GAINS.investigate[outcome][0]);
    // Secrets: a triumph opens them all, a success one.
    const secrets = t.flags.filter((f) => FLAGS_BY_ID[f.id]?.visibility === 'secret' && !f.knownBy?.includes(m.houseId) && f.id !== 'exposed');
    const opened = outcome === 'triumph' ? secrets : outcome === 'success' ? secrets.slice(0, 1) : [];
    for (const f of opened) f.knownBy = [...(f.knownBy ?? []), m.houseId];
    if (outcome === 'triumph' && t.species === 'shaaliin' && t.name.trueName && !t.flags.some((f) => f.id === 'trueNameKnown' && f.knownBy?.includes(m.houseId))) {
      t.flags.push({ id: 'trueNameKnown', since: world.date, detail: t.name.trueName, knownBy: [m.houseId] });
    }
    const after = viewOf(world, m.houseId, t);
    findings.push(...diffViews(before, after));
    // Whoever sits close to a Highroy knows what the house is after: get near them and we learn it too.
    const aim = world.realm?.aims[t.houseId];
    const close = world.houses[t.houseId]?.rulerId === t.id || !!t.seat;
    if (aim && !aim.known && close && (outcome === 'success' || outcome === 'triumph') && t.houseId !== m.houseId) {
      aim.known = true;
      findings.push(`House ${world.houses[t.houseId]?.name} wants ${AIM_LABEL[aim.kind].toLowerCase()}${aim.target ? `, and it is aimed at House ${world.houses[aim.target]?.name ?? aim.target}` : ''}.`);
    }
    if (!findings.length) findings.push(outcome === 'failure' ? 'Nothing we could use.' : 'Nothing we did not already know.');
  } else if (m.kind === 'envoy' && m.targetHouseId) {
    const h = world.houses[m.targetHouseId]!;
    const before = relation(world, h.id, m.houseId);
    shiftRelation(world, h.id, m.houseId, ENVOY_REGARD[outcome], 70);
    // Courtesy runs both ways, a little.
    if (outcome !== 'failure') shiftRelation(world, m.houseId, h.id, 3, 70);
    const after = relation(world, h.id, m.houseId);
    findings.push(after > before
      ? `House ${h.name} now regards us as ${attitude(after)} (${before} → ${after}).`
      : after < before ? `The visit went badly. House ${h.name} cools toward us (${before} → ${after}).` : `House ${h.name}'s regard is unchanged (${after}).`);
    // Both sides learn faces.
    learn(world, h.id, leader.id, 30);
    if (isAgent(leader) && !m.noticed && (outcome === 'success' || outcome === 'triumph')) {
      for (const c of Object.values(world.characters)) if (c.alive && c.houseId === h.id && c.tier === 'full') learn(world, m.houseId, c.id, 12);
      findings.push('Under cover of the visit, our agent learned much about their household.');
    }
    const seen = Object.values(world.characters).filter((c) => c.alive && c.houseId === h.id && c.seat);
    const gain = GAINS.envoy[outcome][0];
    for (const c of seen) learn(world, m.houseId, c.id, gain);
    if (seen.length && gain) findings.push(`Met their council face to face: ${seen.length} councillors better known.`);
    if (outcome === 'triumph') {
      const st = world.houses[m.houseId]!.standing;
      st.respect = Math.min(100, st.respect + 2);
      findings.push('Word of the visit spreads. Our respect grows.');
    }
  } else {
    const planet = world.planets[m.targetPlanetId]!;
    const [full, minor] = GAINS.scout[outcome];
    let learned = 0;
    for (const c of Object.values(world.characters)) {
      if (!c.alive || c.location.planetId !== planet.id) continue;
      const g = c.tier === 'full' ? full : minor;
      if (g > 0 && learn(world, m.houseId, c.id, g) > 0) learned++;
    }
    if (learned) findings.push(`New details on ${learned} people living on ${planet.name}.`);
    if (outcome !== 'failure') {
      const restless = [...planet.sectors].sort((a, b) => b.unrest - a.unrest)[0];
      if (restless) findings.push(`${restless.name} is the most restless sector (unrest ${restless.unrest}).`);
      const seat = seatHolder(world, planet.houseId, 'grandMaster');
      if (seat && (outcome === 'success' || outcome === 'triumph')) findings.push(`Their Grand Master, ${displayName(seat.name)}, keeps the garrison.`);
    }
    if (outcome === 'triumph') {
      const ports = planet.sectors.filter((s) => s.port === 'starport' || s.port === 'spaceport').map((s) => s.name);
      if (ports.length) findings.push(`Ports able to take warships: ${ports.join(', ')}.`);
    }
    if (!findings.length) findings.push('Nothing of use.');
  }

  if (m.noticed && m.leaderKnowsNoticed) findings.push(`${shortName(leader.name)} believes they were seen.`);

  // Home again: how it went shows in their mood; what they found comes with them.
  leader.lastMission = world.date;
  shiftMood(leader, MOOD_ON_RETURN[outcome]);
  for (const id of m.companions ?? []) {
    const c = world.characters[id];
    if (!c?.alive) continue;
    c.lastMission = world.date;
    shiftMood(c, Math.round(MOOD_ON_RETURN[outcome] / 2));
  }
  if (m.houseId === world.playerHouseId) {
    findings.push(...discover(world, rng, m, leader));
    // A good look at a rival tells us what they have been up to since the last one.
    const looked = m.kind === 'investigate' ? world.characters[m.targetId ?? '']?.houseId : m.kind === 'envoy' ? m.targetHouseId : world.planets[m.targetPlanetId]?.houseId;
    if (looked && looked !== m.houseId && (outcome === 'success' || outcome === 'triumph')) findings.push(...newsSinceLastLook(world, m.houseId, looked));
  } else if (rng.chance(FIND_CHANCE[outcome])) {
    rivalFind(world, rng, m.houseId, m.kind, { planetId: m.targetPlanetId, sectorId: m.targetSectorId }, m.targetHouseId);
  }

  findings.push(...pupilsLearn(world, rng, m, outcome));
  // A first command, remembered whatever came of it.
  const yr = ageOf(leader, world.date);
  if (leader.houseId === m.houseId && !hadFirstCommand(world, leader) && yr < SPECIES[leader.species].adulthood * 1.2 && m.log.some((l) => /first command/.test(l.text))) {
    award(world, leader.id, `First command (${outcome})`);
    if (outcome === 'triumph' || outcome === 'success') { addGlory(world, leader.id, 1); shiftMood(leader, 6); }
    if (m.houseId === world.playerHouseId) logRecord(world, { kind: 'world', type: 'world', severity: outcome === 'triumph' ? 2 : 1, text: `${displayName(leader.name)}, ${Math.floor(yr)}, comes home from a first command: ${outcome === 'triumph' ? 'a triumph, and the court knows it' : outcome === 'success' ? 'it went well' : outcome === 'partial' ? 'half of what was hoped' : outcome === 'failure' ? 'it came to nothing, and they know it' : 'a disaster they will carry'}.`, who: [{ id: leader.id, part: 'first command' }] });
  }
  afterMission(world, rng, [m.leaderId, ...(m.companions ?? [])], outcome);
  // After a failure, someone gets the blame.
  if (outcome === 'failure' && m.companions?.length && rng.chance(0.3)) {
    const blamer = rng.pick(m.companions.filter((x) => world.characters[x]?.alive && world.characters[x]!.houseId === leader.houseId));
    if (blamer) rivalsFrom(world, blamer, leader.id, `blames them for how the mission went`);
  }
  if (outcome === 'triumph' || outcome === 'success') for (const id of [m.leaderId, ...(m.companions ?? [])]) addGlory(world, id, outcome === 'triumph' ? 2 : 1);
  for (const id of [m.leaderId, ...(m.companions ?? [])]) { tally(world, id, 'missions'); if (outcome === 'triumph') tally(world, id, 'triumphs'); }
  m.report = report(world, m, leader, outcome, rng);
  m.findings = findings;
  m.stage = 'done';
  m.ended = world.date;
  m.log.push({ date: world.date, text: `Home. Report delivered.` });
  if (m.houseId !== world.playerHouseId) {
    if (m.kind === 'envoy' && m.targetHouseId === world.playerHouseId) {
      tell(world, 'world', `The envoy of ${houseName(world, m.houseId)} leaves our court. We now regard them as ${attitude(relation(world, world.playerHouseId, m.houseId))}.`, [leader.id]);
    } else if (m.kind === 'envoy' && m.targetHouseId) {
      tell(world, 'world', `Word reaches us: ${houseName(world, m.houseId)} sent an envoy to ${houseName(world, m.targetHouseId)}.`);
    }
    return;
  }
  logRecord(world, {
    kind: 'mission', type: 'mission',
    severity: outcome === 'triumph' || outcome === 'failure' ? 2 : 1,
    text: `${displayName(leader.name)} returns: ${describeJob(world, m)} — ${OUTCOME_LABEL[outcome].toLowerCase()}.`,
    who: [
      { id: leader.id, part: 'led the mission' },
      ...(m.companions ?? []).map((id) => ({ id, part: 'went along' })),
      ...(m.targetId ? [{ id: m.targetId, part: 'the target' }] : []),
    ],
    missionId: m.id, placeId: m.targetSectorId ?? m.targetPlanetId,
    detail: m.report, effects: findings.length ? findings : undefined,
    source: `${leader.name.given}'s report`,
    houseIds: m.targetHouseId ? [m.targetHouseId] : undefined,
  });
}

function diffViews(before: CharacterView, after: CharacterView): string[] {
  const out: string[] = [];
  const newTraits = after.traits.filter((t) => !before.traits.some((b) => b.id === t.id));
  if (newTraits.length) out.push(`Character: ${newTraits.map((t) => traitLabel(t.id, t.detail)).join(', ')}.`);
  const newFlags = after.flags.filter((f) => !before.flags.some((b) => b.id === f.id));
  for (const f of newFlags) {
    const def = FLAGS_BY_ID[f.id];
    out.push(`Secret uncovered: ${def?.label ?? f.id}${f.detail ? ` (${f.detail})` : ''}.`);
  }
  if (!before.hidden && after.hidden) out.push('Their temperament and loyalties can now be read.');
  const bRes = before.resonance;
  const aRes = after.resonance;
  if (aRes && aRes !== 'unknown' && (bRes === 'unknown' || (bRes !== null && bRes.degrees === undefined && aRes.degrees !== undefined))) {
    out.push(aRes.degrees !== undefined ? `Resonance measured: ${aRes.degrees}°S.` : `Resonance band: ${aRes.band}.`);
  }
  const width = (v: CharacterView) => {
    const r = v.stats.intrigue;
    return r[1] - r[0];
  };
  if (width(after) < width(before)) out.push(after.depth >= 85 ? 'Their abilities are now known exactly.' : 'Their abilities are better understood.');
  if (!out.length) out.push('Nothing new.');
  return out;
}

// Each species reports in its own voice.
const VOICE: Partial<Record<SpeciesId, { open: Record<Exclude<Outcome, 'disaster'>, string[]>; close: string[] }>> = {
  fokari: {
    open: {
      triumph: ['It is all here, set down in order.', 'The record is complete.'],
      success: ['I have what you asked for.', 'The matter is mostly clear.'],
      partial: ['Some of it, not all.', 'I return with pieces.'],
      failure: ['I have little to show.', 'The record stays closed.'],
    },
    close: ['For the House.', 'Recorded and sealed.'],
  },
  thessari: {
    open: {
      triumph: ['Clean work. Every question answered.', 'Done, and done well.'],
      success: ['The job is done.', 'Good hunting.'],
      partial: ['Half a job. I will say so plainly.', 'Not my best work.'],
      failure: ['I failed you. No excuses.', 'Nothing. I will not dress it up.'],
    },
    close: ['Standing by.', 'At your word.'],
  },
  torvann: {
    open: {
      triumph: ['I took it all. Every secret.', 'The hunt went well.'],
      success: ['I found what you sent me for.', 'Good blood, this hunt.'],
      partial: ['Scraps. But scraps feed.', 'I came back with something.'],
      failure: ['Empty hands. It shames me.', 'The trail ran out.'],
    },
    close: ['The hold remembers.', 'Ash and iron.'],
  },
  serathi: {
    open: {
      triumph: ['In and out, nobody the wiser, and look what I brought.', 'Textbook run.'],
      success: ['Got it. Mostly smooth.', 'Clean enough.'],
      partial: ['Bit of a scramble, but I got some.', 'Partial haul.'],
      failure: ['Bust. Total bust.', 'Came up dry.'],
    },
    close: ['Over and out.', 'Wheels down.'],
  },
  shaaliin: {
    open: {
      triumph: ['They told me everything, and thanked me for listening.', 'The masks came off, one by one.'],
      success: ['A pleasant few cycles, and fruitful.', 'I have learned what they would rather keep.'],
      partial: ['They were guarded. Still, a thread or two.', 'Polite doors, mostly closed.'],
      failure: ['They smiled and said nothing.', 'A wasted season, prettily spent.'],
    },
    close: ['With grace.', 'Yours, in confidence.'],
  },
  doven: {
    open: {
      triumph: ['Every figure tallied.', 'The accounts balance.'],
      success: ['The numbers mostly add up.', 'A fair return.'],
      partial: ['Incomplete figures.', 'Some columns are empty.'],
      failure: ['A loss, I am afraid.', 'Nothing to enter in the ledger.'],
    },
    close: ['Respectfully submitted.', 'Ledger closed.'],
  },
  gholari: {
    open: {
      triumph: ['Slowly, patiently, it all came up from the dark.', 'The roots go deep; I followed them all.'],
      success: ['Patience was rewarded.', 'Enough has surfaced.'],
      partial: ['Some of it has surfaced. Not all.', 'Shallow digging.'],
      failure: ['The ground was hard.', 'Nothing grew.'],
    },
    close: ['In time, all things.', 'From below.'],
  },
  // 9.31: the peoples of the other houses.
  human: {
    open: {
      triumph: ['Everything you wanted, and a little more.', 'It went better than I had any right to hope.'],
      success: ['It is done.', 'I have what we came for.'],
      partial: ['Some of it. Not enough.', 'A mixed return, I am afraid.'],
      failure: ['It went badly. I will tell you all of it.', 'Nothing to show.'],
    },
    close: ['Your servant.', 'For the House.'],
  },
  varngotha: {
    open: {
      triumph: ['It is taken. All of it.', 'The ordeal is passed.'],
      success: ['It is done.', 'Enough.'],
      partial: ['Part. The rest will come.', 'Not all.'],
      failure: ['Nothing. I carry it.', 'I failed. It will be marked.'],
    },
    close: ['Marked.', 'So it stands.'],
  },
  azurian: {
    open: {
      triumph: ['They were glad to tell me, in the end.', 'Every door opened, and kindly.'],
      success: ['A courteous success.', 'We came to an understanding.'],
      partial: ['They were cautious. Understandably.', 'Some agreement; much still open.'],
      failure: ['They would not be moved. I tried.', 'No meeting of minds.'],
    },
    close: ['In good faith.', 'With respect.'],
  },
  myrelic: {
    open: {
      triumph: ['The account is complete and the sources agree.', 'Every question has its answer.'],
      success: ['The evidence is sufficient.', 'Most of the record is recovered.'],
      partial: ['The record is fragmentary.', 'Some of it; the rest is conjecture.'],
      failure: ['The sources are silent.', 'Nothing that would stand.'],
    },
    close: ['For the archive.', 'Noted, with sources.'],
  },
  velarai: {
    open: {
      triumph: ['It came together beautifully.', 'Everything is clear now, and it sounds right.'],
      success: ['I heard what I needed to hear.', 'It went well, quietly.'],
      partial: ['Half the song. I could not find the rest.', 'Something is still out of tune.'],
      failure: ['It did not come right. I am sorry.', 'Nothing rang true.'],
    },
    close: ['Gently, always.', 'With care.'],
  },
  tavari: {
    open: {
      triumph: ['It all fell into place, as weight does.', 'Every line led true.'],
      success: ['The way was clear enough.', 'It settled where it should.'],
      partial: ['Some of it settled. Some is still adrift.', 'The balance is not yet right.'],
      failure: ['Nothing would hold.', 'The ground gave way.'],
    },
    close: ['Lightly.', 'In stillness.'],
  },
  korenite: {
    open: {
      triumph: ['Specification met in every part.', 'Built true, end to end.'],
      success: ['Done to tolerance.', 'It holds.'],
      partial: ['Out of tolerance in places.', 'Half the assembly.'],
      failure: ['It did not hold. Fault found, and it is mine.', 'Nothing usable.'],
    },
    close: ['Forged.', 'The work is the word.'],
  },
  murnath: {
    open: {
      triumph: ['Every thread is gathered, and the weave holds.', 'The whole pattern, laid out.'],
      success: ['Most of the pattern is clear.', 'The threads hold.'],
      partial: ['Loose threads. Some of it unravelled.', 'A partial weave.'],
      failure: ['The threads broke.', 'Nothing to weave.'],
    },
    close: ['Woven and set.', 'From the high loom.'],
  },
  draychi: {
    open: {
      triumph: ['Fixed. All of it. Took the long way, but fixed.', 'Everything we went for, and the spares.'],
      success: ['Job done.', 'It works.'],
      partial: ['Half fixed. Needs another go.', 'Got some of it working.'],
      failure: ['Broke. Could not fix it.', 'Nothing doing.'],
    },
    close: ['Tools down.', 'Shell on.'],
  },
};

function report(world: World, m: Mission, leader: Character, outcome: Exclude<Outcome, 'disaster'>, rng: Rng): string {
  const v = VOICE[leader.species] ?? VOICE.doven!;
  const subject = m.kind === 'investigate' && m.targetId ? shortName(world.characters[m.targetId]!.name)
    : m.kind === 'envoy' ? `House ${world.houses[m.targetHouseId ?? '']?.name ?? ''}`
    : world.planets[m.targetPlanetId]?.name ?? '';
  return `${rng.pick(v.open[outcome])} On ${subject}, what I found is set out below. ${rng.pick(v.close)} — ${shortName(leader.name)}`;
}
