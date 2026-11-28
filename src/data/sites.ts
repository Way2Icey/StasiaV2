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
