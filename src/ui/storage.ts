// Browser storage can be missing or blocked (private windows, previews), so
// every access is guarded and the game works without it.
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

export const AUTOSAVE = 'stasia.autosave.v1';
export const SLOT = 'stasia.slot1.v1';

export const storage = {
  get(key: string): string | null {
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string): boolean {
    try { window.localStorage.setItem(key, value); return true; } catch { return false; }
  },
  /** A save, packed: the browser keeps about 5 MB, and a whole Archon is more than that as plain text. */
  setSave(key: string, text: string): boolean {
    return this.set(key, packSave(text));
  },
  /** A save as plain text, packed or not (older saves, and saves put there by hand, are plain). */
  getSave(key: string): string | null {
    const s = this.get(key);
    return s === null ? null : unpackSave(s);
  },
};

const PACKED = 'Z1:';

/** Deflate, then 15 bits to a character (from U+0020 up, clear of the surrogates), so it is a safe string. */
export function packSave(text: string): string {
  const bytes = deflateSync(strToU8(text), { level: 6 });
  let out = PACKED + String.fromCharCode(0x20 + (bytes.length % 2));
  let acc = 0, bits = 0;
  const chars: number[] = [];
  for (const b of bytes) {
    acc = (acc << 8) | b; bits += 8;
    while (bits >= 15) { bits -= 15; chars.push(0x20 + ((acc >> bits) & 0x7fff)); }
    acc &= (1 << bits) - 1;
  }
  if (bits > 0) chars.push(0x20 + ((acc << (15 - bits)) & 0x7fff));
  for (let i = 0; i < chars.length; i += 8192) out += String.fromCharCode(...chars.slice(i, i + 8192));
  return out + '|' + bytes.length;
}

export function unpackSave(s: string): string {
  if (!s.startsWith(PACKED)) return s;
  const bar = s.lastIndexOf('|');
  const n = Number(s.slice(bar + 1));
  const bytes = new Uint8Array(n);
  let acc = 0, bits = 0, k = 0;
  for (let i = PACKED.length + 1; i < bar && k < n; i++) {
    acc = (acc << 15) | (s.charCodeAt(i) - 0x20); bits += 15;
    while (bits >= 8 && k < n) { bits -= 8; bytes[k++] = (acc >> bits) & 0xff; }
    acc &= (1 << bits) - 1;
  }
  return strFromU8(inflateSync(bytes));
}
