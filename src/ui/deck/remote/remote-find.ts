// What a phone finds for a question from the room (docs/approved/lecture-remote.md): the computer's own Search, with only the rows that answer on the figure.
// Its own chunk, read once a phone is in.
import { UI } from '../../strings.generated.ts';
import { useUi } from '../../ui-store.ts';
import { startTalk } from '../../shell/talk.ts';
import { buildCommands, SAME, type Extra } from '../../search/commands.ts';
import { find } from '../../search/match.ts';
import { said } from '../../search/say.ts';
import { indexNow, loadIndex, loadSlides, slidesNow } from '../../search/chunks.ts';
import { askedParams } from '../aside.ts';
import { stopOfSlide } from '../slide-at.ts';
import type { FoundRow } from './remote-wire.ts';

export { SAME };
void loadSlides().catch(() => undefined);
void loadIndex().catch(() => undefined);

const HEADS = { here: 'Try it on this patient', talk: 'In this talk', other: 'Other talks', patient: 'Patients' } as const;
const MOST = 4;
const UNOPENED = 'That could not be opened.';

let commands: { key: unknown; slides: unknown; list: Extra[] } | null = null;
/** The rows for the slide on show now (an order reads this patient: a drug already given is stopped). */
function commandsNow(): Extra[] {
  const key = useUi.getState().pos, slides = slidesNow();
  if (commands?.key !== key || commands.slides !== slides) commands = { key, slides, list: buildCommands(startTalk, slides ?? []).filter((c) => c.ask) };
  return commands.list;
}

type Pick = () => Promise<string | null>;
/** The rows for a query, best first in each kind, and what each does (null: it opened; words: why it did not). */
export function finds(q: string): { rows: FoundRow[]; picks: Pick[] } {
  const ui = useUi.getState(), home = ui.aside?.from ?? ui, params = askedParams();
  const groups = new Map<string, FoundRow[]>(), picks: Pick[] = [];
  for (const { c, num } of find(commandsNow(), q, indexNow()).hits) {
    const x = c as Extra, mine = c.slide?.deck === home.deck?.id, head = c.slide ? (mine ? HEADS.talk : HEADS.other) : c.group === 'Patient' ? HEADS.patient : HEADS.here;
    const rows = groups.get(head) ?? groups.set(head, []).get(head)!;
    if (rows.length >= MOST) continue;
    const words = said(c, num, params, undefined, true);
    const at = c.slide && mine ? stopOfSlide(home.stops, c.slide.id) : null;
    const talk = c.slide && !mine ? UI.decks.find((d) => d.id === c.slide!.deck)?.short ?? '' : '';
    rows.push({ id: picks.length, head, title: c.slide || c.group === 'Patient' ? c.title : words.say, sub: at != null ? `Slide ${at + 1}` : talk || (c.group === 'Patient' ? '' : words.sub) });
    picks.push(async () => { const a = await x.ask!(num); return a === 'open' ? null : a === 'same' ? SAME : UNOPENED; });
  }
  return { rows: [...groups.values()].flat(), picks };
}
