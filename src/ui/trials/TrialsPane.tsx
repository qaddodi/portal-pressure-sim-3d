// The Trials pane (the Trials tab of the Tests card): the landmark trials against the patient on screen, built as the one instrument layout (docs/approved/instrument-layout.md, Trials): the head
// (List | Forest, the one raised control), the patient's HVPG and PPG, varices and ascites as figures, then "Closest to this patient" and each trial as a ruled row (its name, the comparison, how many
// key rules it meets, a chevron), and the folded sections (Also possible, Not this patient with the rules that keep trials out, Needs history the model lacks) as rows with their counts. A tap opens a
// trial in place with its drawing, the entry rules as a checklist and its source. Forest: every trial's primary ratio on one scale, the closest in full ink. It is a declared scrolling list
// (pane-need.ts NEEDS). The decisions are trials-model.ts (kept); the drawings are the B10 cards. Its look is trials.css, the one sheet that names .trials-*.
// The Tests card (B11) mounts this pane; it renders on its own too (?trials, src/ui/trials/mount.tsx).
import { ViewSwap } from '../surface/ViewSwap.tsx';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Choice } from '../surface/Choice.tsx';
import { Row } from '../surface/Row.tsx';
import { Seg } from '../surface/Seg.tsx';
import { useEngine, latest, patient, useShownKey, tenthOf, type EngineFrame } from '../../engine/index.ts';
import { useParamsTick } from '../../engine/store.ts';
import { PRESETS } from '../../engine/hales/portal/scenario.js';
import { TrialCard } from '../charts/trial/TrialCard.tsx';
import { ForestCard } from '../charts/forest/ForestCard.tsx';
import { ratiosOf, ratioWords } from '../charts/forest/model.ts';
import { fmt } from '../charts/fmt.ts';
import { TRIALS } from '../charts/trial/trials.generated.ts';
import {
  TRIAL_IDS, SECTIONS, MARK, MARK_ICON, MARK_WORD, NOT_IN_MODEL, patientFacts, figuresOf, sortTrials, closestOf, chipsOf, rowReason, comparisonOf, sourceLine, pipsOf, ruleRows, historyOf,
  modelRx, modelLineOf, bavenoLines, lcFirst, type Placed, type Sections, type WhatIf, type Figure,
} from './trials-model.ts';
import { whatIf, settledFor } from './what-if.ts';
import { D_FLIP, D_SMALL, EASE_ARRIVE, EASE_IN } from '../tests/kit/motion.js';
import { reduced } from '../a11y/motion.ts';
import { useView } from '../tests/views.ts';
import { usePaneHost } from '../tests/Cv.tsx';
import { Icon } from '../shell/icons.tsx';
import './trials.css';

type FoldKey = 'also' | 'no' | 'unknown';

type Facts = ReturnType<typeof patientFacts>;
interface Ctx { facts: Facts; bleeding: boolean; params: unknown; presetId: string; live: { ppg?: number; map?: number; hr?: number } }

/** The Model line: the model's numbers for this patient settled with the trial's treatment (paintModel). It asks the second engine once per patient and treatment and reads the answer when in. */
function ModelLine({ t, c }: { t: Parameters<typeof modelLineOf>[0]; c: Ctx }) {
  const rx = modelRx(t);
  const key = useMemo(() => `${c.presetId}|${rx?.name}|${JSON.stringify(c.params)}`, [c.presetId, c.params, rx?.name]);
  const [got, setGot] = useState<{ key: string; r: WhatIf | null } | null>(null);
  const result: WhatIf | null | undefined = got?.key === key ? got.r : settledFor.get(key) ?? undefined;
  const alb = (c.params as { albumin?: number } | null)?.albumin;
  const line = modelLineOf(t, { facts: c.facts, albumin: alb, params: c.params, hidden: null, result, live: c.live });
  useEffect(() => {
    if (line.state !== 'wait' || !rx?.patch) return;
    let live = true;
    void whatIf(key, rx.patch).then((r) => { if (live) setGot({ key, r }); });
    return () => { live = false; };
  }, [line.state, key, rx]);
  const n = line.nums;
  return (
    <div className="trials-model" data-state={line.state}>
      <span className="trials-model-k">{line.head}</span>
      <span className="trials-model-v" key={line.state}>
        {n ? <>{n.lead}<b data-sev={n.sevFrom}>{fmt(n.from, 1)}</b><s> → </s><b data-sev={n.sevTo}>{fmt(n.to, 1)}</b> mmHg{n.more}</> : line.text}
      </span>
      {line.sub ? <span className="trials-model-s">{line.sub}</span> : null}
    </div>
  );
}

