// The study card as data (docs/approved/study-card.md): one paper, laid out at a width and a base type size. Pure: the same study, width and size always give the same drawing.
// It speaks the trial card's words (ui/charts/trial: the same looks and the same type table), so a paper beside a trial reads as one family.
// 11 Dec, Mohammad's pick A ("the numbers lead"): the paper's name, journal and year are ONE quiet line on top (the year is never said twice); a paper that gives its finding as numbers
// shows them large, side by side, the first one in the accent; who and the limit come under them, each with its small label above. A paper with no numbers shows its finding in words,
// large, in the same place. "Where" is drawn only when the paper says. Nothing is held back or cut: every fact is always laid out, so the card has one height for one width.
import { placeStated, type Study } from '../../../decks/study.ts';
import { TYPE, wrapWords, ALL_LINES, type TText, type TRect } from '../trial/model.ts';
import { MIN_WORD } from '../looks.ts';
import type { Measure } from '../flows/layout.ts';

export interface StudyLayout { texts: TText[]; rects: TRect[]; H: number }

/** The card's drawing for a paper at width W and base type size f. */
export function studyLayout(s: Study, W: number, f: number, meas: Measure): StudyLayout {
  const texts: TText[] = [], rects: TRect[] = [];
  // (a word is never drawn under 12 px, so the small capitals are measured at the size they are drawn at)
  const px = (look: string) => Math.max(MIN_WORD, TYPE[look]![1] * f), wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (t: string, look: string) => meas(t, px(look), wt(look));
  // (the small capitals are tracked out a tenth of their size a letter: measured so, or a long journal runs past the edge)
  const TRACK = 0.06, tracked = (look: string): Measure => (t, size, weight) => meas(t, size, weight) + (look.startsWith('study.top') || look.startsWith('study.lab') ? TRACK * size * t.length : 0);
  const say = (x: number, y: number, t: string, look: string, anchor: TText['anchor'] = 'start') => texts.push({ x, y, t, look, anchor });
  let y = 0;
  /** Words wrapped to `w` from (x, y), each line at the look's line height; y moves below them. Returns the lines' count. */
  const para = (t: string, look: string, x: number, w: number): number => {
    const L = wrapWords(t, w, px(look), wt(look), tracked(look), ALL_LINES);
    L.forEach((l, i) => say(x, y + px(look) + i * lh(look), l, look));
    y += L.length * lh(look);
    return L.length;
  };
  // the one top line: who wrote it, where it was printed, and when
  para(`${s.authors} · ${s.journal} · ${s.year}`.toUpperCase(), 'study.top', 0, W);
  y += f * 0.55;
  const rule = () => { y += f * 0.5; rects.push({ x: 0, y, w: W, h: 1, r: 0, look: 'trial.track' }); y += f * 0.9; };
  const labelled = (label: string, t: string, look = 'trial.lab') => {
    say(0, y + px('study.lab'), label.toUpperCase(), 'study.lab'); y += lh('study.lab') + f * 0.15;
    para(t, look, 0, W); y += f * 0.9;
  };
  const r = s.result;
  if (r) {
    para(r.what, 'trial.v', 0, W);
    y += f * 0.35;
    const n = r.numbers.length, colW = W / n, gap = f * 0.8, heroLook = (i: number) => (i === 0 ? 'study.hero' : 'study.hero2');
    const sideBySide = r.numbers.every((m, i) => mt(m.value, heroLook(i)) <= colW - gap);
    if (sideBySide) {
      const hp = px('study.hero'), top = y;
      let low = top + hp;
      r.numbers.forEach((m, i) => {
        const x = i * colW, lk = i === 0 ? 'trial.lab' : 'trial.v';
        say(x, top + hp * 0.82, m.value, heroLook(i));
        const L = wrapWords(m.label, colW - gap, px(lk), wt(lk), meas, ALL_LINES);
        L.forEach((l, j) => say(x, top + hp * 1.05 + px(lk) + j * lh(lk), l, lk));
        low = Math.max(low, top + hp * 1.05 + L.length * lh(lk));
      });
      y = low;
    } else {
      // (too wide for columns: one number a row, its words beside it)
      const hp = px('study.hero'), vw = Math.max(...r.numbers.map((m, i) => mt(m.value, heroLook(i)))) + gap;
      r.numbers.forEach((m, i) => {
        const lk = i === 0 ? 'trial.lab' : 'trial.v', L = wrapWords(m.label, W - vw, px(lk), wt(lk), meas, ALL_LINES);
        say(0, y + hp * 0.82, m.value, heroLook(i));
        L.forEach((l, j) => say(vw, y + hp * 0.82 - px(lk) * 0.2 + j * lh(lk), l, lk));
        y += Math.max(hp * 1.05, L.length * lh(lk)) + f * 0.2;
      });
    }
    rule();
    labelled('Who', s.who);
    labelled('Limit', s.limit);
  } else {
    labelled('Who', s.who);
    labelled('Counted', s.counted);
    labelled('Found', s.found, 'trial.name');
    labelled('Limit', s.limit);
  }
  if (placeStated(s.where)) labelled('Where', s.where);
  return { texts, rects, H: Math.ceil(y - f * 0.9 + f * 0.2) };
}
