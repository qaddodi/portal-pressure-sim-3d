// The state each compare button of a deck gives (lecture.ts buttonStates) runs the engine once per button; the runs are kept (seq-memo.ts) so every test that presses them reads them back. `want` filters as buttonStates does.
// The words and the pressing logic run live every time.
import { buttonStates, type ButtonState } from '../src/ui/debug/export/lecture.ts';
import { memoSeq } from './seq-memo.ts';

type Args = Parameters<typeof buttonStates>;
export const pressedStates = (deck: Args[0], copied: Args[1], results: Args[2], seq: Args[3], want?: Args[4]): Promise<Record<string, ButtonState[]>> => buttonStates(deck, copied, results, memoSeq(seq), want);
