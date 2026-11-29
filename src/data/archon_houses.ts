// The fourteen houses of the Archon brought to life beside the first four (9.31). Each has its families, a
// capital world laid out in sectors and quarters, what those quarters make, and the canon people the vault
// names. The ruling peoples, the house focus and every canon figure come from the vault; where the vault is
// silent (most capitals, most families, every quarter) the detail is drawn to fit the people and the house's
// canon character, and is marked "invented" in the handoff so it can be checked against the vault.
//
// Canon used here:
//  - Lumen: human, the oldest line; Atrea Lumen of the last years of the War for Life (long dead).
//  - Varn'Gotha: pale titans, sole members of their house, ruled by the Council of the Sharded, each member
//    a bloodline of scars and embedded glass, stone and metal; dim light; ash highlands and cave-cities;
//    Gorhan is their tongue; engineering, metaphysics, materials science.
//  - TheaSzar: Thessari; elite military academies, formal duelling arenas, honour councils; the sift trials;
//    the Frog of Faith for outsiders; underground pits in Theaszar space; Tairn Kobalt, Champion Candidate.
//  - Mull: a Great House of the Numarade, and nothing else on record. Kept plain on purpose.
//  - Doven: dense-boned miners and engineers; a widespread, highly respected guild presence; logistics,
//    armour and ship maintenance; industrial and underground communities.
//  - Myr: human, with Draychi vassals (engineers and void specialists); Zarei, Eris and Sorin Myr.
//  - Endama: three or four worlds and two to three million people; a fortress capital with temples, academies
//    and arms factories; mining colonies and training worlds; four or five military stations; 150-200,000
//    soldiers; a fleet built for assault.
//  - Gholari: scent-speakers of humid fungal wetlands and scented grove-cities; memory-keeper vaults; arbiters
//    and translators; a modest army, formidable at siege and at taking people alive.
//  - Koren: Ko'renite forge specialists, shipwrights, Caige-housing makers; insular and militarised.
//  - Tavareen: Tavari of floating cities in high, light air; spiritual gravity research; mediators and navigators.
//  - Vahler: Velarai philosophers and cultural stewards, pacifist in inclination; an internal affairs apparatus
//    of records and vassal relations; Remiah Voxillian Vahler, adopted foundling and advisor.
//  - Murnath: many-armed silk-weavers; architects of vertical cities; textile, spire and fortress design; silk
//    glyphs as their formal script.
//  - Myrai: Myrelic scholars of theory and history, diplomacy and philosophical influence.
//  - Azure: Azurian negotiators; opulent cities, embassies and courts; treaties and the law of the Archon.
import type { FamilySeed, HouseSeed } from './houses';
import type { PlanetSeed } from './planets';
import type { QuarterEconomy } from './economy';
import type { CouncilSeat, SpeciesId, TraitInstance, FlagInstance, Resonance } from '../sim/types';
import { CANON_BY_ID } from './canon';

const fam = (key: string, name: string, species: SpeciesId, extra: Partial<FamilySeed> = {}): FamilySeed => ({ key, name, species, ...extra });

/** A house's seed, its personality and blurb taken from the canon register so the two never disagree. */
function house(id: string, capitalPlanetId: string, houseNameSurnames: boolean, families: FamilySeed[], culture?: SpeciesId): HouseSeed {
  const c = CANON_BY_ID[id]!;
  return { id, name: c.name, tier: c.tier, species: c.species, culture: culture ?? c.species, houseNameSurnames, capitalPlanetId, personality: { ...c.personality }, blurb: c.blurb, families };
}

export const ARCHON_HOUSES: HouseSeed[] = [
  house('lumen', 'lumen-exalt', true, [
    fam('lumen', 'Lumen', 'human', { ruling: true, high: true }),
    fam('castellan', 'Castellan', 'human', { high: true }),
    fam('ardent', 'Ardent', 'human'),
    fam('brightwater', 'Brightwater', 'human'),
    fam('hollin', 'Hollin', 'doven'),
  ]),
  house('varngotha', 'varngotha-gorhan', false, [
    fam('glassseam', 'the Glass Seam', 'varngotha', { ruling: true, high: true }),
    fam('ironvein', 'the Iron Vein', 'varngotha', { high: true }),
    fam('stonecrest', 'the Stone Crest', 'varngotha'),
    fam('ashbrand', 'the Ash Brand', 'varngotha'),
  ]),
  house('theaszar', 'theaszar-academae', true, [
    fam('theaszar', 'TheaSzar', 'thessari', { ruling: true, high: true }),
    fam('dravos', 'Dravos', 'thessari', { high: true }),
    fam('mazur', 'Mazur', 'thessari'),
    fam('arkan', 'Arkan', 'thessari'),
    fam('kobalt', 'Kobalt', 'human'),
  ]),
  house('mull', 'mull-prime', true, [
    fam('mull', 'Mull', 'human', { ruling: true, high: true }),
    fam('hask', 'Hask', 'human', { high: true }),
    fam('corrin', 'Corrin', 'human'),
    fam('telve', 'Telve', 'doven'),
  ]),
  house('doven', 'doven-underforge', true, [
    fam('doven', 'Doven', 'doven', { ruling: true, high: true }),
    fam('tolland', 'Tolland', 'doven', { high: true }),
    fam('garrow', 'Garrow', 'doven'),
    fam('brask', 'Brask', 'doven'),
    fam('fenmark', 'Fenmark', 'gholari'),
  ]),
  house('myr', 'myr-tidehold', true, [
    fam('myr', 'Myr', 'human', { ruling: true, high: true }),
    fam('sallow', 'Sallow', 'human', { high: true }),
    fam('kell', 'Kell', 'human'),
    fam('deepshell', 'the Deepshell', 'draychi'),
    fam('tidewright', 'the Tidewright', 'draychi'),
  ]),
  house('endama', 'endama-sanctum', true, [
    fam('endama', 'Endama', 'human', { ruling: true, high: true }),
    fam('hale', 'Hale', 'human', { high: true }),
    fam('thorne', 'Thorne', 'human'),
    fam('varrow', 'Varrow', 'doven'),
  ]),
  house('gholari', 'gholari-grove', true, [
    fam('gholari', 'Gholari', 'gholari', { ruling: true, high: true }),
    fam('mirewood', 'Mirewood', 'gholari', { high: true }),
    fam('fenvault', 'the Fen Vault', 'gholari'),
    fam('rushlight', 'Rushlight', 'gholari'),
  ]),
  house('koren', 'koren-anvil', false, [
    fam('koren', 'Koren', 'korenite', { ruling: true, high: true }),
    fam('thirdforge', 'the Third Forge', 'korenite', { high: true }),
    fam('hullline', 'the Hull Line', 'korenite'),
    fam('slagward', 'the Slagward', 'korenite'),
  ]),
  house('tavareen', 'tavareen-hightavar', true, [
    fam('tavareen', 'Tavareen', 'tavari', { ruling: true, high: true }),
    fam('zenthi', 'Zenthi', 'tavari', { high: true }),
    fam('aerovel', 'Aerovel', 'tavari'),
    fam('lumis', 'Lumis', 'myrelic'),
  ]),
  house('vahler', 'vahler-concord', true, [
    fam('vahler', 'Vahler', 'velarai', { ruling: true, high: true }),
    fam('aeloren', 'Aeloren', 'velarai', { high: true }),
    fam('cantis', 'Cantis', 'velarai'),
    fam('sere', 'Sere', 'velarai'),
  ]),
  house('murnath', 'murnath-spire', false, [
    fam('murnath', 'Murnath', 'murnath', { ruling: true, high: true }),
    fam('highloom', 'the High Loom', 'murnath', { high: true }),
    fam('silkspire', 'Silkspire', 'murnath'),
    fam('weftholm', 'Weftholm', 'murnath'),
  ]),
  house('myrai', 'myrai-athenaeum', true, [
    fam('myrai', 'Myrai', 'myrelic', { ruling: true, high: true }),
    fam('lumeth', 'Lumeth', 'myrelic', { high: true }),
    fam('orrisel', 'Orrisel', 'myrelic'),
    fam('quill', 'Quill', 'velarai'),
  ]),
  house('azure', 'azure-tribunal', true, [
    fam('azure', 'Azure', 'azurian', { ruling: true, high: true }),
    fam('cerulon', 'Cerulon', 'azurian', { high: true }),
    fam('solenne', 'Solenne', 'azurian'),
    fam('vey', 'Vey', 'human'),
  ]),
];

