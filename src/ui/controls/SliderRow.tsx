// The one slider row of the app (Mohammad's pick U1, 1 Dec 2026, docs/approved/sliders.md): the name, a track of one fixed length (--len, 140 px) and the
// value at the right, on one line. The liver and vessel cards, the IR TIPS editor, a slide's What if and Your guess, and Settings > Advanced all draw this
// and nothing else. The row owns how a slider behaves (controls review C2, 2 Dec 2026): a site gives the range, the value, how a value reads and what a move
// does; the row keeps the value under the finger while it is held, groups a gesture into one History entry (`first`), says the words it shows to a screen
// reader, shows it is held (.held: iOS gives a range no :active), moves ten steps on Shift with an arrow, and on a tap of the value lays − and + over the
// track for a step at a time (the owner's pick A), folding back after STEPPER_IDLE_MS untouched. Before it each of the five sites wrote its own half of that.
// The track, fill, dot and ring are the shared `.range-wrap` (app-02-controls.css); the row's own look is slider-row.css.
import { bandStyle } from './normal-band.ts';
import { isValidElement, useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode, Ref } from 'react';
import { clock, type TimerId } from '../../clock/frame.ts';
import { fadeAttrs } from '../fade.tsx';
import { Button } from '../surface/Button.tsx';
import { keyValue, snap, STEPPER_IDLE_MS, useScrub, type Range, type ScrubHands } from '../surface/gesture.ts';
import { fingerHands } from './finger-track.ts';
import { readBox, readStyle } from '../layout-snap.ts';
import { escOnly, openLayer } from '../surface/layers.ts';
import { commitLanded, foldWants, type FoldBy, type Want } from './slider-focus.ts';

export interface SliderRowProps {
  name: ReactNode;
  /** The slider's name for a screen reader (the name may be more than words). */
  label: string;
  min: number;
  max: number;
  step: number;
  /** The value now, in the slider's own scale. While the row is held it shows the value under the finger instead. */
  value: number;
  /** What the row prints for a value. */
  show: (v: number) => ReactNode;
  /** What a screen reader says for a value; by default the words `show` prints. */
  say?: (v: number) => string;
  /** A move. `first` is true for the first move of a gesture (a drag, a key press, a run of − and +): one History entry, the rest edit it. */
  onValue: (v: number, first: boolean) => void;
  /** A slide's what-if: where it started (a value), drawn as a ring on the track. */
  start?: number;
  /** The normal range of what the slider sets (controls/normal-band.ts normalOf), drawn as a green band on the track with no fill; none where the setting has no normal. */
  normal?: readonly [number, number] | null;
  /** Extra words a screen reader reads after the value (the ticks' names). */
  description?: string;
  /** Let go of focus when a pointer lets go, so the deck's arrows turn slides again (a slide's What if). */
  blurOnLetGo?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  /** Words or buttons under the row, at its full width (Settings' reset, info and note). */
  after?: ReactNode;
  className?: string;
  /** The control does nothing now: dimmed where it stands, never hidden. */
  dim?: boolean;
  id?: string;
}

