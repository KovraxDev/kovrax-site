// A small in-memory tar reader (ustar + pax + GNU long names): enough for GitHub tarballs and `git archive`.
// Yields regular files only. Gunzip first with zlib if needed.

export interface TarEntry {
  path: string;
  data: Uint8Array;
}

const dec = new TextDecoder();

function field(h: Uint8Array, start: number, end: number): string {
  const b = h.subarray(start, end);
  const z = b.indexOf(0);
  return dec.decode(z < 0 ? b : b.subarray(0, z));
}

/** pax records: "<len> <key>=<value>\n" */
export function parsePax(data: Uint8Array): Record<string, string> {
  const out: Record<string, string> = {};
  const text = dec.decode(data);
  let i = 0;
  while (i < text.length) {
    const sp = text.indexOf(' ', i);
    if (sp < 0) break;
    const len = Number(text.slice(i, sp));
    if (!len) break;
    const rec = text.slice(sp + 1, i + len - 1);
    const eq = rec.indexOf('=');
    if (eq > 0) out[rec.slice(0, eq)] = rec.slice(eq + 1);
    i += len;
  }
  return out;
}

export function* readTar(buf: Uint8Array): Generator<TarEntry> {
  let off = 0;
  let nextPath: string | null = null;
  while (off + 512 <= buf.length) {
    const h = buf.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    let name = field(h, 0, 100);
    const size = parseInt(field(h, 124, 136).trim() || '0', 8);
    const type = h[156] === 0 ? '0' : String.fromCharCode(h[156]!);
    if (field(h, 257, 262) === 'ustar') {
      const prefix = field(h, 345, 500);
      if (prefix) name = `${prefix}/${name}`;
    }
    const start = off + 512;
    const data = buf.subarray(start, start + size);
    off = start + Math.ceil(size / 512) * 512;
    if (type === 'x') {
      nextPath = parsePax(data).path ?? nextPath;
      continue;
    }
    if (type === 'L') {
      nextPath = dec.decode(data).replace(/\0+$/, '');
      continue;
    }
    if (type === 'g') continue;
    const path = nextPath ?? name;
    nextPath = null;
    if (type === '0' || type === '7') yield { path, data };
  }
}

/** GitHub tarballs (and `git archive --prefix=root/`) put everything under one top folder: drop it. */
export function stripRoot(path: string): string {
  const i = path.indexOf('/');
  return i < 0 ? path : path.slice(i + 1);
}
