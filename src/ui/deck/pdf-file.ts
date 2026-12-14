// The container of a PDF file, written by hand (Print notes' PDF, notes-pdf.ts): numbered objects, streams, the cross-reference table and the trailer. Pure and sync but for `deflate`,
// so node's tests read what it writes the way a PDF reader does (tests/notes-pdf.test.ts), with no browser. Nothing here knows what a page, a font or a sheet is.

const latin = (s: string): Uint8Array => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff; return b; };
const hex16 = (n: number): string => n.toString(16).padStart(4, '0').toUpperCase();

/** A PDF text string: UTF-16 with a byte-order mark, in hex, so any title is safe to write. Pure. */
export function pdfText(s: string): string {
  let h = 'FEFF';
  for (const ch of s) { const c = ch.codePointAt(0)!; if (c > 0xffff) { const v = c - 0x10000; h += hex16(0xd800 + (v >> 10)) + hex16(0xdc00 + (v & 0x3ff)); } else h += hex16(c); }
  return `<${h}>`;
}
/** A number as a PDF writes it: at most 3 decimals, never an exponent. */
export const n3 = (n: number): string => { const r = Math.round(n * 1000) / 1000; return Object.is(r, -0) || r === 0 ? '0' : String(r); };

/** Bytes in zlib's deflate format, which a PDF reads as /FlateDecode; the bytes as they are where the browser has no CompressionStream (the caller leaves the filter off, `packed` says which). */
export async function deflate(bytes: Uint8Array): Promise<{ data: Uint8Array; packed: boolean }> {
  if (typeof CompressionStream === 'undefined') return { data: bytes, packed: false };
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return { data: new Uint8Array(await new Response(out).arrayBuffer()), packed: true };
}

/** A PDF being written: objects are reserved (a number), then written once, in any order. */
export class PdfFile {
  private chunks: Uint8Array[] = [];
  private at: number[] = [];
  private len = 0;
  private count = 0;
  constructor() { this.put('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n'); }
  private put(b: Uint8Array | string): void { const u = typeof b === 'string' ? latin(b) : b; this.chunks.push(u); this.len += u.length; }
  /** The number the next object will have, taken now so earlier objects can name it. */
  reserve(): number { return ++this.count; }
  /** Writes object `id`: its dictionary text (or any other object's text), and a stream when it has one (its /Length is added). */
  write(id: number, body: string, stream?: Uint8Array): void {
    this.at[id] = this.len;
    if (!stream) { this.put(`${id} 0 obj\n${body}\nendobj\n`); return; }
    this.put(`${id} 0 obj\n<< ${body} /Length ${stream.length} >>\nstream\n`);
    this.put(stream); this.put('\nendstream\nendobj\n');
  }
  add(body: string, stream?: Uint8Array): number { const id = this.reserve(); this.write(id, body, stream); return id; }
  /** A stream made smaller when the browser can: `dict` is its extra dictionary entries. */
  async addPacked(dict: string, data: Uint8Array): Promise<number> {
    const z = await deflate(data);
    return this.add(`${dict}${z.packed ? ' /Filter /FlateDecode' : ''}`, z.data);
  }
  /** The file, with the cross-reference table and the trailer. Throws when an object was reserved and never written. */
  finish(root: number, info: number): Uint8Array {
    for (let n = 1; n <= this.count; n++) if (this.at[n] == null) throw new Error(`object ${n} was reserved and never written`);
    const xref = this.len;
    this.put(`xref\n0 ${this.count + 1}\n0000000000 65535 f \n`);
    for (let n = 1; n <= this.count; n++) this.put(`${String(this.at[n]).padStart(10, '0')} 00000 n \n`);
    this.put(`trailer\n<< /Size ${this.count + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(this.len);
    let p = 0;
    for (const c of this.chunks) { out.set(c, p); p += c.length; }
    return out;
  }
}