export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** The words a node shows, as plain text: strings and numbers as they are, an element by its `text` prop (SwitchNum) or its children. */
export function textOf(n: ReactNode): string {
  if (n == null || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(textOf).join('');
  if (isValidElement(n)) {
    const p = n.props as { text?: unknown; children?: ReactNode };
    return typeof p.text === 'string' || typeof p.text === 'number' ? String(p.text) : textOf(p.children);
  }
  return '';
}

export function SliderRow(props: SliderRowProps) {
  const { name, label, min, max, step, value, show, say, onValue, start, normal, description, blurOnLetGo, inputRef, after, className, dim, id } = props;
  const band = bandStyle(min, max, normal);
  const r: Range = { min, max, step };
  const [held, setHeld] = useState<number | null>(null);   // the value under the finger, the key or the − and +, until the gesture ends
  const [pressed, setPressed] = useState(false);
  const [steps, setSteps] = useState(false);               // − and + over the track (a tap of the value)
  const fresh = useRef(true);
  const idle = useRef<TimerId | undefined>(undefined);
  const input = useRef<HTMLInputElement | null>(null);
  const steps_ = useRef<HTMLDivElement | null>(null);   // the − and + group
  const setInput = (el: HTMLInputElement | null) => {
    input.current = el;
    if (typeof inputRef === 'function') inputRef(el); else if (inputRef) inputRef.current = el;
  };
  useEffect(() => () => clock.cancel(idle.current), []);
  const v = held ?? value;
  const now = useRef({ v, r, steps });
  now.current = { v, r, steps };
  const frac = (x: number) => clamp01((x - min) / (max - min || 1));
  const shown = show(v);
  const spoken = say ? say(v) : textOf(shown).trim() || undefined;
  const move = (x: number) => { setHeld(x); onValue(x, fresh.current); fresh.current = false; };
  const moveRef = useRef(move); moveRef.current = move;
  const letGo = () => { setHeld(null); setPressed(false); fresh.current = true; };
  // a press ends wherever the pointer lets go (a mouse let go off the track sends the input no pointerup)
  const press = () => {
    fresh.current = true; setPressed(true);
    const up = () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); letGo(); if (blurOnLetGo) input.current?.blur(); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };
  // a finger anywhere on the track (FingerTrack above); iOS would also move its own thumb from the same touch, so the touch's own default is held back on the track
  const finger = useRef<ScrubHands | null>(null);
  finger.current ??= fingerHands({
    box: () => {
      const el = input.current;
      if (!el) return null;
      const b = readBox(el), tw = parseFloat(readStyle(el).getPropertyValue('--tw'));
      return { left: b.left, width: b.width, thumb: Number.isFinite(tw) ? tw : 28 };
    },
    range: () => now.current.r,
    value: () => now.current.v,
    off: () => now.current.steps,
    start: () => { fresh.current = true; setPressed(true); },
    move: (x) => moveRef.current(x),
    end: () => letGo(),
  });
  const range = useRef<HTMLDivElement | null>(null);
  const setRange = useRef((el: HTMLDivElement | null) => { range.current = el; }).current;
  const track = useScrub<HTMLDivElement>(finger.current, {}, setRange);
  useEffect(() => {
    const el = range.current;
    if (!el) return;
    const hold = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchstart', hold, { passive: false });
    return () => el.removeEventListener('touchstart', hold);
  }, []);
  // − and + stay while they are used and fold back after a while untouched.
  // Focus: the range is inert while − and + are up and the step buttons are inert once folded, so a focus call made before the commit that changes that lands on nothing and the focus falls
  // to the page (review 16 Dec, INT-02: then Esc went to the card, or ended the talk). So focus moves AFTER the commit: into the steps when they open, back to the range when they fold.
  const toFocus = useRef<Want>(null);
  const fold = (by: FoldBy = 'idle') => {
    clock.cancel(idle.current);
    const a = document.activeElement, inSteps = !!a && !!steps_.current?.contains(a);
    toFocus.current = foldWants(by, inSteps, !!blurOnLetGo);
    setSteps(false); letGo();
  };
  const stay = () => { clock.cancel(idle.current); idle.current = clock.after(() => fold('idle'), STEPPER_IDLE_MS, 'slider-steps'); };
  const openSteps = () => { if (steps) { fold('tap'); return; } fresh.current = true; toFocus.current = 'steps'; setSteps(true); stay(); };
  const stepBy = (by: 1 | -1) => { move(snap(v + by * step, r)); stay(); };
  useEffect(() => {
    const to = toFocus.current;
    if (!commitLanded(to, steps)) return;   // (wait for the commit that has the steps up, or folded)
    toFocus.current = null;
    const el = to === 'range' ? input.current : [...(steps_.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => !b.disabled);
    el?.focus({ preventScroll: true });
  }, [steps]);
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const to = keyValue(e.key, e.shiftKey, v, r);
    if (to == null) return;
    e.preventDefault();
    if (!e.repeat) fresh.current = true;
    if (to !== v) move(to);
  };
  // while − and + are open they are a layer (surface/layers.ts): Esc folds them first, whatever has the focus (the value button, a step, the range, or the page, where Safari leaves it after a tap),
  // and neither the card or sheet under them nor a talk hears that Esc. They keep that one key; the arrows stay the range's.
  useEffect(() => (steps ? openLayer({ id: 'slider-steps', keeps: escOnly, close: () => fold('esc') }) : undefined), [steps]);   // eslint-disable-line react-hooks/exhaustive-deps
  const style = { '--p': frac(v), ...(start != null ? { '--s': frac(start) } : null) } as CSSProperties;
  return (
    <div className={`sl-row${className ? ` ${className}` : ''}`} data-dim={dim || undefined} data-ctl={id}>
      <span className="sl-n">{name}</span>
      <div className="sl-t">
        <div ref={track} className="range-wrap" style={style} {...fadeAttrs(!steps)}>
          {start != null ? <span className="sl-start" aria-hidden="true" /> : null}
          {band ? <span className="normal" title="Normal range" style={band} /> : null}
          <input ref={setInput} type="range" className={pressed ? 'held' : undefined} min={min} max={max} step={step} value={v}
            aria-label={label} aria-valuetext={spoken} aria-description={description}
            onPointerDown={(e) => { if (!e.button && e.pointerType === 'mouse') press(); }} onBlur={letGo}
            onKeyDown={onKey} onKeyUp={() => { if (!pressed) setHeld(null); }}
            onChange={(e) => move(snap(parseFloat(e.target.value), r))} />
        </div>
        <div className="sl-steps" ref={steps_} role="group" aria-label={`${label}, a step at a time`} {...fadeAttrs(steps)}>
          <Button kind="icon" icon="minus" aria-label={`Less ${label}`} disabled={v <= min} onClick={() => stepBy(-1)} />
          <Button kind="icon" icon="plus" aria-label={`More ${label}`} disabled={v >= max} onClick={() => stepBy(1)} />
        </div>
      </div>
      {/* (a slider that prints no value has no value to tap: its cell stays, empty) */}
      {spoken == null ? <span className="sl-v" /> : <Button kind="text" className="sl-v" aria-label={`${label} ${spoken ?? ''}: a step at a time`} aria-expanded={steps}
        onClick={openSteps}>{shown}</Button>}
      {after ? <div className="sl-after">{after}</div> : null}
    </div>
  );
}
