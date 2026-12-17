// The paper's numbers drawn under the answers (decks/study.ts `draw.scale`; docs/approved/study-card.md, his pick B, 17 Dec 2026): an axis in the paper's own unit, empty while the room is asked and
// filled once it has answered, so the answer is never on the card before the room has given it. Plain boxes laid out by the stylesheet (no SVG, no canvas, nothing per frame): a bar
// from the left to each
// group's share ('share'), or a tick at each group's mean with one spread either side ('mean'), and the paper's own cut-off as a dotted line. While asked, a 'mean' axis letters the
// answers where their
// numbers fall, so the room sees what it is choosing between. The fill arrives by fading (nothing steps), and the card keeps its size: asked and answered draw the same boxes.
import type { CSSProperties } from 'react';
import type { StudyDraw } from '../../decks/study.ts';

const at = (v: number, min: number, max: number): number => Math.round(((v - min) / (max - min)) * 1000) / 10;
const pos = (p: number): CSSProperties => ({ '--p': `${p}%` } as CSSProperties);
const span = (a: number, b: number): CSSProperties => ({ '--a': `${a}%`, '--b': `${b}%` } as CSSProperties);
/** The number an answer says ("About 12 mmHg", "8 mmHg"), or null when it is words. */
export const optionNumber = (t: string): number | null => { const m = /^(?:about\s+)?(\d+(?:\.\d+)?)\b/i.exec(t.trim()); return m ? Number(m[1]) : null; };

const LETTERS = 'ABCD';
/** The answers' numbers when each is a number on the scale and no two stand under 5% of it apart (a letter is ~16 px wide); otherwise none are lettered. */
export function lettered(draw: StudyDraw, options: readonly string[]): number[] | null {
  const s = draw.scale;
  if (s.kind !== 'mean' || options.length > LETTERS.length) return null;
  const v = options.map(optionNumber);
  if (!v.every((x): x is number => x != null && x >= s.min && x <= s.max)) return null;
  const sorted = [...v].sort((p, q) => p - q);
  return sorted.every((x, i) => i === 0 || at(x, s.min, s.max) - at(sorted[i - 1]!, s.min, s.max) >= 5) ? v : null;
}

export function StudyScale({ draw, done, options }: { draw: StudyDraw; done: boolean; options: readonly string[] }) {
  const { kind, title, min, max, ticks, mark, rows } = draw.scale;
  const x = (v: number): number => at(v, min, max), marks = lettered(draw, options);
  const said = rows.map((r) => `${r.text} ${r.label}`).join('; ');
  const name = done ? `${title}: ${said}${mark ? `. Line at ${mark.label}` : ''}` : title;
  return (
    <div className="pz-study-scale" data-kind={kind} data-mark={mark ? '' : undefined} data-done={done ? '' : undefined} role="img" aria-label={name}>
      <p className="pz-study-title">{title}</p>
      <div className="pz-study-plot" aria-hidden="true">
        {mark ? <><i className="pz-study-cut" style={pos(x(mark.at))} /><span className="pz-study-cutn" style={pos(x(mark.at))}>{mark.label}</span></> : null}
        {rows.map((r, i) => {
          const lead = i === 0;
          // (a label stands over the start of its mark but never left of the cut-off, and never so far right that it runs off the card)
          const from = kind === 'mean' ? Math.max(x(r.value - (r.spread ?? 0)), mark ? x(mark.at) + 3 : 0) : 0;
          return (
            <div key={i} className="pz-study-row" data-lead={lead ? '' : undefined}>
              <p className="pz-study-rl" style={pos(from)}><b>{r.text}</b> {r.label}</p>
              <div className="pz-study-track">
                {kind === 'share'
                  ? <i className="pz-study-fill" style={{ '--w': `${Math.max(x(r.value), 1.2)}%` } as CSSProperties} />
                  : <><i className="pz-study-spread" style={span(x(r.value - (r.spread ?? 0)), x(r.value + (r.spread ?? 0)))} /><i className="pz-study-mean" style={pos(x(r.value))} /></>}
              </div>
            </div>
          );
        })}
        {marks ? marks.map((v, k) => <span key={k} className="pz-study-let" style={pos(x(v))}>{LETTERS[k]}</span>) : null}
      </div>
      <div className="pz-study-axis" aria-hidden="true">{ticks.map((t) => <span key={t} style={pos(x(t))}>{t}</span>)}</div>
    </div>
  );
}
