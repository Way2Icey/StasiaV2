import { describe, expect, it } from 'vitest';
import { ESTATES } from './economy';
import { ESTATE_SITES } from './sites';
import { SLICE_HOUSES } from './houses';

describe('holdings beyond the capital', () => {
  it('every house has sites, and they make exactly what its holdings make', () => {
    for (const h of SLICE_HOUSES) {
      const sites = ESTATE_SITES[h.id] ?? [];
      expect(sites.length, h.id).toBeGreaterThan(0);
      for (const [r, v] of Object.entries(ESTATES[h.id] ?? {})) {
        if ((v as number) <= 0) continue;
        expect(sites.reduce((n, s) => n + ((s.flow as Record<string, number>)[r] ?? 0), 0), `${h.id} ${r}`).toBe(v);
      }
    }
  });
});
