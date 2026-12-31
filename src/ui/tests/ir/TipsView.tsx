// The TIPS view of Tests > IR (ir-tips.js, 17 Nov, the approved mock tips-cards-elegant.html): its title (the stent, its state, Pressure | Velocity, and a menu for Tube vs patient and Compare), one
// line of numbers (no tiles), the stent drawn to scale with its chart under it on the same x (tips-figure.ts, a frame on the shared chart GL), and the three rows that edit it (the stent editor, whose
// tray unrolls under the tiles, under the chart). Tube vs patient is CurvesView, Compare is CompareView. The words, the numbers and the rules are the file's own (kit/tips-parts.js).
import { Choice } from '../../surface/Choice.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { latest, shownParams, useEngine } from '../../../engine/index.ts';
import { useParamsTick } from '../../action/params.ts';
import { StentEditor } from '../../action/stent/StentPanel.tsx';
import { Chart } from '../../charts/Chart.tsx';
import { fmt } from '../../charts/fmt.ts';
import { stentState } from '../../charts/stent/model.ts';
import { Icon } from '../../shell/icons.tsx';
import { KEYS, SUBS } from './kit/tips-parts.js';
import { CompareView } from './CompareView.tsx';
import { CurvesView } from './CurvesView.tsx';
import { newKeep, tipsFigureFrame } from './tips-figure.ts';
import { isGraft } from '../../graft/transplant.ts';
import { stentsNow, useIr, type IrLens, type IrSub, type StentId } from './store.ts';
import { MEASURE_TABS } from '../../../scene/lenses/measure.ts';
import { useMeasureLens } from '../../charts/useMeasureLens.ts';
import { useState } from 'react';
import { clock } from '../../../clock/frame.ts';
import { readPlace } from '../../layout-snap.ts';
import { useOutsidePress } from '../../surface/outside.ts';
import { tipsReadKey } from './tips-read.ts';
import { openLayer } from '../../surface/layers.ts';
import { Control } from '../../surface/Button.tsx';

type Any = any;
/** A stent's name in the head's one line: the direct one on a graft is its shunt, as the view's tab says. */
const stentWord = (id: StentId): string => (id === 'DIPS' && isGraft(shownParams()) ? 'Shunt' : id);
/** What the figure is drawn from, in the words it prints: a re-draw only when a printed tenth changes. */
function stentSig(id: StentId): string {
  const s = stentState(latest.frame, id, shownParams() as Any);
  const r = (v: number, k = 10) => Math.round(v * k);
  return [s.have ? 1 : 0, r(s.flow, 100), r(s.dp), r(s.ppg), r(s.ivc), s.g.map((g) => r(g, 1)).join(), r(s.tract, 100), r(s.wall, 100), r(s.ends, 100), r(s.jet, 100), r(s.sh.len, 100), r(s.sh.waist, 100), r(s.sh.trans, 100), r(s.sh.red || 0, 1000), r(s.d), r(s.s, 1000), r(s.site, 1000)].join('|');
}

/** The stent drawn to scale with its chart under it. */
export function Figure({ id, lens, room }: { id: StentId; lens: IrLens; /** the pane's room (PaneProps.room): the chart gives way where it is short */ room?: number }) {
  useEngine((s) => { void s.frames; return stentSig(id); });
  useParamsTick((s) => s.tick);
  const keep = useRef(newKeep());
  const sig = stentSig(id);
  return (
    <div className="tf tf-chart">
      <Chart tag="ir-tips" deps={[sig, lens, id, room]} label={`${id}, drawn to scale, with its ${lens === 'pressure' ? 'pressure' : 'peak velocity'} chart`}
        build={(c) => tipsFigureFrame(stentState(latest.frame, id, shownParams() as Any), c, { lens, labels: true, chart: true, keep: keep.current, ...(room !== undefined ? { room } : {}) })} />
    </div>
  );
}

