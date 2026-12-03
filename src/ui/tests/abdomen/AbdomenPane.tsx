// Tests > Ascites and paracentesis (2D instruments.js createAbdomen), built as the one instrument layout (docs/approved/instrument-layout.md, 3 Dec 2026): no head; the belly is the screen (the
// litres, the grade and the daily balance written in it); IAP, SAAG | Fluid protein, Fluid albumin as figure rows; Serum albumin, Diuretics, Volume to drain and Albumin as settings rows; Drain the
// one primary. Its look is its own sheet, abdomen.css beside this file (docs/approved/instruments-own-look.md): a host gives the root its box and nothing else. A slide's data card shows the
// screen alone (the belly at the size the card hands it, and a paracentesis slide's two lines under it).
import { useMemo, useRef, useState } from 'react';
import { Switch } from '../../surface/Row.tsx';
import { Button, ActionRow } from '../../surface/Button.tsx';
import { usePaneHost } from '../Cv.tsx';
import { fadeAttrs } from '../../fade.tsx';
import { clock } from '../../../clock/frame.ts';
import { latest, useEngine } from '../../../engine/index.ts';
import { fmt } from '../../charts/fmt.ts';
import { updateParams } from '../../action/params.ts';
import { appEnv } from '../../treat/env.ts';
import { useProc } from '../../deck/procs-state.ts';
import { useStates } from '../../../decks/hp/calc.ts';
import { copiedOf } from '../../../decks/hp/deck.ts';
import { balanceHold } from '../copied/balance-hold.copied.js';
import { caseBalance } from '../../case/rate.ts';
import { metricsOf, paramsNow } from '../frame.ts';
import { abView, riseTxt, RATE_ARROW, WORDS, albuminTip, albuminLine, tapWords, tapPeak, tapRemoved, tapDrainL, TAP_RESERVE, type AbView } from './model.ts';
import './abdomen.css';

/** The litres the model drains on the slide `key` ('deck/slide') names, from the deck's chain of states (decks/hp/calc.ts): 0 until both states are in. */
function drainedOnSlide(key: string, results: ReturnType<typeof useStates.getState>['results']): number {
  const at = key.indexOf('/');
  if (at < 0) return 0;
  const id = key.slice(0, at), i = copiedOf(id)?.slides.findIndex((s) => s.id === key.slice(at + 1)) ?? -1;
  return i > 0 ? tapDrainL(results[id]?.[i - 1]?.fp?.asc, results[id]?.[i]?.fp?.asc) : 0;
}

const hold = balanceHold();
let held: number | null = null;
/** The view of the newest frame, with the daily balance held steady (it swings with every breath: balance-hold.js). */
function viewNow(): AbView | null {
  const b = hold.step(metricsOf(latest.frame)?.ascites?.ratePerDay, clock.now());
  if (b != null) held = b;
  // (a playing case says its own day's balance, from the course: the live one swings, and what it had settled to depended on when the card was opened)
  return abView(metricsOf(latest.frame), paramsNow(), hold.shown ?? held, caseBalance());
}

/** A settings row's stepper: two icon buttons with the value between (− 5.0 L +). `less` and `more` are the buttons' names. */
function Stepper({ label, less, more, unit, value, min, max, step, dp, onSet, live = false }: { label: string; less: string; more: string; unit: string; value: number; min: number; max: number; step: number; dp: number; onSet(v: number): void; live?: boolean }) {
  const go = (d: number) => onSet(+Math.min(max, Math.max(min, value + d)).toFixed(dp));
  return (
    <span className="ab-step" role="group" aria-label={label}>
      <Button kind="icon" icon="minus" className="ui-b-secondary" aria-label={less} disabled={value <= min} onClick={() => go(-step)} />
      <output className="ab-sv" aria-live={live ? 'polite' : undefined}><b className="ab-n" data-tabular="">{fmt(value, dp)}</b><small className="ab-u">{unit}</small></output>
      <Button kind="icon" icon="plus" className="ui-b-secondary" aria-label={more} disabled={value >= max} onClick={() => go(step)} />
    </span>
  );
}

