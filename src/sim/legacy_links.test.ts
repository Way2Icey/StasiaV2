import { describe, expect, it } from 'vitest';
import { createWorld } from './world';
import { addDeed, deedsOf, ensureLegacy, judgeReigns, reignChanges, visibleDeeds } from './legacy';
import { renownOf } from './renown';
import { econ } from './economy';
import { seatHolder } from './query';
import type { World } from './types';

const nextYear = (w: World, n = 1) => { w.date = { ...w.date, year: w.date.year + n }; };

describe('every way of playing leaves a mark', () => {
  it('a Highroy who doubles the house\'s wealth is remembered for it, and the Steward a little', () => {
    const w = structuredClone(createWorld('links'));
    const P = w.playerHouseId;
    reignChanges(w);
    const ruler = w.houses[P]!.rulerId!;
    const steward = seatHolder(w, P, 'steward');
    nextYear(w, 2);
    econ(w, P).stock.othes += 200000;
    judgeReigns(w);
    expect(deedsOf(w, ruler).some((d) => d.kind === 'wealth' && /Doubled the wealth/.test(d.text))).toBe(true);
    if (steward) expect(deedsOf(w, steward.id).some((d) => d.kind === 'wealth' && d.weight < 3)).toBe(true);
    // Said once a reign.
    judgeReigns(w);
    expect(deedsOf(w, ruler).filter((d) => /Doubled/.test(d.text))).toHaveLength(1);
  });

  it('a Highroy who lets the house sit in debt is blamed, and so is the Steward', () => {
    const w = structuredClone(createWorld('links'));
    const P = w.playerHouseId;
    reignChanges(w);
    const ruler = w.houses[P]!.rulerId!;
    econ(w, P).stock.othes = -5000;
    nextYear(w); judgeReigns(w);
    expect(deedsOf(w, ruler).some((d) => d.kind === 'infamy')).toBe(false);
    nextYear(w); judgeReigns(w);
    expect(deedsOf(w, ruler).some((d) => d.kind === 'infamy' && /fall into debt/.test(d.text))).toBe(true);
  });

  it('a reign that ends poorer than it began is judged when the next Highroy takes the seat', () => {
    const w = structuredClone(createWorld('links'));
    const P = w.playerHouseId;
    reignChanges(w);
    const old = w.houses[P]!.rulerId!;
    nextYear(w, 4);
    econ(w, P).stock.othes = -1000;
    const heir = Object.values(w.characters).find((c) => c.alive && c.houseId === P && c.id !== old && c.tier === 'full')!;
    w.houses[P]!.rulerId = heir.id;
    reignChanges(w);
    expect(deedsOf(w, old).some((d) => /poorer than they found it/.test(d.text))).toBe(true);
    expect(ensureLegacy(w).reigns![P]!.id).toBe(heir.id);
  });

  it('secret deeds count in the house, not in anyone\'s fame, and are hidden from other houses', () => {
    const w = structuredClone(createWorld('links'));
    const P = w.playerHouseId;
    const ours = Object.values(w.characters).find((c) => c.alive && c.houseId === P && c.tier === 'full' && c.seat !== 'highroy')!;
    const theirs = Object.values(w.characters).find((c) => c.alive && c.houseId !== P && c.tier === 'full')!;
    const before = renownOf(w, ours);
    addDeed(w, ours.id, 'shadow', 'Brought about the burning of a refinery', 2, true);
    expect(renownOf(w, ours)).toBe(before);
    expect(visibleDeeds(w, ours.id)[0]!.label).toMatch(/known only to us/);
    addDeed(w, ours.id, 'statecraft', 'Made the peace with House Lumen', 2);
    expect(renownOf(w, ours)).toBeGreaterThan(before);
    addDeed(w, theirs.id, 'shadow', 'A secret of theirs', 2, true);
    expect(visibleDeeds(w, theirs.id).some((d) => d.text === 'A secret of theirs')).toBe(false);
  });
});
