// The request in an address: `?stress&req=feature:junctions%2Blayout:iphone`, `?audit=frames&capture=1&req=random:10@4471`.
// One flag, `req`, holds the whole request line (grammar.ts), so the page, the capture frame inside it
// and the node runner all read the same text. The line is written percent-encoded (`+` is `%2B`, a space `%20`), and read tolerantly: a raw `+` in an address reads as a space
// (that is what a query string does), so words with no `=` are taken as parts and joined again with `+`. Pure.
import { flagValue } from '../flags.ts';
import { parseRequest, type Request } from './grammar.ts';
import { resolveRequest, type Scope, type World } from './resolve.ts';

/** `&pick=` as a request line: `random:25@1796237565` is itself one; a list of slides `hvpg:3,outflow:5` is `slide:hvpg:3+slide:outflow:5`. Anything else is no request (null). */
// (the slides that have failed a capture, kept as one named pick: `&pick=regression`. Numbers as the cards print them, one more than the key: HVPG 11, Ascites 5 and 7, TIPS candidacy 15)
export const REGRESSION_PICK = 'hvpg:10,ascites:4,ascites:6,tips-candidacy:14';

export function lineFromPick(pick: string | null): string | null {
  if (!pick) return null;
  const v = pick.trim() === 'regression' ? REGRESSION_PICK : pick.trim();
  if (/^random:\d+@\d+(\/deck)?$/.test(v)) return v;
  const keys = v.split(',').map((x) => x.trim()).filter((x) => /^[\w-]+:\d+$/.test(x));
  return keys.length ? keys.map((k) => `slide:${k}`).join('+') : null;
}

/** The request line an address carries, normalised, or null when it carries none. */
export function lineFromSearch(search: string): string | null {
  const v = flagValue('req', search) ?? lineFromPick(flagValue('pick', search));
  if (v === null) return null;
  const words = v.trim().split(/\s+/).filter(Boolean);
  const isOption = (w: string) => /^[a-z]+=/.test(w) && !w.slice(0, w.indexOf('=')).includes(':');
  return [words.filter((w) => !isOption(w)).join('+'), ...words.filter(isOption)].filter(Boolean).join(' ');
}

/** The address flag for a line: `req=feature%3Ajunctions%2Blayout%3Aiphone`. */
export const requestFlag = (line: string): string => `req=${encodeURIComponent(line).replace(/%3A/gi, ':').replace(/%40/g, '@').replace(/%2F/gi, '/').replace(/%3D/gi, '=').replace(/%2C/gi, ',')}`;

export type FromAddress = { ok: true; request: Request; line: string } | { ok: false; error: string };
/** The request an address carries (null: none), parsed. */
export function requestFromSearch(search: string): FromAddress | null {
  const line = lineFromSearch(search);
  if (line === null) return null;
  const p = parseRequest(line);
  return p.ok ? { ok: true, request: p.request, line } : { ok: false, error: p.error };
}

/** The scope an address's request names, against what exists: null when the address has no request, an error that says what is wrong when it cannot be read. */
export function scopeFromSearch(search: string, world: World): { ok: true; scope: Scope } | { ok: false; error: string } | null {
  const r = requestFromSearch(search);
  if (!r) return null;
  if (!r.ok) return r;
  return resolveRequest(r.request, world);
}
