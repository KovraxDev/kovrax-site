// Build small tar archives in memory for tests (ustar headers, optional pax path and GNU long name records).
const enc = new TextEncoder();

function header(name: string, size: number, type: string, ustar = true): Uint8Array {
  const h = new Uint8Array(512);
  h.set(enc.encode(name.slice(0, 100)), 0);
  h.set(enc.encode('0000644\0'), 100);
  h.set(enc.encode(size.toString(8).padStart(11, '0') + '\0'), 124);
  h.set(enc.encode('        '), 148);
  h[156] = type.charCodeAt(0);
  if (ustar) h.set(enc.encode('ustar\x0000'), 257);
  let sum = 0;
  for (const b of h) sum += b;
  h.set(enc.encode(sum.toString(8).padStart(6, '0') + '\0 '), 148);
  return h;
}

const pad = (n: number) => new Uint8Array((512 - (n % 512)) % 512);

export interface TarFile {
  path: string;
  body: string | Uint8Array;
  /** how to carry a long path: in a pax 'x' record or a GNU 'L' record */
  long?: 'pax' | 'gnu';
}

export function makeTar(files: TarFile[], globalComment = 'abc123'): Uint8Array {
  const parts: Uint8Array[] = [];
  const push = (name: string, data: Uint8Array, type: string) => {
    parts.push(header(name, data.length, type), data, pad(data.length));
  };
  const rec = (k: string, v: string) => {
    const body = ` ${k}=${v}\n`;
    let len = body.length + 1;
    while (String(len).length + body.length !== len) len = String(len).length + body.length;
    return `${len}${body}`;
  };
  push('pax_global_header', enc.encode(rec('comment', globalComment)), 'g');
  for (const f of files) {
    const data = typeof f.body === 'string' ? enc.encode(f.body) : f.body;
    if (f.long === 'pax') push('PaxHeader', enc.encode(rec('path', f.path)), 'x');
    if (f.long === 'gnu') push('././@LongLink', enc.encode(f.path + '\0'), 'L');
    push(f.long ? 'truncated-name' : f.path, data, '0');
  }
  parts.push(new Uint8Array(1024));
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}
