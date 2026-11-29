import { ensureRankings } from './rankings';
import { ensureRegisterNow } from './register';
import { ensurePlaces } from './places';
import { advanceQuests } from './quests';
import { CULTURES } from '../data/cultures';
import { SLICE_HOUSES } from '../data/houses';
import { SLICE_PLANETS } from '../data/planets';
import { CANON_PEOPLE } from '../data/archon_houses';
import { SPECIES } from '../data/species';
import { profileOf } from '../data/profiles';
import { createCharacter, focusForSeat, type CharacterSpec } from './characters';
import { Rng } from './rng';
import { makeDate } from './time';
import { ensureKnowledge } from './knowledge';
import { ensureCouncil, initialStanding } from './council';
import { ensureEconomy } from './economy';
import { ensureMood } from './mood';
import { ensureDiscovery } from './discovery';
import { ensureGrowth } from './growth';
import { ensurePolitics } from './politics';
import { ensureHousehold } from './household';
import { ensureEvents } from './events';
import { ensurePorts } from './ports';
import { ensureTies } from './relationships';
import { ensureHoldings } from './holdings';
import { ensureLoans } from './loans';
import { ensureTraining } from './training';
import { ensureFleet } from './fleet';
import { ensureEmbassies } from './embassies';
import { ensureAmbitions } from './ambitions';
import { ensureCareers } from './careers';
import { ensureCrucible } from './crucible';
import { ensureGrounds } from './grounds';
import { ensureLadder } from './ladder';
import { ensureTreasury } from './treasury';
import { ensureLanes } from './lanes';
import { ensureExchange } from './exchange';
import { ensureLegacy } from './legacy';
import { ensureChair } from './chair';
import { ensureRealm } from './houses';
import { ensureStory } from './storystate';
import { ensureArchon } from './archon';
import { ensureWar } from './war';
import { ensureScenes } from './scene';
import { ensureCaigeDepth } from './scenes_api';
import './arcs_war';
import { displayName } from './names';
import { writeHistory } from './history';
import './arcs_numarade';
import './eventDefs';
import type { Character, CouncilSeat, Family, Planet, SpeciesId, World } from './types';

export const DEFAULT_SEED = 'stasia';
export const START_DATE = makeDate(412, 3, 14);

const familyId = (houseId: string, key: string) => `${houseId}:${key}`;

/** Build a new world from a seed. The same seed always gives the same world. */
export interface NewGame {
  /** The house the player rules (one of the simulated houses). */
  house?: string;
}

/** The houses that can be played now: every house of the Archon (9.31). */
export const PLAYABLE_HOUSES = SLICE_HOUSES.map((h) => h.id);

