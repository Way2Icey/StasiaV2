import { createWorld } from './world';
import { advanceTurn } from './tick';
import { deserialize, serialize } from './save';
import { championScore, currentRound, eligible, enterCrucible, knightScore, marshalScore, menFor, setStance } from './crucible';
import { diamondRead, diamondsOf, diamondText, seasonLine, tally } from './careers';
import { isAway } from './court';
import type { World } from './types';

const step = (w: World) => { const x = advanceTurn(w); x.events.pending = []; x.ambitions.audiences = []; return x; };

describe('careers', () => {
  it('counts deeds by season and reads potential as diamonds', () => {
    const w = structuredClone(createWorld());
    const c = Object.values(w.characters).find((x) => x.alive && x.houseId === w.playerHouseId && x.tier === 'full')!;
    tally(w, c.id, 'bouts', 3); tally(w, c.id, 'boutsWon', 2);
    expect(seasonLine(w.careers.of[c.id]![w.date.year]!)).toMatch(/2–1 in the pits/);
    expect([1, 2, 3]).toContain(diamondsOf(c));
    const r = diamondRead(w, c);
    expect(diamondText(r)).toHaveLength(3);
  });
});

describe('the Crucible', () => {
  it('draws houses, runs four Orbits of battles over sites, crowns a winner; our people are away meanwhile', () => {
    let w = createWorld();
    const P = w.playerHouseId;
    let sent: string[] = [];
    let wasAway = false;
    let sentAt = -1;
    for (let i = 0; i < 1300 && !(sent.length && w.crucible.history.length > sentAt); i++) {
      w = step(w);
      if (w.crucible.stage === 'drawn' && w.crucible.entrants.includes(P) && !w.crucible.contingents[P]) {
        w.economy.houses[P]!.stock.provisions += 500; w.economy.houses[P]!.stock.fuel += 500; w.economy.houses[P]!.stock.othes += 5000;
        const pool = eligible(w, P);
        const m = [...pool].sort((a, b) => marshalScore(b) - marshalScore(a))[0]!;
        const ch = pool.filter((c) => c !== m).sort((a, b) => championScore(b) - championScore(a))[0]!;
        const kn = pool.filter((c) => c !== m && c !== ch).sort((a, b) => knightScore(b) - knightScore(a)).slice(0, 4);
        w = enterCrucible(w, { houseId: P, marshalId: m.id, championId: ch.id, knights: kn.map((c) => c.id), men: menFor(4), menLost: 0 });
        expect(w.crucible.contingents[P]!.men).toBe(300);
        sent = [m.id, ch.id];
        sentAt = w.crucible.history.length;
        if (sent.every((id) => isAway(w, id))) wasAway = true;
      }
      if (w.crucible.stage === 'campaign' && sent.some((id) => w.characters[id]?.alive && isAway(w, id))) wasAway = true;
      const r = currentRound(w);
      if (r && w.crucible.contingents[P] && !r.stance[P]) w = setStance(w, 'cunning');
    }
    expect(sent.length).toBe(2);
    expect(wasAway).toBe(true);
    const last = w.crucible.history[w.crucible.history.length - 1]!;
    expect(last.drawn.length).toBeGreaterThanOrEqual(5);
    expect(sent.every((id) => !w.characters[id]?.flags.some((f) => f.id === 'crucible'))).toBe(true);
    expect(deserialize(serialize(w)).crucible).toEqual(w.crucible);
  });
});

describe('preparing for the Crucible', () => {
  it('reports grow with what we know; agents and a plan can be bought and set before sailing', async () => {
    const { intelOn, reportOn, sendAgents, setPlan, cannotSendAgents, AGENTS_COST } = await import('./crucible');
    let w = structuredClone(createWorld());
    const P = w.playerHouseId;
    for (let i = 0; i < 1300 && !(w.crucible.stage === 'drawn' && w.crucible.entrants.includes(P)); i++) w = step(w);
    expect(w.crucible.stage).toBe('drawn');
    const foe = w.crucible.entrants.find((h) => h !== P)!;
    const before = intelOn(w, foe);
    const rep = reportOn(w, foe);
    expect(rep.level).toBe(before);
    if (before >= 1) expect(rep.doctrine).toBeDefined(); else expect(rep.doctrine).toBeUndefined();
    w.economy.houses[P]!.stock.othes += 5000;
    if (before < 3) {
      const o = w.economy.houses[P]!.stock.othes;
      w = sendAgents(w, foe);
      expect(intelOn(w, foe)).toBe(before + 1);
      expect(w.economy.houses[P]!.stock.othes).toBe(o - AGENTS_COST);
      expect(cannotSendAgents(w, foe)).toBeTruthy();
    }
    w = setPlan(w, { aim: 'bleed', counter: foe });
    expect(w.crucible.plan).toEqual({ aim: 'bleed', counter: foe });
  });

  it('houses keep their champions from year to year', () => {
    // Every canon house is simulated now, so its champion is one of its own people; guests (houses on the
    // register only) keep a named roster instead. Either way, mostly the same faces come back.
    let w = structuredClone(createWorld());
    const seen: Record<string, Set<string>> = {};
    const years = new Set<number>();
    for (let i = 0; i < 1600 && w.crucible.history.length < 3; i++) {
      w = step(w);
      for (const [h, c] of Object.entries(w.crucible.contingents ?? {})) {
        if (h === w.playerHouseId) continue;
        const who = c.championId ? w.characters[c.championId] : undefined;
        if (who) expect(who.houseId).toBe(h);
        const name = who?.id ?? c.names?.champion;
        if (name) { (seen[h] ??= new Set()).add(name); years.add(w.crucible.year); }
      }
      for (const [g, r] of Object.entries(w.crucible.rosters ?? {})) (seen[g] ??= new Set()).add(r.champion.name);
    }
    expect(w.crucible.history.length).toBe(3);
    expect(Object.keys(seen).length).toBeGreaterThan(0);
    // Mostly the same faces: far fewer champions than years × houses.
    const total = Object.values(seen).reduce((n, s) => n + s.size, 0);
    expect(total).toBeLessThan(Object.keys(seen).length * 3);
  });

});