/** One figure row: the name at the left, the number with its unit (and its rating word, in its colour) at the right. */
function Fig({ k, n, u, word, sev, title, label }: { k: string; n: string; u: string; word?: string; sev?: string; title?: string; label?: string }) {
  return (
    <div className="ab-fig" title={title} aria-label={label}>
      <dt className="ab-k">{k}</dt>
      <dd className="ab-v"><b className="ab-n" data-tabular="">{n}</b><small className="ab-u">{u}</small>{word ? <em className="ab-w" data-sev={sev}>{word}</em> : null}</dd>
    </div>
  );
}

/** The belly: the fluid rises by sliding up inside it (translate, whole percents), the litres, the grade and the daily balance written in it. `size`: a slide's card hands it its side. */
function Belly({ v, size }: { v: AbView; size?: number }) {
  return (
    <div className="ab-belly" style={size ? { width: size, height: Math.max(84, size) } : undefined}>
      <i className="ab-belly-fill" style={{ translate: riseTxt(v.fill) }} />
      <div className="ab-big">
        <b className="ab-num" data-sev={v.sev} data-tabular=""><span>{v.num}</span><small className="ab-lu">L</small></b>
        <span className="ab-grade" data-sev={v.sev} title={v.gradeTip}>{v.grade}</span>
        <span className="ab-rate" data-dir={v.rateDir}><i className="ab-rate-a" aria-hidden="true">{v.rate ? RATE_ARROW[v.rateDir] : ''}</i><span>{v.rate}</span></span>
      </div>
    </div>
  );
}

/** A settings row's small line: it gives its room back, easing, where the sheet is short (pane-need.ts resolveNeed: the rows tighten first, then the lines step aside). */
function Line({ on, warn = false, children }: { on: boolean; warn?: boolean; children: string }) {
  return <small className={warn ? 'ab-line ab-warn' : 'ab-line'} {...fadeAttrs(on, 'y')}><span className="fade-in">{children}</span></small>;
}