/** A strip that folds open and shut instead of popping (util.js foldHidden): it opens from nothing and fades in, or fades and folds shut and is hidden once gone, so what stands under it eases to its
 *  place. Reduce Motion: a fade only. A second change mid-way turns round from where it has got to. The strip stays mounted. */
function Fold({ open, className, children }: { open: boolean; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const anim = useRef<{ hide: boolean; a: Animation } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (first.current) { first.current = false; el.hidden = !open; return; }
    const hide = !open, cur = anim.current;
    if (cur ? cur.hide === hide : el.hidden === hide) return;
    const PROPS = ['paddingTop', 'paddingBottom', 'marginTop', 'marginBottom'] as const;
    let now: Record<string, string | number> | null = null;
    if (cur) {
      const c = getComputedStyle(el);
      now = { opacity: +c.opacity, height: `${el.offsetHeight}px`, ...Object.fromEntries(PROPS.map((k) => [k, c[k]])) };
      cur.a.cancel(); anim.current = null; el.style.overflow = '';
    }
    if (!el.animate || !el.isConnected) { el.hidden = hide; return; }
    if (!hide) el.hidden = false;
    const c = getComputedStyle(el);
    const full = { opacity: 1, height: `${el.offsetHeight}px`, ...Object.fromEntries(PROPS.map((k) => [k, c[k]])) };
    const shut = { opacity: 0, height: '0px', ...Object.fromEntries(PROPS.map((k) => [k, '0px'])) };
    const from = now || (hide ? full : shut), to = hide ? shut : full;
    const still = reduced();
    if (!still) el.style.overflow = 'hidden';
    const a = el.animate(still ? [{ opacity: from.opacity }, { opacity: to.opacity }] : [from, to], hide ? { duration: D_FLIP, easing: EASE_IN, fill: 'forwards' } : { duration: D_SMALL, easing: EASE_ARRIVE });
    const me = { hide, a };
    anim.current = me;
    void a.finished.then(() => {
      if (anim.current !== me) return;
      anim.current = null; el.style.overflow = '';
      if (hide) el.hidden = true;
      a.cancel();
    }, () => {});
  }, [open]);
  return <div ref={ref} className={className}>{children}</div>;
}

/** The fit meter (Mohammad, 21 Dec, mock 12): one short bar per key rule, filled for each the patient meets and empty for each it fails or the model cannot check, the same count the words say.
 *  A bar's fill is a layer that fades, so a patient change eases (never a colour step). Drawn for a mark only: the words beside it carry the count. */
function Meter({ pips }: { pips: string }) {
  return <span className="trials-meter" aria-hidden="true">{[...pips].map((c, i) => <i key={i} data-on={c === 'y' ? '' : undefined} />)}</span>;
}

/** A trial as a ruled row (surface Row): its name, then the comparison and why it is here (the closest: how many of its key rules this patient meets), and a chevron that turns as it opens. */
function TrialRow({ p, hero, metered, open, onOpen }: { p: Placed; hero: boolean; metered: boolean; open: boolean; onOpen(): void }) {
  const { t, fit } = p;
  const pips = metered ? pipsOf(fit) : '';
  const why = hero ? `${[...pips].filter((c) => c === 'y').length} of ${pips.length} key rules met` : rowReason(t, fit);
  return (
    <Row className="trials-row" name={t.short ?? t.name} end={{ kind: 'chevron' }} expanded={open} controls={`trials-x-${t.id}`} onClick={onOpen}
      line={<><span className="trials-vs">{comparisonOf(t)}</span>{pips ? <Meter pips={pips} /> : null}<span className="trials-why">{why}</span></>} />
  );
}

