// The slide's own controls in the hand (remote-knobs.ts reads them on the computer): the buttons, slider or held button under the picture, and answers and closing questions as rows.
import { useEffect, useState } from 'react';
import '../../styles/slider-row.css';
import { SliderRow } from '../../controls/SliderRow.tsx';
import { Button } from '../../surface/Button.tsx';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { capturePointer } from '../../../shared/gesture.ts';
import { Fade, useLast } from '../../fade.tsx';
import type { PhoneLink } from './remote-phone-link.ts';
import type { Knob } from './remote-wire.ts';

interface Part { link: PhoneLink; knobs: readonly Knob[]; c: number }
/** Among the words, not under the picture. */
const among = (k: Knob): boolean => k.k === 'rows' || k.k === 'asks';
type Of<K extends Knob['k']> = Extract<Knob, { k: K }>;

function Slide({ k, set }: { k: Of<'slide'>; set(v: number): void }) {
  // (his own drag leads; the computer's answer is taken when it says something new)
  const [v, setV] = useState(k.v);
  useEffect(() => setV(k.v), [k.v, k.head]);
  return <SliderRow name={k.head} label={k.head} min={k.min} max={k.max} step={k.step} value={v} show={() => k.say} onValue={(x) => { setV(x); set(x); }} />;
}
function Hold({ k, hold }: { k: Of<'hold'>; hold(on: boolean): void }) {
  const [down, setDown] = useState(false);
  const say = (on: boolean) => { if (on !== down) { setDown(on); hold(on); } };
  return (
    <Button kind="secondary" className="rm-hold" aria-pressed={down} onPointerDown={(e) => { capturePointer(e.currentTarget, e.pointerId); say(true); }}
      onPointerUp={() => say(false)} onPointerCancel={() => say(false)} onLostPointerCapture={() => say(false)} onContextMenu={(e) => e.preventDefault()}>{k.head}, press and hold</Button>
  );
}

/** Under the picture: it eases open when the slide has a control, and shut when it has none. */
export function Knobs({ link, knobs, c }: Part) {
  const has = knobs.some((k) => !among(k)), kept = useLast(has ? { knobs, c } : null);
  return (
    <Fade on={has} as="div" axis="y" className="rm-knobs">
      {kept?.knobs.map((k, g) => (among(k) ? null : (
        <div key={`${kept.c}.${g}`} className="rm-knob">
          {k.k === 'pick' && k.head ? <p aria-hidden="true">{k.head}</p> : null}
          {k.k === 'pick' ? (
            <Seg label={k.head || 'On this slide'} options={k.opts.map((o, i) => ({ value: String(i), label: o.t }))} value={String(k.opts.findIndex((o) => o.on))}
              onChange={(i) => link.send({ t: 'press', c: kept.c, g, i: Number(i) })} />
          ) : k.k === 'slide' ? <Slide k={k} set={(v) => link.send({ t: 'set', c: kept.c, g, v })} />
            : k.k === 'hold' ? <Hold k={k} hold={(on) => link.send({ t: 'hold', c: kept.c, g, on })} /> : null}
        </div>
      )))}
    </Fade>
  );
}

/** Long answers and the closing questions, one under the other among the words. */
export function Answers({ link, knobs, c }: Part) {
  return knobs.map((k, g) => (!among(k) || !('opts' in k) ? null : (
    <div key={`${c}.${g}`} className="rm-answers">
      {k.head ? <h3>{k.head}</h3> : null}
      {k.opts.map((o, i) => <Row key={i} className="rm-hit" name={o.t} onClick={() => link.send({ t: 'press', c, g, i })}
        end={k.k === 'asks' ? { kind: 'value', text: o.on ? 'Hide' : 'Answer' } : { kind: 'check', on: o.on }} />)}
    </div>
  )));
}