type Q = { name: string; kind: string; gives: string; overseerRole?: string };
const q = (name: string, kind: string, gives: string, overseerRole?: string): Q => ({ name, kind, gives, ...(overseerRole ? { overseerRole } : {}) });

export const ARCHON_PLANETS: PlanetSeed[] = [
  {
    id: 'lumen-exalt', name: 'Lumen Exalt', houseId: 'lumen', sectorLimit: 32,
    description: 'Old, bright and crowded core world, seat of House Lumen. Its towers have been lit every night for nine hundred years.',
    sectors: [
      { key: 'exalt', name: 'The Exalt', designation: 'Court city', port: 'starport', room: 12, roomUsed: 11, population: 310000, unrest: 6, controller: 'lumen',
        peoples: { human: 86, doven: 8, azurian: 6 }, description: 'The Lantern Court, the oldest bank in the Archon and the house\'s own guard, on a hill of white stone.',
        quarters: [q('The Lantern Court', 'Seat', 'Seat of the house'), q('The Bright Bank', 'Banking', 'Loans to half the Archon', 'Master of the Bank'), q('The Lantern Guard', 'Military', '6,000 household troops', 'Captain of the Guard')],
        commoners: ['Courtier', 'Banker', 'Guardsman'] },
      { key: 'castellan', name: 'Castellan Docks', designation: 'Dock city', port: 'starport', room: 12, roomUsed: 10, population: 260000, unrest: 18, controller: 'castellan',
        peoples: { human: 70, doven: 22, gholari: 8 }, description: 'High berths, warehouses and the yards that keep Lumen\'s fleet. Run for the house by the Castellan line.',
        quarters: [q('The High Berths', 'Trade', 'Most of Lumen\'s trade', 'Portmaster'), q('Castellan Yards', 'Industry', 'Components from Doven metal', 'Master of the Yards')],
        commoners: ['Dockworker', 'Cargo hauler', 'Smuggler'] },
      { key: 'ardent', name: 'The Ardent Fields', designation: 'Farmland', port: 'landing field', room: 14, roomUsed: 9, population: 180000, unrest: 10, controller: 'ardent',
        peoples: { human: 88, doven: 12 }, description: 'Wide, careful farmland that has fed the capital for centuries.',
        quarters: [q('The Ardent Granaries', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer', 'Miller'] },
      { key: 'brightwater', name: 'Brightwater', designation: 'Drill grounds', port: 'landing field', room: 10, roomUsed: 6, population: 90000, unrest: 4, controller: 'brightwater',
        peoples: { human: 95, doven: 5 }, description: 'Parade grounds and the academy where Lumen drills the best-ordered host in the Archon.',
        quarters: [q('The Brightwater Academy', 'Training', 'Officers and knights', 'Drillmaster')],
        commoners: ['Cadet'] },
    ],
  },
  {
    id: 'varngotha-gorhan', name: 'Gorhan Deep', houseId: 'varngotha', sectorLimit: 22,
    description: 'Ash highlands under a dim sun, and the cave-cities beneath them where the Varn\'Gothan keep their light low.',
    sectors: [
      { key: 'sharded', name: 'The Sharded Hall', designation: 'Cave seat', port: 'spaceport', room: 10, roomUsed: 8, population: 70000, unrest: 3, controller: 'glassseam',
        peoples: { varngotha: 100 }, description: 'Where the Council of the Sharded sits, each seat a bloodline marked in scars and embedded glass.',
        quarters: [q('The Council of the Sharded', 'Seat', 'Seat of the house'), q('The Ordeal Pits', 'Training', 'Proving worth by ordeal', 'Keeper of the Ordeal')],
        commoners: ['Scar-wright', 'Hall warden'] },
      { key: 'ironvein', name: 'The Iron Vein', designation: 'Deep mines', port: 'landing field', room: 12, roomUsed: 9, population: 110000, unrest: 8, controller: 'ironvein',
        peoples: { varngotha: 100 }, description: 'Galleries cut where no one else could stand the heat or the weight. Ore and embedding stone.',
        quarters: [q('The Vein Galleries', 'Mining', 'Metals', 'Master of the Vein')],
        commoners: ['Miner'] },
      { key: 'glassfall', name: 'Glassfall', designation: 'Works', port: 'landing field', room: 10, roomUsed: 6, population: 60000, unrest: 5, controller: 'stonecrest',
        peoples: { varngotha: 100 }, description: 'The embedding forges: glass, stone and metal made fit to live in a titan\'s skin, and the materials works that grew from them.',
        quarters: [q('The Embedding Forges', 'Works', 'Components and armour', 'Forgemaster')],
        commoners: ['Forge hand'] },
      { key: 'ashward', name: 'Ashward', designation: 'Highland', port: 'none', room: 14, roomUsed: 4, population: 40000, unrest: 6, controller: 'ashbrand',
        peoples: { varngotha: 100 }, description: 'Grey highland where the Ash Brand herd and grow what little the Varn\'Gothan eat.',
        quarters: [q('The Ash Terraces', 'Farming', 'Provisions, sparingly', 'Herd-keeper')],
        commoners: ['Herder'] },
    ],
  },
  {
    id: 'theaszar-academae', name: 'Szar Academae', houseId: 'theaszar', sectorLimit: 28,
    description: 'Copper-red world of academies and arenas. Half the knights of the Archon learned their first forms here.',
    sectors: [
      { key: 'academae', name: 'The Academae', designation: 'Academy city', port: 'spaceport', room: 12, roomUsed: 11, population: 240000, unrest: 5, controller: 'theaszar',
        peoples: { thessari: 84, human: 10, doven: 6 }, description: 'The Horned Seat, the great academy and the honour courts, where duels settle what the Numarade cannot.',
        quarters: [q('The Horned Seat', 'Seat', 'Seat of the house'), q('The Grand Academy', 'Training', 'Knights for half the Archon, for a fee', 'Master of the Academy'), q('The Honour Courts', 'Law', 'Duels judged, and fees for judging them', 'High Arbiter')],
        commoners: ['Cadet', 'Arena steward'] },
      { key: 'sift', name: 'The Sift Grounds', designation: 'Arena district', port: 'spaceport', room: 10, roomUsed: 8, population: 150000, unrest: 24, controller: 'dravos',
        peoples: { thessari: 60, human: 25, doven: 10, serathi: 5 }, description: 'Where the sift trials are held, and beneath them the pits the house would rather not know about.',
        quarters: [q('The Sift Arena', 'Arena', 'Champions found, and the crowds that pay to watch', 'Master of the Sift'), q('The Undercircuit', 'Commerce', 'Pit fights and wagers · a black market', 'Pit boss')],
        commoners: ['Pit fighter', 'Bookmaker', 'Smuggler'] },
      { key: 'dravos', name: 'Dravos March', designation: 'Farmland', port: 'landing field', room: 14, roomUsed: 8, population: 160000, unrest: 9, controller: 'dravos',
        peoples: { thessari: 75, human: 15, doven: 10 }, description: 'Red-soiled plains under the Dravos line.',
        quarters: [q('The March Fields', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer'] },
      { key: 'mazur', name: 'Mazur Works', designation: 'Foundry city', port: 'landing field', room: 10, roomUsed: 7, population: 120000, unrest: 15, controller: 'mazur',
        peoples: { thessari: 55, doven: 40, human: 5 }, description: 'Foundries that make the academies\' arms and armour.',
        quarters: [q('The Mazur Foundries', 'Industry', 'Metals', 'Forgemaster')],
        commoners: ['Foundry worker'] },
    ],
  },
  {
    id: 'mull-prime', name: 'Mull', houseId: 'mull', sectorLimit: 26,
    description: 'The house world of House Mull. Temperate, orderly and hard to read.',
    sectors: [
      { key: 'seat', name: 'Mullhold', designation: 'Seat city', port: 'starport', room: 12, roomUsed: 10, population: 230000, unrest: 8, controller: 'mull',
        peoples: { human: 82, doven: 12, gholari: 6 }, description: 'A walled city that keeps its own counsel.',
        quarters: [q('The Quiet Seat', 'Seat', 'Seat of the house'), q('Mullhold Market', 'Trade', 'Trade', 'Portmaster')],
        commoners: ['Clerk', 'Trader'] },
      { key: 'hask', name: 'Hask Valley', designation: 'Farmland', port: 'landing field', room: 14, roomUsed: 9, population: 170000, unrest: 10, controller: 'hask',
        peoples: { human: 90, doven: 10 }, description: 'River farms under the Hask family.',
        quarters: [q('The Hask Farms', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer'] },
      { key: 'corrin', name: 'Corrin Pits', designation: 'Mining region', port: 'landing field', room: 12, roomUsed: 8, population: 130000, unrest: 20, controller: 'corrin',
        peoples: { human: 60, doven: 40 }, description: 'Open pits and smelters.',
        quarters: [q('The Corrin Smelters', 'Mining', 'Metals', 'Mine Overseer')],
        commoners: ['Miner'] },
      { key: 'telve', name: 'Telve Station', designation: 'Refinery', port: 'spaceport', room: 8, roomUsed: 5, population: 50000, unrest: 12, controller: 'telve',
        peoples: { doven: 70, human: 30 }, description: 'A fuel refinery the Telve guild runs for the house.',
        quarters: [q('The Telve Refinery', 'Refining', 'Fuel from Navisium', 'Chief Engineer')],
        commoners: ['Refinery hand'] },
    ],
  },
  {
    id: 'doven-underforge', name: 'The Underforge', houseId: 'doven', sectorLimit: 34,
    description: 'A world worked from the inside: guild-halls, forges and shafts under a surface no one bothers with.',
    sectors: [
      { key: 'guildhall', name: 'The Guildhall Deep', designation: 'Guild city', port: 'starport', room: 12, roomUsed: 11, population: 280000, unrest: 7, controller: 'doven',
        peoples: { doven: 88, gholari: 6, human: 6 }, description: 'The Guildhall, where every debt in the Archon owed to a Doven guild is written down, and the exchange that trades them.',
        quarters: [q('The Guildhall', 'Seat', 'Seat of the house'), q('The Guild Exchange', 'Commerce', 'Guild dues and the trade in debts', 'Guild Factor'), q('The Ledger Halls', 'Records', 'Who owes the guilds, and how much', 'Master of Ledgers')],
        commoners: ['Guild clerk', 'Trader'] },
      { key: 'forge', name: 'The Underforge', designation: 'Foundry city', port: 'spaceport', room: 14, roomUsed: 12, population: 300000, unrest: 20, controller: 'tolland',
        peoples: { doven: 90, gholari: 5, human: 5 }, description: 'The forges that gave the world its name: armour, hulls, plate and the machines that make them.',
        quarters: [q('The Great Forge', 'Industry', 'Metals into plate and machines', 'Forgemaster'), q('The Armour Halls', 'Arms', 'Components · armour for half the Archon', 'Master of Arms')],
        commoners: ['Foundry worker', 'Foundry worker', 'Machinist'] },
      { key: 'garrow', name: 'Garrow Shafts', designation: 'Mining region', port: 'landing field', room: 14, roomUsed: 11, population: 220000, unrest: 26, controller: 'garrow',
        peoples: { doven: 95, gholari: 5 }, description: 'The deepest shafts in the Archon. The Garrow family has dug them for six hundred years.',
        quarters: [q('The Garrow Deeps', 'Mining', 'Metals', 'Mine Overseer')],
        commoners: ['Miner', 'Miner'] },
      { key: 'brask', name: 'Brask Docks', designation: 'Yard city', port: 'starport', room: 10, roomUsed: 8, population: 140000, unrest: 15, controller: 'brask',
        peoples: { doven: 80, human: 12, gholari: 8 }, description: 'Repair docks that half the Archon\'s ships pass through, sooner or later.',
        quarters: [q('The Brask Yards', 'Trade', 'Repairs for anyone who pays', 'Yard Foreman')],
        commoners: ['Dockworker', 'Smuggler'] },
    ],
  },
  {
    id: 'myr-tidehold', name: 'Myr Tidehold', houseId: 'myr', sectorLimit: 28,
    description: 'A wet world of cliff-cities and warm shallows, with the Draychi yards in orbit above it.',
    sectors: [
      { key: 'tidehold', name: 'Tidehold', designation: 'Cliff city', port: 'starport', room: 12, roomUsed: 10, population: 230000, unrest: 9, controller: 'myr',
        peoples: { human: 80, draychi: 15, gholari: 5 }, description: 'The house seat on the sea-cliffs, and the hall where Myr argues its cases.',
        quarters: [q('The Tide Seat', 'Seat', 'Seat of the house'), q('The Hall of Pleas', 'Law', 'Claims pressed and won', 'Master of Pleas'), q('The Caige Guard', 'Military', 'Caige-wielders of the house', 'Commander of the Guard')],
        commoners: ['Advocate', 'Guardsman'] },
      { key: 'shellyards', name: 'The Shell Yards', designation: 'Orbital yards', port: 'starport', room: 12, roomUsed: 10, population: 120000, unrest: 14, controller: 'deepshell',
        peoples: { draychi: 75, human: 25 }, description: 'Orbital yards built and crewed by Draychi engineers: the reason Myr keeps the biggest fleet in the Archon.',
        quarters: [q('The Shell Yards', 'Industry', 'Ships built and kept', 'Yard Master'), q('Deepshell Works', 'Works', 'Components', 'Chief Engineer')],
        commoners: ['Yard hand', 'Engineer'] },
      { key: 'sallow', name: 'Sallow Shallows', designation: 'Sea farms', port: 'landing field', room: 14, roomUsed: 8, population: 170000, unrest: 8, controller: 'sallow',
        peoples: { human: 55, draychi: 45 }, description: 'Kelp beds and fish pens in the warm shallows.',
        quarters: [q('The Sallow Pens', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Pen-keeper', 'Diver'] },
      { key: 'kell', name: 'Kell Port', designation: 'Port city', port: 'spaceport', room: 10, roomUsed: 8, population: 110000, unrest: 17, controller: 'kell',
        peoples: { human: 70, draychi: 20, doven: 10 }, description: 'Where Myr\'s trade comes down from orbit.',
        quarters: [q('The Kell Exchange', 'Trade', 'Trade', 'Portmaster')],
        commoners: ['Dockworker', 'Trader'] },
    ],
  },
  {
    id: 'endama-sanctum', name: 'Endama Sanctum', houseId: 'endama', sectorLimit: 28,
    description: 'Heavily fortified world: seat of the house, its temples, its academies and its arms factories.',
    sectors: [
      { key: 'sanctum', name: 'The Sanctum', designation: 'Fortress-temple', port: 'spaceport', room: 12, roomUsed: 11, population: 260000, unrest: 5, controller: 'endama',
        peoples: { human: 92, doven: 8 }, description: 'Massive fortresses around the High Temple, where the house\'s soldiers seek guidance before battle.',
        quarters: [q('The Sanctum Seat', 'Seat', 'Seat of the house'), q('The High Temple', 'Temple', 'Battle as sacred duty', 'High Priest'), q('The Sanctum Garrison', 'Military', '12,000 shieldbearers', 'Garrison Commander')],
        commoners: ['Acolyte', 'Shieldbearer', 'Pilgrim'] },
      { key: 'armouries', name: 'The Arms Foundries', designation: 'Factory city', port: 'spaceport', room: 12, roomUsed: 10, population: 210000, unrest: 18, controller: 'thorne',
        peoples: { human: 70, doven: 30 }, description: 'Factories for heavy weaponry and military vehicles.',
        quarters: [q('The Arms Foundries', 'Arms', 'Heavy weapons and vehicles', 'Master of Arms')],
        commoners: ['Foundry worker', 'Machinist'] },
      { key: 'hale', name: 'Hale Academies', designation: 'Military academies', port: 'landing field', room: 10, roomUsed: 8, population: 120000, unrest: 4, controller: 'hale',
        peoples: { human: 95, doven: 5 }, description: 'Where Endama\'s knights and heavy infantry are made.',
        quarters: [q('The Hale Academy', 'Training', 'Knights and heavy infantry', 'Drillmaster')],
        commoners: ['Cadet'] },
      { key: 'fields', name: 'The Thorne Fields', designation: 'Farmland', port: 'landing field', room: 14, roomUsed: 10, population: 190000, unrest: 12, controller: 'thorne',
        peoples: { human: 85, doven: 15 }, description: 'Farms that feed the fortresses, and never quite enough.',
        quarters: [q('The Thorne Granaries', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer'] },
    ],
  },
  {
    id: 'gholari-grove', name: 'The Scented Grove', houseId: 'gholari', sectorLimit: 20,
    description: 'Humid fungal wetlands and grove-cities whose air carries meaning to those who can read it.',
    sectors: [
      { key: 'grove', name: 'The Scented Grove', designation: 'Grove city', port: 'spaceport', room: 10, roomUsed: 8, population: 150000, unrest: 4, controller: 'gholari',
        peoples: { gholari: 85, human: 8, doven: 7 }, description: 'The house seat, and the Memory Consulate where other houses bring their disputes to be judged.',
        quarters: [q('The Grove Seat', 'Seat', 'Seat of the house'), q('The Memory Consulate', 'Arbitration', 'Disputes judged, for a fee', 'High Arbiter')],
        commoners: ['Translator', 'Arbiter\'s clerk'] },
      { key: 'fenvault', name: 'The Fen Vault', designation: 'Memory vault', port: 'none', room: 8, roomUsed: 5, population: 40000, unrest: 2, controller: 'fenvault',
        peoples: { gholari: 100 }, description: 'Where the memory-keepers hold what was said and done, and will swear to it.',
        quarters: [q('The Memory Vault', 'Archive', 'Records sworn true', 'Keeper of Memory')],
        commoners: ['Memory-keeper'] },
      { key: 'mirewood', name: 'Mirewood', designation: 'Fungal gardens', port: 'landing field', room: 14, roomUsed: 8, population: 120000, unrest: 7, controller: 'mirewood',
        peoples: { gholari: 80, doven: 10, human: 10 }, description: 'Subterranean gardens and wetland farms that feed the grove-cities and sell what is left.',
        quarters: [q('The Mirewood Gardens', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Gardener', 'Gardener'] },
    ],
  },
  {
    id: 'koren-anvil', name: "Ko'ren Anvil", houseId: 'koren', sectorLimit: 22,
    description: 'Hot, dry forge-world ringed with slipways. The Ko\'renites like it loud.',
    sectors: [
      { key: 'anvil', name: 'The Anvil', designation: 'Forge city', port: 'starport', room: 12, roomUsed: 11, population: 160000, unrest: 8, controller: 'koren',
        peoples: { korenite: 92, doven: 8 }, description: 'The house seat and the forge-guardians who keep it.',
        quarters: [q('The Anvil Seat', 'Seat', 'Seat of the house'), q('The Forge Guardians', 'Military', 'Forge-guardians and strike teams', 'Guardian Commander')],
        commoners: ['Forge guard', 'Smith'] },
      { key: 'thirdforge', name: 'The Third Forge', designation: 'Works', port: 'spaceport', room: 10, roomUsed: 9, population: 110000, unrest: 12, controller: 'thirdforge',
        peoples: { korenite: 85, doven: 15 }, description: 'Caige-housings and the finest components in the Archon.',
        quarters: [q('The Housing Works', 'Works', 'Components · Caige-housings', 'Master of the Forge')],
        commoners: ['Machinist'] },
      { key: 'hullline', name: 'The Hull Line', designation: 'Slipways', port: 'starport', room: 12, roomUsed: 10, population: 130000, unrest: 15, controller: 'hullline',
        peoples: { korenite: 80, doven: 20 }, description: 'Slipways where the hulls of other houses\' fleets are laid down.',
        quarters: [q('The Slipways', 'Industry', 'Hulls for other houses', 'Master Shipwright')],
        commoners: ['Yard hand', 'Yard hand'] },
      { key: 'slag', name: 'The Slag Wastes', designation: 'Mining region', port: 'landing field', room: 14, roomUsed: 7, population: 70000, unrest: 22, controller: 'slagward',
        peoples: { korenite: 70, doven: 30 }, description: 'Strip mines and slag heaps that feed the forges, never fast enough.',
        quarters: [q('The Slag Mines', 'Mining', 'Metals', 'Mine Overseer')],
        commoners: ['Miner'] },
    ],
  },
  {
    id: 'tavareen-hightavar', name: 'High Tavar', houseId: 'tavareen', sectorLimit: 18,
    description: 'A gas world with no ground worth the name. The Tavari live in cities that float in its high, light air.',
    sectors: [
      { key: 'still', name: 'High Tavar', designation: 'Floating city', port: 'spaceport', room: 10, roomUsed: 8, population: 140000, unrest: 4, controller: 'tavareen',
        peoples: { tavari: 88, myrelic: 7, human: 5 }, description: 'The house seat, and the sanctum where the Tavari study gravity as others study scripture.',
        quarters: [q('The Still Seat', 'Seat', 'Seat of the house'), q('The Gravity Sanctum', 'Research', 'Spiritual gravity research', 'Sanctum Elder')],
        commoners: ['Acolyte', 'Scholar'] },
      { key: 'aerovel', name: 'Aerovel', designation: 'Navigators\' city', port: 'starport', room: 10, roomUsed: 7, population: 100000, unrest: 8, controller: 'aerovel',
        peoples: { tavari: 80, human: 10, serathi: 10 }, description: 'Where the house trains its navigators and hires them out to anyone with a hard route.',
        quarters: [q('The Navigators\' Hall', 'Trade', 'Pilots and routes for hire', 'Master Navigator')],
        commoners: ['Navigator', 'Pilot'] },
      { key: 'zenthi', name: 'The Zenthi Gardens', designation: 'Cloud farms', port: 'landing field', room: 12, roomUsed: 7, population: 90000, unrest: 6, controller: 'zenthi',
        peoples: { tavari: 90, myrelic: 10 }, description: 'Hanging farms on floating platforms.',
        quarters: [q('The Cloud Farms', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer'] },
    ],
  },
  {
    id: 'vahler-concord', name: 'Vahl Concord', houseId: 'vahler', sectorLimit: 18,
    description: 'A gentle world of terraces and conservatories, where everything is designed and nothing is loud.',
    sectors: [
      { key: 'concord', name: 'The Concord', designation: 'Court city', port: 'spaceport', room: 10, roomUsed: 8, population: 130000, unrest: 4, controller: 'vahler',
        peoples: { velarai: 85, human: 10, myrelic: 5 }, description: 'The house seat, and the internal affairs apparatus that keeps its records, its vassals and its standing.',
        quarters: [q('The Concord Seat', 'Seat', 'Seat of the house'), q('The Hall of Records', 'Records', 'Records, dossiers and vassal relations', 'Keeper of Records'), q('The Conservatory', 'Culture', 'Music and design sold abroad', 'Master of the Conservatory')],
        commoners: ['Archivist', 'Musician'] },
      { key: 'aeloren', name: 'The Aeloren Terraces', designation: 'Farmland', port: 'landing field', room: 12, roomUsed: 7, population: 90000, unrest: 6, controller: 'aeloren',
        peoples: { velarai: 80, human: 20 }, description: 'Terraced orchards and fields.',
        quarters: [q('The Aeloren Orchards', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer'] },
      { key: 'cantis', name: 'Cantis', designation: 'Works', port: 'landing field', room: 8, roomUsed: 5, population: 60000, unrest: 8, controller: 'cantis',
        peoples: { velarai: 70, doven: 20, human: 10 }, description: 'Small, careful workshops of harmonic engineering.',
        quarters: [q('The Tuning Works', 'Works', 'Components, in small numbers', 'Master of the Works')],
        commoners: ['Artisan'] },
    ],
  },
  {
    id: 'murnath-spire', name: 'The Ninth Spire', houseId: 'murnath', sectorLimit: 22,
    description: 'Warm, humid world of vertical cities. The ninth and tallest spire is the house seat.',
    sectors: [
      { key: 'spire', name: 'The Ninth Spire', designation: 'Spire city', port: 'starport', room: 12, roomUsed: 10, population: 170000, unrest: 6, controller: 'murnath',
        peoples: { murnath: 88, doven: 7, human: 5 }, description: 'A city that climbs: the Loom Seat at the top, and the woven archive of the house\'s laws below it.',
        quarters: [q('The Loom Seat', 'Seat', 'Seat of the house'), q('The Woven Archive', 'Records', 'Laws written in silk glyphs', 'Keeper of the Weave')],
        commoners: ['Weaver', 'Climber'] },
      { key: 'silkhalls', name: 'The Silk Halls', designation: 'Textile city', port: 'spaceport', room: 10, roomUsed: 9, population: 130000, unrest: 12, controller: 'highloom',
        peoples: { murnath: 90, human: 10 }, description: 'Where Murnath silk is spun, and sold to every house that can afford it.',
        quarters: [q('The Silk Halls', 'Commerce', 'Silk sold across the Archon', 'Silk Factor')],
        commoners: ['Spinner', 'Trader'] },
      { key: 'fortressworks', name: 'The Fortress Works', designation: 'Works', port: 'landing field', room: 12, roomUsed: 8, population: 90000, unrest: 10, controller: 'silkspire',
        peoples: { murnath: 70, doven: 30 }, description: 'Designers and builders of other houses\' fortresses. They keep the plans.',
        quarters: [q('The Fortress Works', 'Industry', 'Fortresses designed and raised for others', 'Master Architect')],
        commoners: ['Mason', 'Draughtsman'] },
      { key: 'undergrowth', name: 'The Undergrowth', designation: 'Forest farms', port: 'none', room: 14, roomUsed: 6, population: 70000, unrest: 7, controller: 'weftholm',
        peoples: { murnath: 85, gholari: 15 }, description: 'Farms in the deep forest between the spires.',
        quarters: [q('The Undergrowth Farms', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Forager'] },
    ],
  },
  {
    id: 'myrai-athenaeum', name: 'Myrai Athenaeum', houseId: 'myrai', sectorLimit: 18,
    description: 'Quiet world of libraries and observatories. Its people glow faintly in the dark.',
    sectors: [
      { key: 'athenaeum', name: 'The Athenaeum', designation: 'Library city', port: 'spaceport', room: 10, roomUsed: 9, population: 140000, unrest: 4, controller: 'myrai',
        peoples: { myrelic: 86, velarai: 8, human: 6 }, description: 'The house seat and the great library, which holds more of the Archon\'s history than the Archon does.',
        quarters: [q('The Lamplit Seat', 'Seat', 'Seat of the house'), q('The Great Athenaeum', 'Archive', 'History kept, and theory made', 'Master of the Athenaeum')],
        commoners: ['Scholar', 'Copyist'] },
      { key: 'lumeth', name: 'The Lumeth Observatories', designation: 'Research district', port: 'landing field', room: 10, roomUsed: 6, population: 70000, unrest: 5, controller: 'lumeth',
        peoples: { myrelic: 90, velarai: 10 }, description: 'Observatories and laboratories. What they learn, they sell.',
        quarters: [q('The Observatories', 'Research', 'Components and learning', 'Provost')],
        commoners: ['Researcher'] },
      { key: 'orrisel', name: 'Orrisel Vale', designation: 'Farmland', port: 'landing field', room: 12, roomUsed: 7, population: 90000, unrest: 7, controller: 'orrisel',
        peoples: { myrelic: 80, human: 20 }, description: 'River farms below the observatories.',
        quarters: [q('The Orrisel Farms', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Farmer'] },
    ],
  },
  {
    id: 'azure-tribunal', name: 'Azure Tribunal', houseId: 'azure', sectorLimit: 20,
    description: 'Opulent world of embassies and courts, where half the treaties of the Archon were written.',
    sectors: [
      { key: 'tribunal', name: 'The Tribunal', designation: 'Court city', port: 'starport', room: 12, roomUsed: 10, population: 170000, unrest: 4, controller: 'azure',
        peoples: { azurian: 82, human: 12, gholari: 6 }, description: 'The house seat, the High Tribunal and the ring of embassies around it.',
        quarters: [q('The Azure Seat', 'Seat', 'Seat of the house'), q('The High Tribunal', 'Law', 'Treaties written, disputes settled', 'High Justice'), q('The Embassy Ring', 'Diplomacy', 'Envoys from every house', 'Master of Embassies')],
        commoners: ['Clerk', 'Envoy\'s servant'] },
      { key: 'cerulon', name: 'The Cerulon Markets', designation: 'Market city', port: 'spaceport', room: 10, roomUsed: 8, population: 120000, unrest: 10, controller: 'cerulon',
        peoples: { azurian: 60, human: 25, doven: 15 }, description: 'Rich markets that live on the embassies.',
        quarters: [q('The Cerulon Markets', 'Commerce', 'Trade', 'Market Master')],
        commoners: ['Trader', 'Smuggler'] },
      { key: 'solenne', name: 'The Solenne Gardens', designation: 'Farmland', port: 'landing field', room: 12, roomUsed: 7, population: 80000, unrest: 6, controller: 'solenne',
        peoples: { azurian: 75, human: 25 }, description: 'Garden estates and orchards.',
        quarters: [q('The Solenne Orchards', 'Farming', 'Provisions', 'Factor')],
        commoners: ['Gardener'] },
    ],
  },
];

/** What each new quarter makes and costs, per Phase. Set from the house's character; the holdings beyond the
 *  capital (economy.ts ESTATES) are tuned so each house ends with its own shape of surplus and shortage. */
export const ARCHON_QUARTERS: Record<string, QuarterEconomy> = {
  // Lumen
  'The Lantern Court': { flow: { othes: -250 } },
  'The Bright Bank': { flow: { othes: 1400 }, takings: true },
  'The Lantern Guard': { flow: { othes: -700, provisions: -60 } },
  'The High Berths': { flow: { othes: 1500, fuel: -6 }, takings: true },
  'Castellan Yards': { flow: { othes: -120, metals: -40, components: 8 } },
  'The Ardent Granaries': { flow: { provisions: 360 } },
  'The Brightwater Academy': { flow: { othes: -150 } },
  // Varn'Gotha
  'The Council of the Sharded': { flow: { othes: -200 } },
  'The Ordeal Pits': { flow: { othes: -120 } },
  'The Vein Galleries': { flow: { metals: 220 } },
  'The Embedding Forges': { flow: { navisium: -8, metals: -50, components: 12 } },
  'The Ash Terraces': { flow: { provisions: 90 } },
  // TheaSzar
  'The Horned Seat': { flow: { othes: -220 } },
  'The Grand Academy': { flow: { othes: 600 } },
  'The Honour Courts': { flow: { othes: 400 }, takings: true },
  'The Sift Arena': { flow: { othes: 350 }, takings: true },
  'The Undercircuit': { flow: { othes: 450 }, takings: true },
  'The March Fields': { flow: { provisions: 300 } },
  'The Mazur Foundries': { flow: { metals: 180 } },
  // Mull
  'The Quiet Seat': { flow: { othes: -200 } },
  'Mullhold Market': { flow: { othes: 1100, fuel: -4 }, takings: true },
  'The Hask Farms': { flow: { provisions: 320 } },
  'The Corrin Smelters': { flow: { metals: 200 } },
  'The Telve Refinery': { flow: { navisium: -15, fuel: 30 } },
  // Doven
  'The Guildhall': { flow: { othes: -220 } },
  'The Guild Exchange': { flow: { othes: 1600 }, takings: true },
  'The Ledger Halls': { flow: { othes: -100 }, computing: 40 },
  'The Great Forge': { flow: { metals: 260 } },
  'The Armour Halls': { flow: { navisium: -10, metals: -60, components: 18 } },
  'The Garrow Deeps': { flow: { metals: 300 } },
  'The Brask Yards': { flow: { othes: 900, metals: -20 }, takings: true },
  // Myr
  'The Tide Seat': { flow: { othes: -220 } },
  'The Hall of Pleas': { flow: { othes: 300 } },
  'The Caige Guard': { flow: { othes: -350, provisions: -20 } },
  'The Shell Yards': { flow: { othes: -200, metals: -40 } },
  'Deepshell Works': { flow: { navisium: -6, metals: -20, components: 8 } },
  'The Sallow Pens': { flow: { provisions: 380 } },
  'The Kell Exchange': { flow: { othes: 1200, fuel: -5 }, takings: true },
  // Endama
  'The Sanctum Seat': { flow: { othes: -200 } },
  'The High Temple': { flow: { othes: -150 } },
  'The Sanctum Garrison': { flow: { othes: -800, provisions: -80 } },
  'The Arms Foundries': { flow: { navisium: -8, metals: -60, components: 12 } },
  'The Hale Academy': { flow: { othes: -150 } },
  'The Thorne Granaries': { flow: { provisions: 340 } },
  // Gholari
  'The Grove Seat': { flow: { othes: -180 } },
  'The Memory Consulate': { flow: { othes: 800 }, takings: true },
  'The Memory Vault': { flow: { othes: -120 }, computing: 50 },
  'The Mirewood Gardens': { flow: { provisions: 380 } },
  // Koren
  'The Anvil Seat': { flow: { othes: -200 } },
  'The Forge Guardians': { flow: { othes: -450, provisions: -30 } },
  'The Housing Works': { flow: { navisium: -12, metals: -60, components: 15 } },
  'The Slipways': { flow: { othes: 900, metals: -80 } },
  'The Slag Mines': { flow: { metals: 150 } },
  // Tavareen
  'The Still Seat': { flow: { othes: -180 } },
  'The Gravity Sanctum': { flow: { othes: -120 }, computing: 60 },
  'The Navigators\' Hall': { flow: { othes: 1000, fuel: -6 }, takings: true },
  'The Cloud Farms': { flow: { provisions: 240 } },
  // Vahler
  'The Concord Seat': { flow: { othes: -180 } },
  'The Hall of Records': { flow: { othes: -100 }, computing: 40 },
  'The Conservatory': { flow: { othes: 700 } },
  'The Aeloren Orchards': { flow: { provisions: 220 } },
  'The Tuning Works': { flow: { navisium: -4, metals: -15, components: 5 } },
  // Murnath
  'The Loom Seat': { flow: { othes: -180 } },
  'The Woven Archive': { flow: { othes: -80 } },
  'The Silk Halls': { flow: { othes: 1100 }, takings: true },
  'The Fortress Works': { flow: { othes: 600, metals: -50 } },
  'The Undergrowth Farms': { flow: { provisions: 200 } },
  // Myrai
  'The Lamplit Seat': { flow: { othes: -180 } },
  'The Great Athenaeum': { flow: { othes: -150 }, computing: 120 },
  'The Observatories': { flow: { othes: 400, navisium: -4, metals: -10, components: 6 } },
  'The Orrisel Farms': { flow: { provisions: 230 } },
  // Azure
  'The Azure Seat': { flow: { othes: -220 } },
  'The High Tribunal': { flow: { othes: 700 } },
  'The Embassy Ring': { flow: { othes: -150 } },
  'The Cerulon Markets': { flow: { othes: 1200 }, takings: true },
  'The Solenne Orchards': { flow: { provisions: 240 } },
};

/** The people the vault names, made real in their houses. */
export interface CanonPerson {
  houseId: string;
  family: string;
  species: SpeciesId;
  given: string;
  sex: 'm' | 'f';
  age: number;
  role: string;
  focus: string;
  seat?: CouncilSeat;
  traits?: TraitInstance[];
  flags?: Omit<FlagInstance, 'since'>[];
  resonance?: Resonance;
  /** Sector key on the house capital, if not the seat. */
  at?: string;
}

export const CANON_PEOPLE: CanonPerson[] = [
  // Myr (Valence Group record and the canon character list)
  { houseId: 'myr', family: 'myr', species: 'human', given: 'Zarei', sex: 'm', age: 52, role: 'Escort commander', focus: 'grandMaster', seat: 'grandMaster',
    traits: [{ id: 'coldBlooded' }, { id: 'honourBound' }, { id: 'battleScarred' }], flags: [{ id: 'caigeBonded' }], resonance: { degrees: 190, band: 'ambercore', type: 'gravitic' } },
  { houseId: 'myr', family: 'myr', species: 'human', given: 'Eris', sex: 'f', age: 38, role: 'Speaker for the house', focus: 'envoy', seat: 'envoy',
    traits: [{ id: 'charismatic' }, { id: 'silverTongued' }, { id: 'proud' }] },
  { houseId: 'myr', family: 'myr', species: 'human', given: 'Sorin', sex: 'm', age: 29, role: 'Duelist', focus: 'champion', seat: 'champion',
    traits: [{ id: 'duelistsCreed' }, { id: 'ambitious' }, { id: 'proud' }, { id: 'cunning' }], flags: [{ id: 'caigeBonded' }], resonance: { degrees: 176, band: 'ambercore', type: 'magnetic' } },
  // TheaSzar (Tairn Kobalt canon story): sold, a pit slave, killed Garin Vocarr at fourteen, a year and a half
  // in the pits, then the sift; a Champion Candidate with a cleaver Caige and contact gravitic resonance.
  { houseId: 'theaszar', family: 'kobalt', species: 'human', given: 'Tairn', sex: 'm', age: 16, role: 'Champion Candidate', focus: 'champion', at: 'sift',
    traits: [{ id: 'ambitious' }, { id: 'proud' }, { id: 'brave' }, { id: 'victorOf', detail: 'the Sift' }, { id: 'streetWise' }],
    flags: [{ id: 'caigeBonded', detail: 'a massive cleaver' }], resonance: { degrees: 230, band: 'ambercore', type: 'gravitic' } },
  // Vahler (Remiah Voxillian Vahler canon): adopted as an infant, not in the succession, an advisor to the house's
  // internal affairs apparatus: records, political analysis and vassal relations.
  { houseId: 'vahler', family: 'vahler', species: 'velarai', given: 'Remiah', sex: 'f', age: 20, role: 'Advisor, internal affairs', focus: 'scholar',
    traits: [{ id: 'archivist' }, { id: 'linguist' }, { id: 'merciful' }], flags: [{ id: 'ward', detail: 'a foundling of a razed frontier world, raised as family' }] },
];

/** How each new house is known to fight, where doctrine.ts has no entry. */
export const MORE_DOCTRINE = {
  gholari: { style: 'attrition', cards: ['fortress', 'attrition', 'whispers'], tell: 'Gholari never hurry a siege, and they always know who inside is afraid.' },
  tavareen: { style: 'raid', cards: ['deepRaid', 'elastic', 'silent'], tell: 'Tavareen comes from above and does not stay to hold a line.' },
  vahler: { style: 'balanced', cards: ['fortress', 'elastic'], tell: 'Vahler fights to lose nobody. It would rather not fight at all.' },
  myrai: { style: 'balanced', cards: ['whispers', 'elastic', 'concentration'], tell: 'Myrai watches the first battle and fights the second one perfectly.' },
} as const;