/** `noteAside` and `tight`: the Tests sheet's steps where it is short (pane-need.ts): the rows at the tap size and the parts a step closer, then the rows' small lines aside. */
export function AbdomenPane({ square, noteAside = false, tight = false }: { square?: number; noteAside?: boolean; tight?: boolean }) {
  const json = useEngine((s) => { void s.frames; return JSON.stringify(viewNow()); });
  const v = useMemo(() => (json ? JSON.parse(json) as AbView : null), [json]);
  const [L, setL] = useState(5);
  const [alb, setAlb] = useState(true);
  const warn = L > 5 && !alb;
  const host = usePaneHost();
  // a slide's paracentesis (Ascites 13): the litres taken off so far (the most the belly held on this slide less what it holds now) and the albumin that goes with them
  const tapping = useProc((s) => s.name === WORDS.paracentesis);
  // (the model's own litres for the slide: the state before it less its own, the two its run morphs between; the count is held to them and is the whole of them once done)
  const tapKey = useProc((s) => (s.name === WORDS.paracentesis ? s.key : '')), tapDone = useProc((s) => s.phase === 'done');
  const drainL = useStates((st) => drainedOnSlide(tapKey, st.results));
  const peak = useRef(0);
  const litres = v ? Number.parseFloat(v.num) : NaN;
  const wasTapping = useRef(false);
  peak.current = tapPeak(peak.current, litres, tapping && !wasTapping.current);   // (counted from the moment the procedure begins, not from the pane's first frame)
  wasTapping.current = tapping;
  // (the two lines are in the figure from the first frame of the slide: before, they were added with the first litre and the instrument card grew by their height on screen, 24 Nov)
  const removed = tapRemoved(Number.isFinite(litres) ? peak.current - litres : 0, drainL, tapDone);
  const tap = host.slide && tapping ? tapWords(removed) : null;
  const tapOn = !!tap && removed >= 0.05;   // (the two lines hold their room from the start of the slide, and come in as the first litre goes: nothing moves)

  if (!v) return <p className="ctl-sub">The model is not running yet.</p>;
  // A slide's data card: the screen alone, the belly as large as the card hands it (84 px high at least), the paracentesis lines under it.
  if (host.slide) {
    const hold = TAP_RESERVE.map((r, k) => <em key={k} className="ab-tap-hold" aria-hidden="true"><b data-tabular="">{r.removed}</b><span>{r.dose}</span></em>);
    return (
      <div className="ab ab-slide" data-pane="abdomen">
        <Belly v={v} size={square} />
        {tap && (
          <div className="ab-tap" role="status" data-on={tapOn ? '' : undefined} data-dose={removed > 5 ? '' : undefined}>
            <div className="ab-tap-now"><b data-tabular="">{tap.removed}</b><span className="ab-tap-d">{tap.dose}</span></div>{hold}
          </div>
        )}
      </div>
    );
  }
  const fluid = v.fluid;
  const setSerum = (x: number) => updateParams((p) => { p.albumin = x; return p; }, { label: WORDS.serumAlbumin });
  const iapSays = `${WORDS.iapKey} ${v.iapNum}${v.iapRate ? `, ${v.iapRate}` : ''}`;
  // The parts of the one layout, in its order (screen, figures, settings, action); Ascites has no head and no line.
  return (
    <div className="ab" data-pane="abdomen" data-fit={noteAside ? 'aside' : tight ? 'tight' : undefined}>
      <div className="ab-screen" data-part="screen"><Belly v={v} /></div>
      <div className="ab-figs" data-part="figures" title={v.tapped ? undefined : v.why}>
        <dl className="ab-col">
          <Fig k={WORDS.iap} n={v.iapV} u="mmHg" word={v.iapRate} sev={v.iapSev} title={WORDS.iapTip} label={iapSays} />
          <Fig k={WORDS.tiles[0]} n={v.saag} u={WORDS.unit} title={v.tipSaag ?? undefined} />
        </dl>
        <dl className="ab-col">
          <Fig k={WORDS.tiles[1]} n={v.protein} u={WORDS.unit} />
          <Fig k={WORDS.tiles[2]} n={v.albumin} u={WORDS.unit} />
        </dl>
      </div>
      <div className="ab-sets" data-part="settings">
        <div className="ab-row">
          <span className="ab-rn"><b className="ab-name">{WORDS.serumAlbumin}</b></span>
          {v.serum != null && (
            <Stepper label={WORDS.serumAlbumin} less={`${WORDS.serumAlbumin}: less`} more={`${WORDS.serumAlbumin}: more`} unit="g/dL" value={v.serum} min={1.5} max={5} step={0.1} dp={1} onSet={setSerum} />
          )}
        </div>
        <button type="button" className="ab-row ab-tg" role="switch" aria-checked={v.diuretics} title={WORDS.diureticsTip}
          onClick={() => updateParams((p) => { p.diuretics = !p.diuretics; return p; }, { label: WORDS.diuretics })}>
          <span className="ab-rn"><b className="ab-name">{WORDS.diuretics}</b><Line on={!noteAside}>{WORDS.diureticsSub}</Line></span>
          <Switch on={v.diuretics} />
        </button>
        <div className="ab-row">
          <span className="ab-rn"><b className="ab-name">{WORDS.volume}</b></span>
          <Stepper label={WORDS.volumeToDrain} less={WORDS.decrease} more={WORDS.increase} unit="L" value={L} min={1} max={10} step={0.5} dp={1} onSet={setL} live />
        </div>
        <button type="button" className="ab-row ab-tg" role="switch" aria-checked={alb} title={albuminTip(L, warn)} onClick={() => setAlb(!alb)}>
          <span className="ab-rn"><b className="ab-name">{WORDS.albumin}</b><Line on={!noteAside} warn={warn}>{albuminLine(L, alb)}</Line></span>
          <Switch on={alb} />
        </button>
      </div>
      <ActionRow className="ab-foot">
        <Button kind="primary" disabled={!fluid} onClick={() => appEnv.action({ kind: 'paracentesis', mL: L * 1000, albumin: alb })}>{fluid ? WORDS.drain : WORDS.noAscites}</Button>
      </ActionRow>
    </div>
  );
}
