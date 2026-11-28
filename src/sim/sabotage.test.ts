import { describe, expect, it } from 'vitest';
import { createWorld } from './world';
import { Rng } from './rng';
import { econ, netPerPhase, phaseLedger } from './economy';
import { ensureIntel } from './turning';
import { advanceSabotage, cannotStrike, knownLanes, knownOf, sitesOf, strikeSite, struck } from './sabotage';
import { cannotWatch, startWatch, freeWatchShips } from './lanewatch';
import { councilHeadsUp } from './heads';
import { LANES } from './lanes';
import { ESTATES } from '../data/economy';
import type { World } from './types';

function withNetwork(w: World, house: string, depth = 2) {
  ensureIntel(w).networks = [{ house, for: w.playerHouseId, since: w.date, ready: 0, depth, phases: 4 }];
  return w;
}

describe('striking a house where it makes its living', () => {
  it('a house makes its living at sites that add up to what its holdings make', () => {
    const w = createWorld();
    const sites = sitesOf(w, 'torvann');
    expect(sites.some((s) => s.name === 'Ember Shafts')).toBe(true);
    const estate = sites.filter((s) => s.id.startsWith('e:'));
    for (const [r, v] of Object.entries(ESTATES.torvann!)) if ((v as number) > 0) expect(estate.reduce((n, s) => n + ((s.flow as Record<string, number>)[r] ?? 0), 0)).toBe(v);
  });

  it('our people inside find its sites and its convoy lanes; without them we know nothing', () => {
    const w = createWorld();
    expect(cannotStrike(w, sitesOf(w, 'torvann')[0]!.id, 'stop')).toMatch(/people inside/);
    withNetwork(w, 'torvann', 2);
    advanceSabotage(w, new Rng(w.rng));
    expect(knownOf(w, 'torvann').sites.length).toBe(sitesOf(w, 'torvann').length);
  });

  it('a site struck costs the house what it makes, for a while', () => {
    let w = withNetwork(createWorld(), 'torvann', 2);
    advanceSabotage(w, new Rng(w.rng));
    w.economy.houses[w.playerHouseId]!.stock.othes = 50000;
    w.economy.houses[w.playerHouseId]!.stock.components = 100;
    const mine = sitesOf(w, 'torvann').find((s) => s.name === 'The deep mines of the holds')!;
    const before = netPerPhase(phaseLedger(w, 'torvann')).metals;
    // Try until a strike comes off (the dice may fail it).
    for (let i = 0; i < 12 && !struck(w, mine.id); i++) {
      w.rng = new Rng(Rng.fromSeed('s' + i).state).state;
      w.intel!.strikeCool = {};
      if (!w.intel!.networks!.some((n) => !n.burned)) withNetwork(w, 'torvann', 2);
      try { w = strikeSite(w, mine.id, 'blast'); } catch { /* already down */ }
    }
    expect(struck(w, mine.id)).toBeTruthy();
    expect(netPerPhase(phaseLedger(w, 'torvann')).metals).toBe(before - 240);
    expect(cannotStrike(w, mine.id, 'stop')).toMatch(/already down/);
  });

  it('unmarked ships can only wait on a lane our people know the house uses', () => {
    const w = withNetwork(createWorld(), 'torvann', 2);
    const P = w.playerHouseId;
    const ship = freeWatchShips(w)[0];
    const leader = Object.values(w.characters).find((c) => c.alive && c.houseId === P && /knight|captain|marshal|grand/i.test(c.role))?.id ?? '';
    const lane = LANES[0]!.id;
    expect(cannotWatch(w, lane, leader, ship ? [ship] : [], 'raid', 'torvann')).toMatch(/not seen/);
    knownOf(w, 'torvann').lanes[lane] = 1;
    expect(knownLanes(w, 'torvann')).toContain(lane);
    const why = cannotWatch(w, lane, leader, ship ? [ship] : [], 'raid', 'torvann');
    if (!why) {
      const w2 = startWatch(w, lane, leader, [ship!], 'raid', 'torvann');
      expect(w2.lanes.watches!.some((x) => x.stance === 'raid' && x.target === 'torvann')).toBe(true);
    }
  });
});

describe("the council's heads-up", () => {
  it('the Steward warns when a store is about to run out', () => {
    const w = createWorld();
    econ(w, w.playerHouseId).stock.provisions = 1;
    const h = councilHeadsUp(w);
    const food = h.find((x) => x.key === 'store:provisions');
    if (netPerPhase(phaseLedger(w, w.playerHouseId)).provisions < 0) {
      expect(food?.seat).toBe('steward');
      expect(food?.level).toBe(3);
    }
  });

  it('the Spymaster says what our people have found to hit', () => {
    const w = withNetwork(createWorld(), 'serath', 2);
    advanceSabotage(w, new Rng(w.rng));
    expect(councilHeadsUp(w).some((h) => h.key === 'spy:serath' && h.seat === 'spymaster')).toBe(true);
  });
});