/** The open trial under its row: the lesson, the drawing, the other results, the entry rules as a checklist, the Model line, Baveno VIII in short and the source. */
function Open({ p, c }: { p: Placed; c: Ctx }) {
  const { t, fit } = p;
  const rules = ruleRows(fit);
  const kids: ReactNode[] = [];
  let minor = false;
  rules.forEach((r, i) => {
    if (!r.defining && !minor) { minor = true; kids.push(<div key={`sep${i}`} className="trials-rsep" aria-hidden="true" />); }
    const v = r.state === 'na' ? (r.value && r.value !== NOT_IN_MODEL ? r.value : NOT_IN_MODEL) : r.value;
    kids.push(
      <div key={i} className="trials-rule" role="listitem" data-state={r.state} data-minor={r.defining ? undefined : ''} aria-label={`${r.rule}: ${MARK_WORD[r.state]}, ${v}`}>
        <span className="trials-mark" aria-hidden="true">
          {MARK_ICON[r.state] ? <Icon n={MARK_ICON[r.state]!} className="trials-ic" /> : MARK[r.state]}</span><span className="trials-rule-r">{r.rule}</span><span className="trials-rule-v">{v}</span>
      </div>,
    );
  });
  if (!kids.length) kids.push(<div key="none" className="trials-rule"><span className="trials-mark" /><span className="trials-rule-r">Its entry rules are not listed yet</span><span className="trials-rule-v" /></div>);
  const more = ratiosOf(t).slice(1);
  return (
    <div className="trials-open" id={`trials-x-${t.id}`} role="region" aria-label={t.name}>
      {typeof t.lesson === 'string' && t.lesson ? <div className="trials-lesson">{t.lesson}</div> : null}
      <TrialCard id={t.id} fit={fit as never} head={false} />
      {more.length ? <div className="trials-also">Also: {more.map((r) => `${ratioWords(r)}${r.of ? ` for ${lcFirst(r.of)}` : ''}`).join(' · ')}</div> : null}
      <div className="trials-kicker">This patient against its entry rules</div>
      <div className="trials-rules" role="list" aria-label="Entry rules against this patient">{kids}</div>
      <ModelLine t={t} c={c} />
      {t.bav?.length ? (
        <div className="trials-bav">
          {bavenoLines(t, c.facts, c.bleeding).map((b) => <div key={b.k}><b>Baveno VIII {b.k}. </b>{b.text}{b.today ? <span className="trials-today"> {b.today}</span> : null}</div>)}
        </div>
      ) : null}
      <div className="trials-src">{sourceLine(t)}</div>
    </div>
  );
}

/** The patient's facts as figures (mock 12): four to a row, the name over its number and its rating word in its colour; a phone's sheet turns each over, under a "This patient" line. */
function Figures({ cols }: { cols: [Figure[], Figure[]] }) {
  return (
    <div className="trials-figs" aria-label="This patient">
      <div className="trials-this" aria-hidden="true">This patient</div>
      {cols.map((c, i) => (
        <dl key={i} className="trials-col">
          {c.map((r) => (
            <div key={r.name} className="trials-fig">
              <dt>{r.name}</dt>
              <dd data-quiet={r.quiet ? '' : undefined} data-sev={r.sev || undefined}><b>{r.value}</b>{r.unit ? <small>{r.unit}</small> : null}{r.word ? <em data-sev={r.sev}>{r.word}</em> : null}</dd>
            </div>
          ))}
        </dl>
      ))}
    </div>
  );
}

/** What the pane prints and sorts by, as a string: a change to any of it draws the pane again. */
export function trialsKey(f: EngineFrame | null): string {
  const m = (f?.metrics ?? null) as Record<string, any> | null;
  if (!m) return '';
  const vx = m.varix, a = m.ascites;
  return [tenthOf(m.hvpg), tenthOf(m.ppg), tenthOf(m.map), tenthOf(m.hr), m.bleeding ? 1 : 0, vx?.present ? 1 : 0, vx?.grade?.label ?? '', a?.grade ?? '', tenthOf((a?.volume ?? 0) / 1000)].join(',');
}