export function createWorld(seed: string = DEFAULT_SEED, opts: NewGame = {}): World {
  const rng = Rng.fromSeed(seed);
  const player = opts.house && PLAYABLE_HOUSES.includes(opts.house) ? opts.house : 'alerion';
  const world: World = {
    version: 11,
    seed,
    date: START_DATE,
    rng: rng.state,
    playerHouseId: player,
    nextId: 1,
    houses: {},
    families: {},
    characters: {},
    planets: {},
    feed: [],
    knowledge: {},
    missions: {},
    relations: {},
    courts: {},
    captives: {},
    economy: { houses: {}, market: {} as World['economy']['market'] },
    armoury: {},
    leads: [],
    annals: {},
    lastLooked: {},
    stances: {},
    answered: [],
    events: { pending: [], log: [], recent: [] },
    ports: { ships: {}, ports: {}, watch: [], raids: [], alerts: 0, log: [], register: {}, posts: {} },
    ties: undefined as unknown as World['ties'],
    holdings: undefined as unknown as World['holdings'],
    loans: undefined as unknown as World['loans'],
    training: undefined as unknown as World['training'],
    fleet: undefined as unknown as World['fleet'],
    embassies: undefined as unknown as World['embassies'],
    ambitions: undefined as unknown as World['ambitions'],
    careers: undefined as unknown as World['careers'],
    crucible: undefined as unknown as World['crucible'],
    grounds: undefined as unknown as World['grounds'],
    ladder: undefined as unknown as World['ladder'],
    treasury: undefined as unknown as World['treasury'],
    lanes: undefined as unknown as World['lanes'],
    realm: undefined as unknown as World['realm'],
  };

  for (const h of SLICE_HOUSES) {
    const { families, ...house } = h;
    world.houses[h.id] = { ...house, rulerId: null, standing: { honour: 50, respect: 30, dread: 10 } };
    world.houses[h.id]!.standing = initialStanding(world, h.id);
    for (const f of families) {
      const fam: Family = {
        id: familyId(h.id, f.key),
        houseId: h.id,
        name: f.name,
        species: f.species,
        ruling: !!f.ruling,
        high: !!f.high,
      };
      world.families[fam.id] = fam;
    }
  }

  for (const p of SLICE_PLANETS) {
    const planet: Planet = {
      id: p.id,
      name: p.name,
      houseId: p.houseId,
      description: p.description,
      sectorLimit: p.sectorLimit,
      sectors: p.sectors.map((s) => ({
        id: `${p.id}:${s.key}`,
        name: s.name,
        designation: s.designation,
        port: s.port,
        room: s.room,
        roomUsed: s.roomUsed,
        population: s.population,
        unrest: s.unrest,
        controllerFamilyId: s.controller ? familyId(p.houseId, s.controller) : null,
        peoples: s.peoples,
        description: s.description,
        quarters: s.quarters.map((q, i) => ({
          id: `${p.id}:${s.key}:q${i}`,
          name: q.name,
          kind: q.kind,
          gives: q.gives,
          overseerId: null,
        })),
      })),
    };
    world.planets[p.id] = planet;
  }

  populateAlerion(world, rng);
  for (const h of SLICE_HOUSES) if (h.id !== 'alerion') populateRivalHouse(world, rng, h.id);
  for (const p of SLICE_PLANETS) populatePlanet(world, rng, p.id);

  const ph = world.houses[player]!;
  const pr = ph.rulerId ? world.characters[ph.rulerId] : undefined;
  world.feed.push({
    date: world.date,
    kind: 'world',
    text: player === 'alerion' ? `The Chronicle opens. Aurel Vanthos rules House Alerion from the Vanthos Citadel.` : `The Chronicle opens. ${pr ? displayName(pr.name) : 'A new Highroy'} rules House ${ph.name} from ${world.planets[ph.capitalPlanetId]?.name ?? 'the capital'}.`,
  });
  ensureKnowledge(world);
  ensureCouncil(world);
  ensureEconomy(world);
  ensureMood(world);
  ensureDiscovery(world);
  ensureGrowth(world);
  ensurePolitics(world);
  ensureHousehold(world);
  ensureEvents(world);
  ensurePorts(world);
  ensureTies(world);
  ensureHoldings(world);
  ensureLoans(world);
  ensureTraining(world);
  ensureFleet(world);
  ensureEmbassies(world);
  ensureAmbitions(world);
  ensureCareers(world);
  ensureCrucible(world);
  ensureGrounds(world);
  ensureLadder(world);
  ensureTreasury(world);
  ensureLanes(world);
  ensureExchange(world);
  ensureLegacy(world);
  ensureChair(world);
  ensurePlaces(world);
  ensureRealm(world);
  ensureStory(world);
  if (ensureArchon(world)) { writeHistory(world, true); if (seatHistoricExarchon(world, rng)) { ensureKnowledge(world); ensureMood(world); } }
  ensureWar(world);
  ensureRegisterNow(world);
  ensureScenes(world);
  ensureCaigeDepth(world);
  // The Grand Master's board starts with work on it, drawn on its own thread so nothing else shifts.
  advanceQuests(world, Rng.fromSeed(`${seed}:deeds`), true);
  ensureRankings(world);
  world.rng = rng.state;
  return world;
}

// ---------------------------------------------------------------- Alerion

function at(planetId: string, sectorKey: string) {
  return { planetId, sectorId: `${planetId}:${sectorKey}` };
}

const CITADEL = at('alerion-prime', 'citadel');

