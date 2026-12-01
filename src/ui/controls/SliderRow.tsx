// The one slider row of the app (Mohammad's pick U1, 1 Dec 2026, docs/approved/sliders.md): the name, a track of one fixed length (--len, 140 px) and the
// value at the right, on one line. The liver and vessel cards, the IR TIPS editor, a slide's What if and Your guess, and Settings > Advanced all draw this
// and nothing else; they pass what differs (the words, the value, where the dot stands, what the input does). The track, fill, dot and ring are the
// shared `.range-wrap` (app-02-controls.css); the row's own look is slider-row.css.
import type { CSSProperties, InputHTMLAttributes, ReactNode, Ref } from 'react';

export interface SliderRowProps {
  name: ReactNode;
  value: ReactNode;
  /** Where the dot stands, 0 to 1 (the fill follows it). */
  frac: number;
  /** A slide's what-if: where it started, 0 to 1, drawn as a ring on the track. */
  start?: number;
  /** A normal range drawn as a green band on the track (its left and width), and no fill. */
  band?: CSSProperties;
  inputRef?: Ref<HTMLInputElement>;
  /** Everything the <input type="range"> takes: min, max, step, value, aria, the handlers. */
  input: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { 'data-def'?: number };
  /** Words or buttons under the row, at its full width (Settings' reset, info and note). */
  after?: ReactNode;
  className?: string;
  /** The control does nothing now: dimmed where it stands, never hidden. */
  dim?: boolean;
  id?: string;
}

export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export function SliderRow({ name, value, frac, start, band, inputRef, input, after, className, dim, id }: SliderRowProps) {
  const style = { '--p': clamp01(frac), ...(start != null ? { '--s': clamp01(start) } : null) } as CSSProperties;
  return (
    <div className={`sl-row${className ? ` ${className}` : ''}`} data-dim={dim || undefined} data-ctl={id}>
      <span className="sl-n">{name}</span>
      <div className="range-wrap" style={style}>
        {start != null ? <span className="sl-start" aria-hidden="true" /> : null}
        {band ? <span className="normal" title="Normal range" style={band} /> : null}
        <input ref={inputRef} type="range" {...input} />
      </div>
      <b className="sl-v">{value}</b>
      {after ? <div className="sl-after">{after}</div> : null}
    </div>
  );
}