export function TrialsPane() {
  // (the pane reads again when anything it prints or sorts by changes: the gradients, the varices, the ascites, the vitals, a bleed, the patient's settings; bug hunt S-2)
  useShownKey(trialsKey);
  useParamsTick((s) => s.tick);
  const presetId = useEngine((s) => s.presetId);
  // (the view is held while the tab is away, tests/views.ts: the pane unmounts when another tab is picked; a slide's own card keeps its own)
  const host = usePaneHost();
  const [mode, setMode] = useView<'list' | 'forest'>('trials', 'list', ['list', 'forest'], host.slide);
  const [openId, setOpenId] = useState<string | null>(null);
  const [folds, setFolds] = useState<Record<FoldKey, boolean>>({ also: false, no: false, unknown: false });
  const [chip, setChip] = useState<string | null>(null);
  const m = (latest.frame?.metrics ?? null) as Record<string, unknown> | null;
  const params = patient.params;
  const facts = useMemo(() => patientFacts(m, params), [m, params]);
  const sections: Sections = useMemo(() => {
    const preset = (PRESETS as { id: string; facts?: { decompensated?: boolean } }[]).find((x) => x.id === presetId);
    return closestOf(sortTrials(TRIAL_IDS, m, params, facts, historyOf(preset?.facts)));
  }, [m, params, facts, presetId]);
  const chips = useMemo(() => chipsOf(sections.no), [sections.no]);
  const ctx: Ctx = { facts, bleeding: !!m?.bleeding, params, presetId: presetId ?? '', live: { ppg: m?.ppg as number | undefined, map: m?.map as number | undefined, hr: m?.hr as number | undefined } };
  const toggle = (k: FoldKey) => { setFolds((f) => ({ ...f, [k]: !f[k] })); if (k === 'no') setChip(null); };
  const nearIds = sections.closest.map((p) => p.t.id);
  return (
    <div className="instrument-view trials-view" data-pane="trials" data-mode={mode}>
      {/* the head: the pane's two views as the one raised control */}
      <Seg<'list' | 'forest'> className="inst-seg" label="Trials view" value={mode} onChange={setMode} options={[{ value: 'list', label: 'List' }, { value: 'forest', label: 'Forest' }]} />
      <Figures cols={figuresOf(facts, m)} />
      <div className="trials-body">
      {/* (List and Forest cross by a fade: surface/ViewSwap.tsx, review A8-04) */}
      <ViewSwap view={mode}>{mode === 'forest' ? (
        <div className="trials-forest"><ForestCard ids={TRIAL_IDS} highlight={nearIds} selected={openId} onSelect={(id) => { setOpenId(id); setMode('list'); }} /></div>
      ) : (
        <div className="trials-list">
          {SECTIONS.map(([k, label]) => {
            const items = sections[k as keyof Sections];
            const shown = k === 'no' && chip ? items.filter((p) => chips.find((c) => c.key === chip)?.ids.includes(p.t.id)) : items;
            // (the fit meter stands on every row the trials are ranked by: the closest and the also-possible ones, which say how many key rules they meet)
            const rowsOf = (hero: boolean) => shown.flatMap((p) => [
              <TrialRow key={p.t.id} p={p} hero={hero} metered={hero || k === 'also'} open={openId === p.t.id} onOpen={() => setOpenId(openId === p.t.id ? null : p.t.id)} />,
              ...(openId === p.t.id ? [<Open key={`x:${p.t.id}`} p={p} c={ctx} />] : []),
            ]);
            if (k === 'closest') {
              return (
                <section key={k} className="trials-sec" data-sec={k}>
                  <div className="trials-cap" role="heading" aria-level={3}>{label}</div>
                  {!items.length ? <div className="trials-none">No trial&rsquo;s key rules are met by this patient yet.</div> : null}
                  <div className="trials-items" id={`trials-items-${k}`}>{rowsOf(true)}</div>
                </section>
              );
            }
            if (!items.length) return null;
            const fold = folds[k as FoldKey];
            return (
              <section key={k} className="trials-sec" data-sec={k}>
                <Row className="trials-fold" name={label} end={{ kind: 'value', text: items.length, chevron: true }} expanded={fold} controls={`trials-items-${k}`} onClick={() => toggle(k as FoldKey)} />
                <Fold className="trials-fb" open={fold}>
                  {k === 'no' ? (
                    <Choice className="trials-chips" itemClass="trials-need" label="What these trials need" value={chip}
                      items={chips.map((c) => ({ id: c.key, words: `${c.label} ${c.ids.length}`, more: null }))}
                      onPick={(k) => setChip(chip === k ? null : k)} />
                  ) : null}
                  <div className="trials-items" id={`trials-items-${k}`}>{rowsOf(false)}</div>
                </Fold>
              </section>
            );
          })}
          {Object.keys(TRIALS).length === 0 && <p className="trials-none">No trials.</p>}
        </div>
      )}</ViewSwap>
      </div>
    </div>
  );
}