export function TipsView({ h, room }: { h: number; room?: number }) {
  // (the PPG in tenths and the stent's "No flow": a patency change that barely moves the PPG still redraws the view; tipsReadKey)
  useEngine((s) => { void s.frames; return tipsReadKey(latest.frame?.metrics); });
  useParamsTick((s) => s.tick);
  const stent = useIr((s) => s.stent), pick = useIr((s) => s.pick), sub = useIr((s) => s.sub), setSub = useIr((s) => s.setSub);
  // (the tab is the figure's lens: Pressure when it opens, and a tap on Velocity or Pressure sets the figure's lens, src/scene/lenses/measure.ts)
  const [lens, setLens] = useMeasureLens();
  const ids = stentsNow(), at: StentId = ids.includes(stent) ? stent : ids[0] ?? 'TIPS';
  // the stent set changes under the view (one taken away): the title follows the stent that is left
  useEffect(() => { if (ids.length && !ids.includes(stent)) pick(ids[0]!); });
  const m = latest.frame?.metrics as Record<string, unknown> | undefined;
  const st = (at === 'DIPS' ? m?.dips : m?.tips) as Record<string, unknown> | undefined;
  const still = !!st?.still;
  const [open, setOpen] = useState(false);
  const more = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const close = (back = false) => { setOpen(false); if (back) more.current?.focus({ preventScroll: true }); };
  // a press outside the menu and its button closes it, the menus' one rule (surface/outside.ts); Esc, a choice and a focus that leaves it close it too
  useOutsidePress(open, [menu, more], () => setOpen(false));
  // Esc shuts the menu and the focus goes back to its button: the menu is a layer (surface/layers.ts), so a talk's Esc never ends the talk from here
  useEffect(() => (open ? openLayer({ id: 'tips-menu', close: () => close(true) }) : undefined), [open]);
  useEffect(() => { if (open) (menu.current?.querySelector(`[data-sub="${sub}"]`) as HTMLElement | null)?.focus({ preventScroll: true }); }, [open, sub]);
  // the menu and the lens are shut with the view they belong to
  useEffect(() => { if (sub !== 'inside') setOpen(false); }, [sub]);
  // The sub-views cross-fade (Tests > IR, rule 12: nothing pops): the one going out stays mounted, takes no room (out of the flow, at the spot it stood) and fades to 0 over --d-small while the
  // one coming in fades up; then it goes. The card's size is the live view's alone, so it never changes on screen.
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState<IrSub | null>(null), was = useRef<IrSub>(sub);
  if (was.current !== sub) { const p = was.current; was.current = sub; setGone(p); }
  useEffect(() => { if (!gone) return; const t = clock.after(() => setGone(null), 260, 'ir-sub-swap'); return () => clock.cancel(t); }, [gone, sub]);
  useLayoutEffect(() => {
    const r = root.current; if (!r || !gone) return;
    const live = r.querySelector<HTMLElement>('[data-sub-view]:not(.ir-out)'), out = r.querySelector<HTMLElement>('.ir-out');
    if (live && out) out.style.top = `${readPlace(live).top}px`;
  }, [gone, sub]);
  const shown = (k: IrSub) => sub === k || gone === k, out = (k: IrSub) => gone === k && sub !== k;
  return (
    <div className="ir-tips" data-pane-view="tips" data-sub={sub} data-swap={gone ? '' : undefined} ref={root}>
      <div className="ir-top">
        {ids.length > 1
          ? <Choice className="ir-chips" itemClass="ir-stent" label="Stent" value={at} items={ids.map((id) => ({ id, words: stentWord(id) }))} onPick={(id) => pick(id)} />
          : <div className="ir-chips" data-n={ids.length}><span className="ir-one">{stentWord(ids[0] ?? 'TIPS')}</span></div>}
        <span className="ir-status" data-sev={still ? 'caution' : 'none'}><span className="ir-status-t">{still ? 'No flow' : 'Patent'}</span></span>
        <Seg className="inst-seg ir-lens" label="What the stent shows" inert={sub !== 'inside'} value={lens} onChange={setLens}
          options={MEASURE_TABS.map(([k, name]) => ({ value: k, label: name }))} />
        <Control ref={more} type="button" className="ir-more" aria-label="More views" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="more" /></Control>
        <div ref={menu} className="ir-menu" role="menu" aria-label="TIPS views" data-open={open ? 'true' : 'false'} inert={!open}
          onBlur={(e) => { if (!menu.current?.contains(e.relatedTarget as Node | null) && e.relatedTarget !== more.current) setOpen(false); }}>
          {(SUBS as [IrSub, string][]).map(([k, name]) => (
            <Control key={k} type="button" className="ir-mi" role="menuitemradio" data-sub={k} aria-checked={k === sub}
              onClick={() => { close(); setSub(k); }}><Icon n="check" className="ir-mi-ic" /><span>{name}</span></Control>
          ))}
        </div>
      </div>
      {shown('inside') && (
        <div className={out('inside') ? 'ir-inside ir-fade ir-out' : 'ir-inside ir-fade'} data-sub-view="inside" inert={out('inside') || undefined}>
          <div className="ir-keys">
            {(KEYS as { id: string; k: string; u: string; d: number; title: string; v(m: unknown, st: unknown): number | null }[]).map((t) => {
              const raw = m && (st || t.id === 'ppg') ? t.v(m, st) : null, v = raw == null || !Number.isFinite(raw) ? null : raw;
              return <span key={t.id} className="ir-kv" data-k={t.id} title={t.title} aria-label={`${t.k}: ${v == null ? 'not measured' : `${fmt(v, t.d)} ${t.u}`}`}><em>{t.k}</em><b>{v == null ? '—' : fmt(v, t.d)}</b><u>{t.u}</u></span>;
            })}
          </div>
          <div className="se-zone ir-zone">
            <Figure id={at} lens={lens} room={room} />
            {st && <StentEditor id={at} lead />}
          </div>
        </div>
      )}
      {shown('curves') && <CurvesView which={at} h={h} out={out('curves')} />}
      {shown('compare') && <CompareView which={at} out={out('compare')} />}
    </div>
  );
}
