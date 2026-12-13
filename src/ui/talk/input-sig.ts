// A signature of what a worked-out patient was made FROM (the engine 'sequence's steps and the base state it starts from), so a kept answer is reused only when its inputs are the same
// ones (variant-state.ts). Pure and quick: numbers are read by their bits, typed arrays by element, keys in sorted order, so two states with the same content give the same signature
// whichever object holds them. A base is memoised by identity (it is read once per press, and a snapshot can be large).

const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);

/** Two FNV-1a runs with their own seeds (64 bits in all, as 16 hex digits). */
class Hash {
  a = 0x811c9dc5; b = 0x9747b28c;
  word(w: number): void { this.a = Math.imul(this.a ^ w, 0x01000193) >>> 0; this.b = Math.imul(this.b ^ (w + 0x9e3779b9), 0x85ebca6b) >>> 0; }
  num(n: number): void { f64[0] = n; this.word(u32[0]!); this.word(u32[1]!); }
  str(s: string): void { this.word(s.length); for (let i = 0; i < s.length; i++) this.word(s.charCodeAt(i)); }
  hex(): string { return this.a.toString(16).padStart(8, '0') + this.b.toString(16).padStart(8, '0'); }
}

function feed(h: Hash, v: unknown, seen: Set<object>): void {
  if (v === null) { h.word(1); return; }
  switch (typeof v) {
    case 'undefined': h.word(2); return;
    case 'boolean': h.word(v ? 3 : 4); return;
    case 'number': h.word(5); h.num(v); return;
    case 'string': h.word(6); h.str(v); return;
    case 'bigint': h.word(7); h.str(v.toString()); return;
    case 'object': break;
    default: h.word(8); return;   // (a function or symbol is no state)
  }
  const o = v as object;
  if (seen.has(o)) { h.word(9); return; }   // (a cycle: marked, never followed)
  seen.add(o);
  if (ArrayBuffer.isView(o)) {
    const t = o as ArrayBufferView & ArrayLike<number>;
    h.word(10); h.word(t.length);
    for (let i = 0; i < t.length; i++) h.num(Number(t[i]));
  } else if (Array.isArray(o)) {
    h.word(11); h.word(o.length);
    for (const x of o) feed(h, x, seen);
  } else {
    const keys = Object.keys(o).sort();
    h.word(12); h.word(keys.length);
    for (const k of keys) { h.str(k); feed(h, (o as Record<string, unknown>)[k], seen); }
  }
  seen.delete(o);
}

const memo = new WeakMap<object, string>();
/** The signature of a value (16 hex digits). An object is memoised: do not change it after asking (a patient's snapshot and a step list are never edited in place). */
export function inputSig(v: unknown): string {
  if (v && typeof v === 'object') { const m = memo.get(v); if (m) return m; }
  const h = new Hash();
  feed(h, v, new Set());
  const s = h.hex();
  if (v && typeof v === 'object') memo.set(v, s);
  return s;
}
