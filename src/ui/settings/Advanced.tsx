// Advanced physiology, on the original panel's own markup (chart.js advanced() and section(), inspector.js slider() and toggle()): `.p-body.chart-body.adv-body` holding four
// `details.section.chart-sec`, each control a `.ctl` (label, ⓘ, reset, value, the `.range-wrap` track with its green normal band; or a `.toggle-row` with a `.switch`). Its stylesheet
// is the original (src/ui/styles). The three actions (Valsalva, Rupture a varix, − 500 mL) are rows, each ending in a Start text button (docs/approved/buttons.md: Settings is rows, no
// tiles; advanced.css). The rows, words, ranges, steps and defaults are advanced.generated.ts.
// A change edits the patient's settings (action/params.ts updateParams: one History entry per gesture, as in the original) and the engine answers; no number is worked out here.
// It is a page of the Settings menu (original opened it in the side panel, which the 3D app does not have).
import { useState, type CSSProperties } from 'react';
import { I } from '../shell/icons.tsx';
import { currentParams, updateParams, useParamsTick } from '../action/params.ts';
import { sendAction } from '../action/send.ts';
import { prefs } from '../readings/readings-dom.ts';
import { ADV_ACTS, ADV_CONTROLS, ADV_SECTIONS, advChanged, advGet, advLabel, advSet, type AdvControl, type AdvSlider } from './advanced.ts';
import { SliderRow } from '../controls/SliderRow.tsx';
import { Button, Control } from '../surface/Button.tsx';
import './advanced.css';
import { Switch } from '../surface/Row.tsx';
import { Fade } from '../fade.tsx';
import { latest, useShownKey } from '../../engine/index.ts';
import { bloodRowKey, bloodRowLine, hemorrhageAsk } from './blood-row.ts';


/** the word of an action row's button */
const ADV_START = 'Start';

// original chart.js: the Advanced sections start open; the saved set holds the ones closed.
const OPEN_KEY = 'pps.chartOpen3';
const shutNow = (): Set<string> => { try { const v = JSON.parse(prefs.getItem(OPEN_KEY) || '[]'); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []); } catch { return new Set(); } };
const remember = (id: string, open: boolean) => { const s = shutNow(); if (open) s.delete(id); else s.add(id); try { prefs.setItem(OPEN_KEY, JSON.stringify([...s])); } catch { /* storage unavailable */ } };

/** original util.js infoButton: the text on hover; every press (a finger, a click, Enter or Space) opens it under its row and a second shuts it
 *  (3 Dec review 06 B-22: a Mac's click and keys did nothing). */
function Info({ text, open, onToggle }: { text: string; open: boolean; onToggle: () => void }) {
  return (
    <Control className="info-i" aria-label={text} title={text} aria-expanded={open}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }}><I n="info" /></Control>
  );
}
// (it opens and shuts as the one fade that gives its room back, fade.tsx; never mounted in one frame, 4 Dec M-06)
const InfoText = ({ text, on }: { text: string; on: boolean }) => <Fade on={on} as="div" axis="y" className="ac-info"><p>{text}</p></Fade>;

function Slider({ c }: { c: AdvSlider }) {
  useParamsTick((s) => s.tick);
  const [info, setInfo] = useState(false);
  const p = currentParams();
  const v = p ? (advGet(c, p) as number) : c.def ?? c.min;
  return (
    <div className={`ctl${advChanged(c, v) ? ' changed' : ''}${info ? ' info-open' : ''}`}>
      <SliderRow name={c.label} label={c.label} min={c.min} max={c.max} step={c.step} value={v} show={(x) => c.format(x)} normal={c.normal}
        onValue={(x, first) => updateParams((q) => { advSet(c, q, x); return q; }, { label: advLabel(c, x), history: first })}
        after={<div className="ctl-top">
          <span className="ctl-label">{c.info ? <Info text={c.info} open={info} onToggle={() => setInfo(!info)} /> : null}
            <Control className="reset-btn" title="Reset" aria-label={`Reset ${c.label}`}
              onClick={() => { if (c.def == null) return; updateParams((q) => { advSet(c, q, c.def!); return q; }, { label: advLabel(c, c.def, true) }); }}>
              <I n="reset" /></Control>
          </span>
        </div>} />
      {c.sub ? <div className="ctl-sub">{c.sub}</div> : null}
      {c.info ? <InfoText text={c.info} on={info} /> : null}
    </div>
  );
}

function Toggle({ c }: { c: AdvControl }) {
  useParamsTick((s) => s.tick);
  const [info, setInfo] = useState(false);
  const p = currentParams();
  const on = p ? !!advGet(c, p) : false;
  return (
    <div className={`ctl${info ? ' info-open' : ''}`}>
      <label className="toggle-row">
        <span className="ctl-label">{c.label}{c.info ? <Info text={c.info} open={info} onToggle={() => setInfo(!info)} /> : null}</span>
        <span className="sw-host"><input type="checkbox" role="switch" aria-label={c.label} checked={on} onChange={(e) => { const val = e.target.checked; updateParams((q) => { advSet(c, q, val); return q; }, { label: advLabel(c, val) }); }} /><Switch on={on} /></span>
      </label>
      {c.sub ? <div className="ctl-sub">{c.sub}</div> : null}
      {c.info ? <InfoText text={c.info} on={info} /> : null}
    </div>
  );
}

/** The "− 500 mL" row: its small line says how much blood is left, and Start goes quiet at the floor (blood-row.ts; his pick A, 10 Dec 2026). */
function HemorrhageRow({ act }: { act: (typeof ADV_ACTS)[number] }) {
  const key = useShownKey(bloodRowKey);
  const off = key !== '' && key.endsWith('|0');
  return (
    <div className="adv-act">
      <span className="adv-act-w"><b>{act.label}</b><small>{bloodRowLine(act.sub, key)}</small></span>
      <Button kind="text" disabled={off} aria-label={`${ADV_START} ${act.label}`}
        onClick={() => { const mL = hemorrhageAsk(act.action.mL as number, latest.frame); if (mL >= 1) sendAction({ ...act.action, mL }); }}>{ADV_START}</Button>
    </div>
  );
}

export function Advanced() {
  const [shut] = useState(shutNow);
  return (
    <div className="p-body chart-body adv-body">
      {ADV_SECTIONS.map((sec) => (
        <details key={sec.id} className="section chart-sec" data-id={sec.id} open={!shut.has(sec.id)} onToggle={(e) => remember(sec.id, (e.currentTarget as HTMLDetailsElement).open)}>
          <summary>{sec.title}<I n="chev-down" className="chev" /></summary>
          <div className="section-body">
            {sec.controls.map((id) => { const c = ADV_CONTROLS[id]; return c.type === 'slider' ? <Slider key={id} c={c} /> : <Toggle key={id} c={c} />; })}
            {sec.acts ? (
              <div className="adv-acts">
                {ADV_ACTS.map((a) => (a.action.kind === 'hemorrhage' ? <HemorrhageRow key={a.label} act={a} /> : (
                  <div key={a.label} className="adv-act">
                    <span className="adv-act-w"><b>{a.label}</b><small>{a.sub}</small></span>
                    <Button kind="text" aria-label={`${ADV_START} ${a.label}`} onClick={() => sendAction(a.action)}>{ADV_START}</Button>
                  </div>
                )))}
              </div>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
