// The state each compare button of a deck gives (src/ui/debug/export/lecture.ts buttonStates): an engine run for every button of every slide, the same for every test that asks about the deck, so it is made once for the same engine, code and words
// (disk-memo.ts). `want` filters as buttonStates does: a button it leaves out has no state.
import { createHash } from 'node:crypto';
import { buttonStates, type ButtonState } from '../src/ui/debug/export/lecture.ts';
import { memoAsync } from './disk-memo.ts';

type Args = Parameters<typeof buttonStates>;
export async function pressedStates(deck: Args[0], copied: Args[1], results: Args[2], seq: Args[3], want?: Args[4]): Promise<Record<string, ButtonState[]>> {
  const salt = createHash('sha256').update(JSON.stringify([copied.id, copied.slides])).digest('hex');
  const all = await memoAsync(`buttons-${copied.id}`, ['src/ui/debug/export/lecture.ts', 'src/decks/hp/deck.ts'], () => buttonStates(deck, copied, results, seq), salt);
  if (!want) return all;
  const out: Record<string, ButtonState[]> = {};
  for (const [id, rows] of Object.entries(all)) out[id] = rows.map((r) => (want(r.line) ? r : { ...r, fp: null }));
  return out;
}
