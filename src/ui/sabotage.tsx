// What our people inside other houses have found, and what we can do with it: strike a site where they make
// their living, or send unmarked ships after their convoys. And the council's heads-up for the Hall.
import { useState } from 'react';
import { useGame, useWorld } from './context';
import { Go, Panel } from './links';
import { networksOf } from '../sim/networks';
import { cannotStrike, knownLanes, sitesOf, STRIKE, strikeSite, strikeTerms, struck, type StrikeKind } from '../sim/sabotage';
import { councilHeadsUp } from '../sim/heads';
import { seatHolder } from '../sim/query';
import { houseName } from '../sim/archon';
import { absoluteCycle, CYCLES_PER_PHASE } from '../sim/time';
import { LANE_BY_ID, laneName } from '../sim/lanes';
import { SITE_KIND_LABEL } from '../data/sites';
import { RESOURCE_LABEL, type Resource } from '../data/economy';
import { shortName } from '../sim/names';
import type { World } from '../sim/types';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const pct = (p: number) => `${Math.round(p * 100)}%`;
const SEAT: Record<string, string> = { steward: 'The Steward', grandMaster: 'The Grand Master', spymaster: 'The Spymaster' };

function usePlay() {
  const game = useGame();
  const [err, setErr] = useState<string | null>(null);
  return { err, run: (fn: (w: World) => World) => game.update((w) => { try { setErr(null); return fn(w); } catch (e) { setErr((e as Error).message); return w; } }) };
}

/** On the Intel page: each house we have people inside, what they have found, and the strikes we could make. */
export function SabotagePanel({ className }: { className?: string }) {
  const world = useWorld();
  const { run, err } = usePlay();
  const nets = networksOf(world);
  const now = absoluteCycle(world.date);
  return (
    <Panel title="Where they make their living" aside="from our people inside" className={className}>
      <p className="body muted" style={{ margin: 0, fontSize: 12 }}>A network inside a house finds its sites (one or two a Phase, all of them once it runs deep) and the lanes its convoys run. With that we can stop a site for a while, or blow it up for longer, and the house loses what the site makes; or send unmarked ships after its convoys from the <Go to={{ kind: 'lanes', view: 'lanes' }}>lane watches ›</Go>. A strike that is traced to us costs regard, may cost the network, and is not forgotten.</p>
      {err ? <p className="body error">{err}</p> : null}
      {!nets.length ? <p className="body muted">We have no people inside any house. Plant a network first.</p> : null}
      {nets.map((n) => {
        const all = sitesOf(world, n.house);
        const known = all.filter((s) => world.intel?.known?.[n.house]?.sites.includes(s.id));
        const lanes = knownLanes(world, n.house);
        return (
          <div key={n.house} className="sab-house">
            <div className="row" style={{ alignItems: 'baseline' }}>
              <b style={{ flex: 1 }}>House {houseName(world, n.house)}</b>
              <span className="muted" style={{ fontSize: 12 }}>{n.ready > now ? 'our people take root: they report from next Phase' : `${known.length} of ${all.length} sites found · ${lanes.length} convoy lane${lanes.length === 1 ? '' : 's'}`}</span>
            </div>
            {known.map((s) => {
              const down = struck(world, s.id);
              return (
                <div key={s.id} className="sab-site">
                  <span className="sab-name"><b>{s.name}</b> <span className="muted">· {SITE_KIND_LABEL[s.kind]} · {Object.entries(s.flow).map(([r, v]) => `${fmt(v as number)} ${RESOURCE_LABEL[r as Resource].toLowerCase()}`).join(', ')} a Phase</span></span>
                  {down ? <span className="down" style={{ fontSize: 12 }}>down for {Math.ceil((down.until - now) / CYCLES_PER_PHASE)} more Phase{Math.ceil((down.until - now) / CYCLES_PER_PHASE) === 1 ? '' : 's'}</span> : (
                    <span className="sab-acts">
                      {(['stop', 'blast'] as StrikeKind[]).map((k) => {
                        const why = cannotStrike(world, s.id, k);
                        const t = strikeTerms(world, s.id, k);
                        return (
                          <button key={k} type="button" className={`btn small${k === 'blast' ? ' danger' : ''}`} disabled={!!why} title={why ?? `${STRIKE[k].label}: ${pct(t.odds)} it comes off, ${pct(t.traced)} it is traced to us. Down ${STRIKE[k].phases} Phases.`} onClick={() => run((w) => strikeSite(w, s.id, k))}>
                            {STRIKE[k].label} <span className="muted">{pct(t.odds)} · traced {pct(t.traced)} · {fmt(t.cost)}{t.components ? ` + ${t.components} comp.` : ''}</span>
                          </button>
                        );
                      })}
                    </span>
                  )}
                </div>
              );
            })}
            {lanes.length ? <div className="muted" style={{ fontSize: 12 }}>Their convoys run: {lanes.map((l) => (LANE_BY_ID[l] ? laneName(world, LANE_BY_ID[l]!) : l)).join(', ')}. <Go to={{ kind: 'lanes', view: 'lanes' }}>Send unmarked ships ›</Go></div> : null}
          </div>
        );
      })}
    </Panel>
  );
}

/** In the Hall: what the council would tell us now. */
export function HeadsUpPanel({ className }: { className?: string }) {
  const world = useWorld();
  const items = councilHeadsUp(world);
  if (!items.length) return null;
  const P = world.playerHouseId;
  return (
    <Panel title="The council's heads-up" aside={`${items.length} thing${items.length === 1 ? '' : 's'} to know`} className={className}>
      <div className="heads">
        {items.slice(0, 8).map((h) => {
          const who = seatHolder(world, P, h.seat);
          return (
            <div key={h.key} className={`head lv${h.level}`}>
              <span className="eyebrow">{who ? `${shortName(who.name)} · ${SEAT[h.seat]!.replace(/^The /, '')}` : `${SEAT[h.seat]}'s office (the seat is empty)`}</span>
              <b>{h.title}</b>
              <span className="muted">{h.text}</span>
              {h.go ? <Go to={h.go}>Deal with it ›</Go> : null}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
