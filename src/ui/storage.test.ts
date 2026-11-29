import { describe, expect, it } from 'vitest';
import { packSave, unpackSave } from './storage';
import { createWorld } from '../sim/world';
import { serialize } from '../sim/save';

describe('packed saves', () => {
  it('a world packs small and unpacks to the same text', () => {
    const text = serialize(createWorld());
    const packed = packSave(text);
    expect(packed.length).toBeLessThan(text.length / 4);
    expect(unpackSave(packed)).toBe(text);
  });
  it('a plain save still loads', () => {
    expect(unpackSave('{"a":1}')).toBe('{"a":1}');
  });
  it('odd lengths and every byte survive', () => {
    for (const s of ['', 'x', 'ab', 'héllo ✦ wörld', 'q'.repeat(1001)]) expect(unpackSave(packSave(s))).toBe(s);
  });
});
