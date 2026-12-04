// A slide named by id, not by number: a link and a restored session carry the id, so a talk edited since (a slide cut in two, one added or dropped) still opens the slide they named.
// Small on purpose (types only): the share link and the session keep read it in free play, before any talk code is loaded.
import type { Stop } from './presenter-machine.ts';

/** The id of the slide at a stop, or null on the title and the check (a link and a restored session name the slide by it: 4 Dec review E-13). */
export const slideIdAt = (stops: readonly Stop[], at: number): string | null => { const s = stops[at]; return s?.kind === 'slide' ? s.slide.id : null; };
/** The stop of a slide named by id, so a link or a session made before the talk was edited (a slide cut in two, one added or dropped before it) opens the slide it named.
 *  A split part that is gone (`<id>-2` after the slide was joined again) opens its slide (`<id>`); an id that is gone altogether is null, and the number decides. */
export function stopOfSlide(stops: readonly Stop[], id: string | null | undefined): number | null {
  if (!id) return null;
  const find = (k: string) => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === k);
  let at = find(id);
  if (at < 0 && /-\d+$/.test(id)) at = find(id.replace(/-\d+$/, ''));
  return at < 0 ? null : at;
}