/** The named cast from the design docs, then everyone else rolled. */
function populateAlerion(world: World, rng: Rng) {
  const A = 'alerion';
  const make = (spec: Omit<CharacterSpec, 'houseId' | 'tier' | 'location'> & Partial<Pick<CharacterSpec, 'tier' | 'location'>>) =>
    createCharacter(world, rng, { houseId: A, tier: 'full', location: CITADEL, ...spec });

  const aurel = make({
    familyId: familyId(A, 'vanthos'), species: 'fokari', sex: 'm', age: 47,
    role: 'Highroy', focus: 'ruler', seat: 'highroy', name: { given: 'Aurel' },
    traits: [{ id: 'coldBlooded' }, { id: 'archivist' }],
    flags: [{ id: 'caigeBonded', detail: 'signet Caige, dagger form' }],
    resonance: { degrees: 88, band: 'bluewake', type: 'magnetic' },
  });
  world.houses[A]!.rulerId = aurel.id;

  make({ familyId: familyId(A, 'vanthos'), species: 'serathi', sex: 'f', age: 44, role: 'Spouse of the Highroy', focus: 'noble',
    name: { given: 'Imra', callsign: undefined }, traits: [{ id: 'courtier' }] });
  make({ familyId: familyId(A, 'vanthos'), species: 'fokari', sex: 'f', age: 19, role: 'Heir', focus: 'noble', name: { given: 'Cassia' },
    traits: [{ id: 'gifted' }, { id: 'proud' }], flags: [{ id: 'caigeBonded' }],
    resonance: { degrees: 168, band: 'ambercore', type: 'magnetic' } });
  make({ familyId: familyId(A, 'vanthos'), species: 'fokari', sex: 'm', age: 15, role: 'Son of the Highroy', focus: 'child', name: { given: 'Dorran' },
    location: at('serath-reach', 'tailwind'), flags: [{ id: 'ward', detail: 'fostered at House Serath' }] });
  make({ familyId: familyId(A, 'vanthos'), species: 'fokari', sex: 'f', age: 8, role: 'Daughter of the Highroy', focus: 'child', name: { given: 'Elin' },
    location: at('alerion-prime', 'scholars') });
  make({ familyId: familyId(A, 'vanthos'), species: 'fokari', sex: 'f', age: 68, role: 'Elder', focus: 'elder', seat: 'elder', name: { given: 'Oriane' } });

  make({ familyId: familyId(A, 'holm'), species: 'thessari', sex: 'm', age: 52, role: 'Grand Master', focus: 'grandMaster', seat: 'grandMaster',
    name: { given: 'Deyric' }, traits: [{ id: 'tactician' }, { id: 'brave' }] });
  make({ familyId: familyId(A, 'seradine'), species: 'fokari', sex: 'f', age: 61, role: 'Speaker of the Council', focus: 'envoy', seat: 'envoy',
    name: { given: 'Lisset' }, traits: [{ id: 'charismatic' }, { id: 'courtier' }] });
  make({ familyId: familyId(A, 'orrow'), species: 'fokari', sex: 'm', age: 74, role: 'Spymaster', focus: 'spymaster', seat: 'spymaster',
    name: { given: 'Kaen' }, traits: [{ id: 'cunning' }, { id: 'paranoid' }] });
  make({ familyId: familyId(A, 'ennic'), species: 'doven', sex: 'm', age: 58, role: 'Steward', focus: 'steward', seat: 'steward',
    name: { given: 'Paol' } });
  make({ familyId: familyId(A, 'deepmoss'), species: 'gholari', role: 'Physician', focus: 'physician', seat: 'physician' });
  make({ familyId: familyId(A, 'rhosk'), species: 'thessari', sex: 'm', age: 34, role: 'House Champion', focus: 'champion', seat: 'champion',
    name: { given: 'Calder' },
    traits: [{ id: 'ironBlooded' }, { id: 'duelistsCreed' }, { id: 'victorOf', detail: 'the Kessar Pits' }, { id: 'proud' }, { id: 'ambitious' }],
    flags: [{ id: 'caigeBonded', detail: '"Ashfang", greatblade form' }],
    resonance: { degrees: 214, band: 'ambercore', type: 'gravitic' } });
  make({ familyId: familyId(A, 'varek'), species: 'fokari', sex: 'm', age: 88, role: 'Head of the Varek family', focus: 'noble',
    name: { given: 'Merek', title: 'Lord' }, traits: [{ id: 'ambitious' }, { id: 'cunning' }], location: at('alerion-prime', 'holdfast') });

  // The rest of each noble family.
  const familyHomes: Record<string, string> = {
    vanthos: 'citadel', varek: 'holdfast', seradine: 'citadel', orrow: 'citadel',
    ennic: 'kessmere', holm: 'greyspire', rhosk: 'citadel', deepmoss: 'sector9',
  };
  for (const [key, home] of Object.entries(familyHomes)) {
    const fam = world.families[familyId(A, key)]!;
    const extra = key === 'vanthos' ? 0 : rng.int(2, 4);
    for (let i = 0; i < extra; i++) {
      const knightly = fam.species === 'thessari' && rng.chance(0.6);
      make({
        familyId: fam.id,
        species: fam.species,
        role: knightly ? 'Knight' : 'Noble',
        focus: knightly ? 'knight' : rng.chance(0.3) ? 'scholar' : 'noble',
        location: at('alerion-prime', home),
      });
    }
  }
}

