// The study card as data (docs/approved/study-card.md): one paper, laid out at a width and a base type size. Pure: the same study, width and size always give the same drawing.
// It speaks the trial card's words (ui/charts/trial: the same looks and the same type table), so a paper beside a trial reads as one family; it draws no bars and no numbers of its own.
// The year stands large, the journal beside it, then one labelled line each for who, what was counted, what was found, the limit and where, as the trial card sets Patients, Treatment and Outcome.
import { STUDY_ROWS, type Study } from '../../../decks/study.ts';
import { TYPE, wrapWords, ALL_LINES, type TText } from '../trial/model.ts';
import type { Measure } from '../flows/layout.ts';

export interface StudyLayout { texts: TText[]; H: number }

/** The look each row's words wear: the finding is the card's result (a step heavier), the rest are the trial card's plain lines. */
export const ROW_LOOK: Record<(typeof STUDY_ROWS)[number][0], string> = { who: 'trial.v', counted: 'trial.v', found: 'trial.name', limit: 'trial.v', where: 'trial.v' };

/** The card's drawing for a paper at width W and base type size f. Every fact is always laid out (none is held back or left out), so the card has one height for one width. */
export function studyLayout(s: Study, W: number, f: number, meas: Measure): StudyLayout {
  const texts: TText[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (t: string, look: string) => meas(t, px(look), wt(look));
  const say = (x: number, y: number, t: string, look: string, anchor: TText['anchor'] = 'start') => texts.push({ x, y, t, look, anchor });
  let y = 0;
  // the year large, the journal beside it on the same baseline (under it when the two do not fit one line)
  const P = px('trial.pct'), base = P * 0.8, gap = f * 0.8, yearW = mt(String(s.year), 'trial.pct');
  say(0, y + base, String(s.year), 'trial.pct');
  if (yearW + gap + mt(s.journal, 'trial.src') <= W) { say(yearW + gap, y + base, s.journal, 'trial.src'); y += P * 1.05; }
  else { y += P * 1.05; say(0, y + px('trial.src'), s.journal, 'trial.src'); y += lh('trial.src'); }
  y += f * 0.7;
  const lw = Math.max(...STUDY_ROWS.map(([, name]) => mt(name, 'trial.src'))) + f * 0.9, beside = W - lw >= f * 12;
  for (const [k, name] of STUDY_ROWS) {
    const look = ROW_LOOK[k], top = y;
    const lines = (t: string, lk: string, x: number) => {
      const L = wrapWords(t, W - x, px(lk), wt(lk), meas, ALL_LINES);
      L.forEach((l, i) => say(x, y + px(lk) + i * lh(lk), l, lk));
      y += L.length * lh(lk);
    };
    if (beside) { lines(s[k], look, lw); say(0, top + px('trial.src'), name, 'trial.src'); }
    else { lines(name, 'trial.src', 0); lines(s[k], look, 0); }
    y += f * 0.3;
  }
  return { texts, H: Math.ceil(y + f * 0.35) };
}
