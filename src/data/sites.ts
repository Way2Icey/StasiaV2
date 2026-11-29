// What each house makes beyond its capital, place by place: the sites a spy can find and a saboteur can hit.
// Together each house's sites make exactly its ESTATES flow (economy.ts), so the economy is unchanged until
// someone strikes one. The shapes follow the houses: Torvann a forge that cannot feed its monks without its
// terraces, paid from its mines; Serath fast ships, its sensor works fine, always short of fuel; Shaaliin's
// gardens and workshops, and no mines; Alerion's research stations and its second world's farms.
import type { Resource } from './economy';

export type SiteKind = 'mine' | 'refinery' | 'foundry' | 'farms' | 'works' | 'docks' | 'market';

export interface SiteDef {
  key: string;
  name: string;
  kind: SiteKind;
  /** Its share of what the house's holdings beyond the capital make each Phase. */
  flow: Partial<Record<Resource, number>>;
  /** What it is, for the dossier. */
  note: string;
}

export const SITE_KIND_LABEL: Record<SiteKind, string> = {
  mine: 'Mine', refinery: 'Refinery', foundry: 'Foundry', farms: 'Farms', works: 'Works', docks: 'Docks', market: 'Markets',
};

export const ESTATE_SITES: Record<string, SiteDef[]> = {
  alerion: [
    { key: 'stations', name: 'The research stations', kind: 'works', flow: { components: 22, othes: 120 }, note: 'Six to eight stations that make components and sell learning.' },
    { key: 'farms', name: "The second world's farms", kind: 'farms', flow: { provisions: 210, othes: 100 }, note: 'They nearly feed the house.' },
  ],
  torvann: [
    { key: 'terraces', name: 'The monastic terraces', kind: 'farms', flow: { provisions: 1000 }, note: 'What feeds the largest legions in the Archon. Without them the monks go hungry.' },
    { key: 'deep', name: 'The deep mines of the holds', kind: 'mine', flow: { metals: 240, othes: 1200 }, note: 'Ore and coin: the mines pay for the legions.' },
    { key: 'caldera', name: 'The caldera refinery', kind: 'refinery', flow: { fuel: 25, othes: 300 }, note: 'A little fuel, refined in the volcanic heat.' },
    { key: 'tithes', name: 'The hold markets and tithes', kind: 'market', flow: { othes: 1500 }, note: "The monasteries' trade and what the holds pay." },
  ],
  serath: [
    { key: 'sensors', name: 'The sensor works', kind: 'works', flow: { components: 8, othes: 300 }, note: 'Fine components for the fast ships.' },
    { key: 'farms', name: 'The Reach farms', kind: 'farms', flow: { provisions: 230 }, note: 'Enough to feed the crews.' },
    { key: 'couriers', name: 'The courier trade', kind: 'docks', flow: { othes: 1100 }, note: 'Serath carries what others need carried, fast.' },
  ],
  shaaliin: [
    { key: 'gardens', name: 'The gardens', kind: 'farms', flow: { provisions: 420, othes: 150 }, note: 'They feed half the Reaches.' },
    { key: 'workshops', name: 'The workshops', kind: 'works', flow: { components: 12, othes: 250 }, note: 'Fine components; the house has no mines.' },
    { key: 'salons', name: 'The theatres and salons', kind: 'market', flow: { othes: 500 }, note: 'Culture sold, and the soft power that comes with it.' },
  ],
  lumen: [
    { key: 'garden', name: "The garden worlds", kind: 'farms', flow: { othes: 435, provisions: 575 }, note: "Old, careful farm-worlds of the core that feed the Exalt." },
    { key: 'banks', name: "The Lumen banks abroad", kind: 'market', flow: { othes: 1196 }, note: "Lumen money lent in every court of the Archon." },
    { key: 'ports', name: "The core-world ports", kind: 'docks', flow: { othes: 544 }, note: "Where the oldest trade lanes of the Archon end." },
    { key: 'refinery', name: "The outer refineries", kind: 'refinery', flow: { fuel: 12 }, note: "Small refineries on the house's other worlds." },
  ],
  varngotha: [
    { key: 'holds', name: "The deep holds", kind: 'mine', flow: { othes: 1710 }, note: "Cave-holds under the ash, mining ore and embedding stone." },
    { key: 'ashfarms', name: "The ash farms", kind: 'farms', flow: { provisions: 245 }, note: "Highland herds and terraces; the titans eat little, but there are many of them abroad." },
    { key: 'tithes', name: "The tithes of the bloodlines", kind: 'market', flow: { othes: 2090 }, note: "What each line of the Sharded pays the Council." },
  ],
  theaszar: [
    { key: 'academies', name: "The academies abroad", kind: 'market', flow: { othes: 1245 }, note: "Fees from the houses whose knights TheaSzar trains." },
    { key: 'marches', name: "The march worlds", kind: 'farms', flow: { othes: 208, provisions: 550 }, note: "Red-soiled farm-worlds of the Dravos and Arkan lines." },
    { key: 'circuits', name: "The duelling circuits", kind: 'market', flow: { othes: 622 }, note: "Arenas and honour courts across TheaSzar space, and the pits below them." },
    { key: 'refinery', name: "The outer refineries", kind: 'refinery', flow: { fuel: 7 }, note: "Small refineries on the house's other worlds." },
  ],
  mull: [
    { key: 'valleys', name: "The river worlds", kind: 'farms', flow: { othes: 348, provisions: 385 }, note: "Farm-worlds that keep Mull fed and quiet." },
    { key: 'refinery', name: "The Telve gas refineries", kind: 'refinery', flow: { othes: 261, fuel: 45 }, note: "Gas refineries the Telve guild runs for the house." },
    { key: 'trade', name: "The Mull trade houses", kind: 'market', flow: { othes: 1131 }, note: "Factors in every port, saying little." },
  ],
  doven: [
    { key: 'guilds', name: "The guild-halls abroad", kind: 'market', flow: { othes: 752 }, note: "Doven guild-halls in half the Archon's mines, docks and armouries, and the dues they send home." },
    { key: 'foodworlds', name: "The provisioning worlds", kind: 'farms', flow: { provisions: 595 }, note: "Surface farms on the Doven outer worlds: the Underforge cannot feed itself." },
    { key: 'works', name: "The outer armouries", kind: 'works', flow: { othes: 108 }, note: "Armouries the guilds keep beyond the capital." },
    { key: 'refinery', name: "The deep refineries", kind: 'refinery', flow: { othes: 215, fuel: 27 }, note: "Fuel for the guild ships." },
  ],
  myr: [
    { key: 'wetworlds', name: "The wet worlds", kind: 'farms', flow: { othes: 637, provisions: 465 }, note: "Sea farms of the Draychi clans on Myr's other worlds." },
    { key: 'ports', name: "The Myr ports", kind: 'docks', flow: { othes: 1592 }, note: "Ports on every world Myr holds, and a fleet to keep them." },
    { key: 'pleas', name: "The courts and claims", kind: 'market', flow: { othes: 956 }, note: "What Myr wins at law, and what others pay to settle." },
    { key: 'mines', name: "The outer mines", kind: 'mine', flow: { metals: 15 }, note: "Mines on the house's other worlds." },
    { key: 'refinery', name: "The outer refineries", kind: 'refinery', flow: { fuel: 2 }, note: "Small refineries on the house's other worlds." },
  ],
  endama: [
    { key: 'mines', name: "The mining colonies", kind: 'mine', flow: { othes: 841, metals: 40 }, note: "Colonies that mine for the arms factories." },
    { key: 'training', name: "The training worlds", kind: 'farms', flow: { othes: 336, provisions: 395 }, note: "Training worlds and their agriculture colonies, which feed the army." },
    { key: 'stations', name: "The military stations", kind: 'docks', flow: { othes: 1010 }, note: "Four or five stations: shipyards, supply hubs and training grounds." },
    { key: 'tithes', name: "The temple tithes", kind: 'market', flow: { othes: 1178 }, note: "What the faithful give." },
  ],
  gholari: [
    { key: 'fens', name: "The fen gardens", kind: 'farms', flow: { othes: 188, provisions: 20 }, note: "Wetland gardens on the cool colony worlds." },
    { key: 'consulates', name: "The memory consulates", kind: 'market', flow: { othes: 752 }, note: "Gholari arbiters and translators in every court, paid for their word." },
  ],
  koren: [
    { key: 'yards', name: "The outer slipways", kind: 'works', flow: { othes: 1410 }, note: "Slipways beyond the capital, building other houses' hulls." },
    { key: 'foodworld', name: "The provision world", kind: 'farms', flow: { provisions: 445 }, note: "A farm world the house keeps because the Anvil cannot grow anything." },
    { key: 'contracts', name: "The forge contracts", kind: 'market', flow: { othes: 940 }, note: "What other houses pay for Ko'renite work." },
    { key: 'refinery', name: "The outer refineries", kind: 'refinery', flow: { fuel: 4 }, note: "Small refineries on the house's other worlds." },
  ],
  tavareen: [
    { key: 'skim', name: "The gas skimmers", kind: 'refinery', flow: { othes: 102, fuel: 130 }, note: "Platforms that skim fuel from High Tavar's own skies." },
    { key: 'sanctuaries', name: "The floating sanctuaries", kind: 'farms', flow: { othes: 68, provisions: 55 }, note: "Low-gravity sanctuaries that grow food and take pilgrims." },
    { key: 'pilots', name: "The navigators abroad", kind: 'docks', flow: { othes: 170 }, note: "Tavari navigators hired on the hardest routes." },
  ],
  vahler: [
    { key: 'terraces', name: "The terrace worlds", kind: 'farms', flow: { othes: 230, provisions: 35 }, note: "Small, beautiful farm-worlds." },
    { key: 'culture', name: "The conservatories abroad", kind: 'market', flow: { othes: 920 }, note: "Music, design and philosophy, sold to the houses that can pay." },
    { key: 'refinery', name: "The outer refineries", kind: 'refinery', flow: { fuel: 6 }, note: "Small refineries on the house's other worlds." },
  ],
  murnath: [
    { key: 'forests', name: "The forest farms", kind: 'farms', flow: { provisions: 130 }, note: "Farms between the spires of the house's other cities." },
    { key: 'works', name: "The silk works", kind: 'works', flow: { components: 2 }, note: "Silk thread for armour and machines." },
    { key: 'trade', name: "The outer markets", kind: 'market', flow: { othes: 165 }, note: "Trade on the house's other worlds." },
  ],
  myrai: [
    { key: 'libraries', name: "The libraries abroad", kind: 'market', flow: { othes: 764 }, note: "Copies, histories and theory, sold to every court." },
    { key: 'labs', name: "The laboratories", kind: 'works', flow: { othes: 191, components: 2 }, note: "Laboratories that make fine components in small numbers." },
    { key: 'farms', name: "The vale farms", kind: 'farms', flow: { provisions: 15 }, note: "River farms." },
    { key: 'refinery', name: "The outer refineries", kind: 'refinery', flow: { fuel: 6 }, note: "Small refineries on the house's other worlds." },
  ],
  azure: [
    { key: 'embassies', name: "The embassies abroad", kind: 'market', flow: { othes: 215 }, note: "What the courts pay Azure to write their treaties." },
    { key: 'gardens', name: "The garden estates", kind: 'farms', flow: { provisions: 85 }, note: "Orchards and gardens." },
  ],
};

/** A quarter that makes something is a site too; what kind, by what it makes. */
export function quarterKind(flow: Partial<Record<Resource, number>>, name: string): SiteKind | null {
  const pos = (r: Resource) => (flow[r] ?? 0) > 0;
  if (/refiner/i.test(name) || pos('fuel')) return 'refinery';
  if (/mine|shaft|deepcut/i.test(name)) return 'mine';
  if (/foundr|forge/i.test(name) || pos('metals')) return 'foundry';
  if (pos('provisions')) return 'farms';
  if (pos('components')) return 'works';
  if (/dock|port|yard/i.test(name) && pos('othes')) return 'docks';
  if (pos('othes')) return 'market';
  return null;
}
