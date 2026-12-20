// Every address of this app lives on the shared origin qaddodi.github.io, where localStorage is one box for every Pages repo and for /preview/ and the live site alike.
// So the prefix carries the page's own folder (none at the site root or in node, which keeps the plain 'pps3d.'), and the keys an earlier build wrote unscoped move in once.
export const scopeOf = (pathname: string | undefined): string => {
  const dir = (pathname ?? '/').replace(/[^/]*\.[a-z0-9]+$/i, '').replace(/^\/+|\/+$/g, '');
  return dir.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

const LEGACY = 'pps3d.';
export const prefixFor = (pathname: string | undefined): string => { const s = scopeOf(pathname); return s ? `pps3d@${s}.` : LEGACY; };

/** Everything this app stores on the device starts with this, so Reset everything can clear it and nothing else. */
export const STORAGE_PREFIX = prefixFor(globalThis.location?.pathname);

/** Moves the keys an unscoped build wrote (the plain pps3d. prefix) under this page's prefix, once (the first page to load takes them; the other starts fresh). Returns how many moved. */
export function adoptLegacyKeys(store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'> | null, prefix: string): number {
  if (!store || prefix === LEGACY) return 0;
  let moved = 0;
  try {
    const old: string[] = [];
    for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k?.startsWith(LEGACY)) old.push(k); }
    for (const k of old) {
      const to = prefix + k.slice(LEGACY.length);
      if (store.getItem(to) === null) { const v = store.getItem(k); if (v !== null) { store.setItem(to, v); moved++; } }
      store.removeItem(k);
    }
  } catch { /* storage unavailable: nothing to move */ }
  return moved;
}
try { adoptLegacyKeys(typeof localStorage === 'undefined' ? null : localStorage, STORAGE_PREFIX); } catch { /* blocked storage */ }