// ---------------------------------------------------------------- rivals

const RIVAL_SEATS: CouncilSeat[] = ['grandMaster', 'envoy', 'spymaster', 'steward'];
const SEAT_TITLE: Record<CouncilSeat, string> = {
  highroy: 'Highroy', grandMaster: 'Grand Master', envoy: 'Speaker of the Council', spymaster: 'Spymaster', steward: 'Steward',
  physician: 'Physician', elder: 'Elder', champion: 'Champion', masterOfRites: 'Master of Rites',
};

function populateRivalHouse(world: World, rng: Rng, houseId: string) {
  const house = world.houses[houseId]!;
  const planet = world.planets[house.capitalPlanetId]!;
  const seatSector = planet.sectors[0]!;
  const location = { planetId: planet.id, sectorId: seatSector.id };
  const families = Object.values(world.families).filter((f) => f.houseId === houseId);
  const ruling = families.find((f) => f.ruling)!;
  const others = families.filter((f) => !f.ruling);

  const ruler = createCharacter(world, rng, {
    houseId, familyId: ruling.id, species: ruling.species, role: 'Highroy', focus: 'ruler', seat: 'highroy', tier: 'full', location,
  });
  // The people the vault names come first, and keep the seats canon gives them.
  const canon = CANON_PEOPLE.filter((p) => p.houseId === houseId);
  for (const p of canon) {
    const sector = p.at ? planet.sectors.find((s) => s.id === `${planet.id}:${p.at}`) ?? seatSector : seatSector;
    createCharacter(world, rng, {
      houseId, familyId: familyId(houseId, p.family), species: p.species, role: p.role, focus: p.focus, tier: 'full', sex: p.sex, age: p.age,
      location: { planetId: planet.id, sectorId: sector.id }, name: { given: p.given }, ...(p.seat ? { seat: p.seat } : {}),
      ...(p.traits ? { traits: p.traits } : {}), ...(p.flags ? { flags: p.flags } : {}), ...(p.resonance ? { resonance: p.resonance } : {}),
    });
  }
  const taken = new Set(canon.map((p) => p.seat).filter(Boolean));
  house.rulerId = ruler.id;
  const sp = SPECIES[ruling.species];
  createCharacter(world, rng, {
    houseId, familyId: ruling.id, species: ruling.species, role: 'Heir', focus: 'noble', tier: 'full', location,
    age: rng.int(sp.adulthood, sp.adulthood + 12),
  });
  for (let i = 0; i < rng.int(1, 3); i++) {
    createCharacter(world, rng, { houseId, familyId: ruling.id, species: ruling.species, role: 'Noble', focus: 'noble', tier: 'full', location });
  }

  for (const seat of RIVAL_SEATS) {
    if (taken.has(seat)) continue;
    // Top seats mostly go to the ruling family's inner circle.
    const fam = rng.chance(0.35) ? ruling : rng.pick(others);
    createCharacter(world, rng, {
      houseId, familyId: fam.id, species: fam.species, role: SEAT_TITLE[seat], focus: focusForSeat(seat), seat, tier: 'full', location,
    });
  }
  // Knights by what the house is known for: TheaSzar's academies field many, Vahler hardly any.
  const pr = profileOf(houseId);
  const knights = Math.max(2, Math.min(14, Math.round(3 * pr.knights * pr.pop ** 0.5)));
  for (let i = 0; i < knights; i++) {
    const fam = rng.pick(others);
    createCharacter(world, rng, { houseId, familyId: fam.id, species: fam.species, role: 'Knight', focus: 'knight', tier: 'full', location });
  }
}

