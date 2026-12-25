// The responder rule on a ruler under a slide's line (mock 53, owner 21 Dec 2026): the HVPG before and now, the fall, and a scale with the cut-off where the drug changes and this
// patient's fall marked. The slots are built once; a press only changes the numbers (they roll) and glides the mark (a transform), so nothing reflows.
import type { CSSProperties } from 'react';
import type { Slide } from '../../decks/schema.ts';
import { Roll } from './Roll.tsx';
import { rulerOf } from './responder-ruler.ts';
import { pillTone } from '../text/pill-tone.ts';
import { toneVar, toneInk } from '../text/rich.ts';
import { hvpgGone } from '../cuts.ts';
import { goneReadings } from './gone-readings.ts';
import { proseGoneWord } from '../text/tokens.ts';

const at = (p: number): CSSProperties => ({ '--p': p } as CSSProperties);
const tone = (t: string | null): CSSProperties | undefined => {
  const ink = t?.startsWith('--tr-') && !t.endsWith('-ink') ? `${t}-ink` : t;
  return ink ? { ['--tone' as string]: toneVar(ink), ['--tone-ink' as string]: toneInk(ink) } : undefined;
};

export function ResponderRuler({ slide, read }: { slide: Slide; read: (k: string, at?: string) => number | null | undefined }) {
  const r = slide.ruler;
  if (!r) return null;
  // (no HVPG beside a stent or past a blocked vein, hv-flag.ts: that number is a dash, the mark is off and the words say why)
  const was = goneReadings(read, r.from), is = goneReadings(read), why = proseGoneWord('hvpg', is) ?? proseGoneWord('hvpg', was);
  const m = rulerOf(read, r.from, r.rule, { before: hvpgGone(was), now: hvpgGone(is) }), mine = r.whose ?? 'the', drug = r.kind === 'choice';
  // (choice: the slide asks which drug the cut-off picks, so the sides are the drugs; fall: the sides are the two bands of the fall, and the HVPG of 12 mmHg or less stays in the words)
  const sides = drug ? ['Carvedilol', 'Propranolol'] : [`Under ${m.cutAt}%`, `${m.cutAt}% or more`], now = drug ? 'on propranolol' : 'now';
  const hue = pillTone('hvpg', undefined).tone;
  const where = drug ? `${mine} fall is on the ${m.side === 'over' ? 'propranolol' : 'carvedilol'} side` : `${mine} fall is ${m.side === 'over' ? 'at or past' : 'under'} the cut-off`;
  const rule = drug ? `A fall of ${m.cutAt}% or more meant propranolol, less meant carvedilol` : `The cut-off is a fall of ${m.cutAt}%`;
  const said = m.side ? `HVPG ${m.before} before and ${m.now} ${drug ? 'on propranolol' : 'now'}, a fall of ${m.fall}. ${rule}; ${where}.` : why ? `HVPG ${why}` : 'HVPG fall not known yet';
  return (
    <div className="pz-rl" role="img" aria-label={said}>
      <div className="pz-rl-nums" aria-hidden="true">
        <p className="pz-rl-n"><span className="pz-rl-k">HVPG before, mmHg</span><span className="pz-val dk-num tone" style={tone(hue)}><Roll text={m.before} reserve="88.8" at="hvpg" /></span></p>
        <span className="pz-rl-to">→</span>
        <p className="pz-rl-n"><span className="pz-rl-k">{now}</span><span className="pz-val dk-num tone" style={tone(hue)}><Roll text={m.now} reserve="88.8" at="hvpg" /></span></p>
        <p className="pz-rl-n pz-rl-fall"><span className="pz-rl-k">fall</span><span className="pz-val dk-num"><Roll text={m.fall} reserve="−88%" at="hvpgFall" /></span></p>
      </div>
      <div className="pz-rl-bar" aria-hidden="true" data-off={m.at == null ? '' : undefined}>
        <div className="pz-rl-pin" style={at(m.at ?? 0)}><span className="pz-rl-his">{r.whose ? `${r.whose} ` : null}<Roll text={m.fall} reserve="88%" at="hvpgFall" /></span></div>
        <div className="pz-rl-track">
          <i className="pz-rl-side" data-drug="carvedilol" style={at(m.cut)} />
          <i className="pz-rl-side" data-drug="propranolol" style={at(100 - m.cut)} />
          <i className="pz-rl-mark" style={at(m.at ?? 0)} />
        </div>
        <div className="pz-rl-ticks">{m.ticks.filter((t) => drug || !t.cut).map((t) => <span key={t.text} style={at(t.at)}>{t.text}</span>)}</div>
        <div className="pz-rl-drugs"><span style={at(m.cut / 2)}>{sides[0]}</span><span style={at((100 + m.cut) / 2)}>{sides[1]}</span></div>
      </div>
    </div>
  );
}
