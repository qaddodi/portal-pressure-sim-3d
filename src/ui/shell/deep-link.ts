// Deep links, for a syllabus or a class page, (main.js openDeepLink):
//   ?script=<id> (&slide=<n>) (&slideId=<slide id>)   opens that talk at that slide (the first when absent); a slide id wins where the talk still has it, so a link made
//                               before the talk was edited opens the slide it named (4 Dec review E-13); the number is the fallback
//   ?preset=<id>                opens that patient in free play
//   ?home=explore|present       opens the menu, at Patients or at Present
//   #s=<code>                   the share link (shell/share.ts); from a talk its code also names the talk and slide (`talk`), read by `talkInHash`
// `script` wins over `preset`, which wins over `home`. A mistyped link never opens a different patient: it says so and opens Patients, searching for the link's first word.
import { parseShare } from '../deck/kit/share-link.js';
export interface DeepLink { script?: { id: string; slide: number; slideId?: string }; preset?: string; home?: 'present' | 'patients' }

export function parseDeepLink(search: string): DeepLink {
  const q = new URLSearchParams(search);
  const get = (k: string) => q.get(k) || null;
  const script = get('script');
  if (script) {
    const slide = Math.max(0, (parseInt(get('slide') ?? '', 10) || 1) - 1), slideId = get('slideId')?.slice(0, 120);
    return { script: slideId ? { id: script, slide, slideId } : { id: script, slide } };
  }
  const preset = get('preset');
  if (preset) return { preset };
  const home = get('home');
  if (home) return { home: home === 'present' ? 'present' : 'patients' };
  return {};
}

let landed = false;
/** The address has been read and applied (open-link.ts). Until then the screen does not speak for it. */
export const linkLanded = (): void => { landed = true; };
/** Whether the address still asks for something the screen does not show: nothing applied yet, or a talk still being read in. A reload then keeps the address as it is (review 24 Dec). */
export const linkWaiting = (search: string, hash: string, talk: boolean): boolean => !landed || (!talk && !!(parseDeepLink(search).script ?? talkInHash(hash)));

/** The first word of a mistyped id, the search the Patients list opens with (at most 40 characters). */
export const queryFromId = (id: string): string => id.split(/[-_\s]/).find(Boolean)?.slice(0, 40) || '';

/** The talk a share link's code names (`talk: { id, slide, slideId }`, slide counted from 1 as the address's `slide=` is), cleaned:
 *  a known kind of id, a whole slide number, a bounded slide id. Null when there is none. Returned as a deep link's `script` (slide from 0). */
export function cleanTalk(t: unknown): DeepLink['script'] | null {
  const o = t as { id?: unknown; slide?: unknown; slideId?: unknown } | null;
  if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !/^[\w-]{1,60}$/.test(o.id)) return null;
  const n = typeof o.slide === 'number' && Number.isFinite(o.slide) ? Math.min(9999, Math.max(1, Math.round(o.slide))) : 1;
  const slideId = typeof o.slideId === 'string' && o.slideId && o.slideId.length <= 120 ? o.slideId : undefined;
  return slideId ? { id: o.id, slide: n - 1, slideId } : { id: o.id, slide: n - 1 };
}

/** The talk the address's `#s=` code carries (the one link: patient, settings and, from a talk, its slide), or null. Light on purpose: the boot and the talk's history read it. */
export function talkInHash(hash: string): DeepLink['script'] | null {
  const m = String(hash || '').match(/#s=([\w-]+)/);
  return m ? talkOfCode(parseShare(m[1]!)) : null;
}

/** The talk in a decoded share code: the short link's `t` ([id, slide, slide id?], slide from 1) or the long link's `talk` object. */
export function talkOfCode(raw: unknown): DeepLink['script'] | null {
  const o = raw as { talk?: unknown; t?: unknown } | null;
  if (!o || typeof o !== 'object') return null;
  if (Array.isArray(o.t)) return cleanTalk({ id: o.t[0], slide: o.t[1], slideId: o.t[2] });
  return cleanTalk(o.talk);
}