/** The Exarchon history leaves in the chair, made a living person of their house when that house is simulated. */
function seatHistoricExarchon(world: World, rng: Rng): boolean {
  const a = world.archon;
  const ex = a?.numarade.exarchon;
  if (!a || !ex || ex.personId || !world.houses[ex.houseId]) return false;
  const house = world.houses[ex.houseId]!;
  const ruling = Object.values(world.families).find((f) => f.houseId === house.id && f.ruling);
  const planet = world.planets[house.capitalPlanetId];
  if (!ruling || !planet) return false;
  const sp = SPECIES[ex.species] ? ex.species : ruling.species;
  const age = Math.max(SPECIES[sp].adulthood + 20, world.date.year - ex.born);
  const c = createCharacter(world, rng, {
    houseId: house.id, familyId: ruling.id, species: sp, role: 'Exarchon', focus: 'ruler', tier: 'full', age,
    location: { planetId: planet.id, sectorId: planet.sectors[0]!.id }, name: { given: ex.name.split(' ')[0]! },
    traits: [{ id: 'courtier' }, { id: 'ambitious' }],
  });
  const was = ex.name;
  ex.personId = c.id;
  ex.name = displayName(c.name);
  ex.born = world.date.year - age;
  if (was !== ex.name) for (const e of a.history) if (e.text.includes(was)) e.text = e.text.split(was).join(ex.name);
  return true;
}

// ---------------------------------------------------------------- commoners and overseers

export function commonerFamily(world: World, rng: Rng, houseId: string, species: SpeciesId): Family {
  // A commoner family of the right culture, created on demand.
  const existing = Object.values(world.families).filter((f) => f.houseId === houseId && f.species === species && !f.high && !f.ruling);
  if (existing.length > 0 && rng.chance(0.4)) return rng.pick(existing);
  const id = `${houseId}:commoner-${world.nextId++}`;
  const family: Family = { id, houseId, name: '', species, ruling: false, high: false };
  // Name it in its own culture.
  family.name = commonerSurname(rng, species);
  world.families[id] = family;
  return family;
}

function commonerSurname(rng: Rng, species: SpeciesId): string {
  return rng.pick(CULTURES[species].familyNames);
}

function pickSpecies(rng: Rng, peoples: Partial<Record<SpeciesId, number>>): SpeciesId {
  const entries = Object.entries(peoples) as [SpeciesId, number][];
  return rng.weighted(entries);
}

function populatePlanet(world: World, rng: Rng, planetId: string) {
  const seed = SLICE_PLANETS.find((p) => p.id === planetId)!;
  const planet = world.planets[planetId]!;
  for (const [i, sector] of planet.sectors.entries()) {
    const sectorSeed = seed.sectors[i]!;
    const location = { planetId, sectorId: sector.id };

    // Overseers for quarters that have one.
    for (const [qi, quarter] of sector.quarters.entries()) {
      const role = sectorSeed.quarters[qi]?.overseerRole;
      if (!role) continue;
      const controller = sector.controllerFamilyId ? world.families[sector.controllerFamilyId] : undefined;
      // Vassal families staff their own sectors; the ruling family does not run quarters itself.
      const fam = controller && !controller.ruling && rng.chance(0.5) ? controller : commonerFamily(world, rng, planet.houseId, pickSpecies(rng, sector.peoples));
      const c: Character = createCharacter(world, rng, {
        houseId: planet.houseId, familyId: fam.id, species: fam.species, role: `${role}, ${quarter.name}`, focus: 'overseer', tier: 'minor', location,
      });
      quarter.overseerId = c.id;
    }

    // A handful of named commoners per sector.
    for (const role of sectorSeed.commoners) {
      const fam = commonerFamily(world, rng, planet.houseId, pickSpecies(rng, sector.peoples));
      const focus = /smuggler/i.test(role) ? 'rogue' : /trader|broker|keeper/i.test(role) ? 'trader' : /student|tech|analyst|clerk/i.test(role) ? 'scholar' : 'labourer';
      createCharacter(world, rng, { houseId: planet.houseId, familyId: fam.id, species: fam.species, role, focus, tier: 'minor', location });
    }
  }
}

// ---------------------------------------------------------------- queries

export function membersOf(world: World, houseId: string): Character[] {
  return Object.values(world.characters).filter((c) => c.houseId === houseId);
}

export function councilOf(world: World, houseId: string): Character[] {
  const order: CouncilSeat[] = ['highroy', 'grandMaster', 'envoy', 'spymaster', 'steward', 'physician', 'elder', 'champion', 'masterOfRites'];
  return membersOf(world, houseId)
    .filter((c) => c.seat && c.alive)
    .sort((a, b) => order.indexOf(a.seat!) - order.indexOf(b.seat!));
}

export { SEAT_TITLE };
