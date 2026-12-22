// Search (Ctrl or Cmd K, "/", or the top bar's Search): the palette, answer first (owner's pick B, 21 Dec; docs/approved/search.md). The top row says what Enter will do,
// the rest stand under their kind, named once; on a wide screen a pane beside the list says more about the chosen row. ↑ ↓ choose, Enter runs, Tab finishes the name, Esc closes.
// A size-l dialog of the dialog shell (surface/Dialog.tsx; owner, 27 Nov): the shell centres it, makes it a sheet that rests on the keyboard on a phone, fades it, and closes it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { UI } from '../strings.generated.ts';
import { useShell } from '../shell/store.ts';
import { Icon } from '../shell/icons.tsx';
import { startTalk } from '../shell/talk.ts';
import { find, rowsOf, groupOf, telling, GROUP_NAME, type Row, type Hit, type Command } from './match.ts';
import type { SlideIndex } from './rank.ts';
import { said } from './say.ts';
import { buildCommands } from './commands.ts';
import { readMetric } from '../tests/dock/layout-snap.ts';
import { restPass, cancelRest } from '../tests/dock/rest-pass.ts';
import { Dialog } from '../surface/Dialog.tsx';
import { CloseX, Field } from '../surface/parts.tsx';
import { useSurfaceMode } from '../surface/mode.ts';
import { useLayout } from '../layout/layout-class.ts';
import type { CancelBy } from '../surface/dialog-fit.ts';
import { Control } from '../surface/Button.tsx';
import { Seg } from '../surface/Seg.tsx';
import { SrHeading, LEVEL } from '../a11y/headings.tsx';
import { currentParams } from '../action/params.ts';
import { SLIDE_COUNTS } from '../../decks/slide-counts.generated.ts';
import { rangeOf } from '../treat/palette-orders.ts';
import { recents, remember, lastQuery, TRY } from './recent.ts';

// (a press outside is recorded, so the tail of that press on Search's own opener does not open it again: store.ts closeByPress)
const cancel = (by: CancelBy) => { if (by === 'press') useShell.getState().closeByPress(); else useShell.getState().close(); };
type Slides = readonly (readonly [string, string, string, string])[];
let slidesIn: Slides | null = null;
/** The slide titles are their own chunk, read when Search first opens (the list shows the rest meanwhile). */
const loadSlides = (): Promise<Slides> => import('./slides.generated.ts').then((m) => (slidesIn = m.SLIDES));
let indexIn: SlideIndex | null = null;
/** Every slide's words, made with the build (scripts/search-index.mjs), its own chunk too: until it is in, slides are found by their titles. */
const loadIndex = (): Promise<SlideIndex> => import('virtual:search-index').then((m) => (indexIn = m.default));

const talkOf = (c: Command): { short: string; slides: number; minutes: number; summary: string; level: string } | undefined => {
  const id = (c as Command & { deck?: string }).deck;
  const d = id ? UI.decks.find((x) => x.id === id) : undefined;
  return d ? { short: d.short, slides: SLIDE_COUNTS[d.id] ?? 0, minutes: d.minutes, summary: d.summary, level: d.level } : undefined;
};
/** A few sizes to choose by weight in the pane, for an order that takes one */
const SIZES: Readonly<Record<string, readonly number[]>> = { TIPS: [6, 8, 10, 12], DIPS: [6, 8, 10, 12], Paracentesis: [2, 4, 6, 8] };
type Line = (Row | { kind: 'try'; q: string; say: string; head: string | null } | { kind: 'recent'; h: Hit; head: string | null });

export function SearchSheet() {
  const open = useShell((s) => s.sheet === 'search');
  const phone = useSurfaceMode() === 'sheet';
  const wide = useLayout() === 'wide' && !phone;
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const [more, setMore] = useState<ReadonlySet<string>>(new Set());
  const [slides, setSlides] = useState<Slides>(slidesIn ?? []);
  const [index, setIndex] = useState<SlideIndex | null>(indexIn);
  const input = useRef<HTMLInputElement>(null), listEl = useRef<HTMLDivElement>(null), hl = useRef<HTMLDivElement>(null), rowEls = useRef<(HTMLButtonElement | null)[]>([]),
    pt = useRef<[number, number]>([-1, -1]);   // (pt: a list scrolling under a still pointer sends a move at the same spot: the keyboard keeps the highlight)
  useEffect(() => { if (open && !slidesIn) void loadSlides().then(setSlides, () => undefined); }, [open]);
  useEffect(() => { if (open && !indexIn) void loadIndex().then(setIndex, () => undefined); }, [open]);
  const cmds = useMemo(() => (open ? buildCommands(startTalk, slides) : []), [open, slides]);
  const found = useMemo(() => find(cmds, q, index), [cmds, q, index]);
  const P = open ? currentParams() : null;
  // The rows: an empty field offers what you ran last and what to try; a query, its best answer and the rest by kind; nothing found, what to try.
  const hits: Line[] = useMemo(() => {
    if (!open) return [];
    if (q.trim() && found.hits.length) return rowsOf(found.hits, 3, more);
    const back = q.trim() ? [] : recents(cmds).map((h, i) => ({ kind: 'recent' as const, h, head: i === 0 ? 'Recent' : null }));
    return [...back, ...TRY.map(([tq, say], i) => ({ kind: 'try' as const, q: tq, say, head: i === 0 ? 'Try typing' : null }))];
  }, [open, q, found, more, cmds]);
  // The field takes focus in the very commit that shows the palette (owner, 20 Nov): it is the dialog's `initialFocus`,
  // focused by the shell inside the gesture (which lets a phone raise its keyboard).
  useLayoutEffect(() => { if (open) { setQ(''); setAt(0); setMore(new Set()); } }, [open]);
  useEffect(() => { setAt(0); setMore(new Set()); }, [q]);
  useEffect(() => { document.getElementById(`pal-opt-${at}`)?.scrollIntoView({ block: 'nearest' }); }, [at]);
  // The highlight (palette.js place/snapNow): ONE piece under the rows, sized once to the row it first lands on and then moved by translate and scale only (on --d-flip, .pal-glide),
  // so the arrow keys and pointer glide it with no layout work (owner, 20 Nov: "the menu doesn't highlight my choice").
  // The rows' boxes are read once per list drawn or resize, never in a key or a pointer move.
  const geom = useRef<number[][]>([]), size = useRef<[number, number]>([0, 0]), at0 = useRef(0), measuring = useRef(0), live = useRef(false);
  at0.current = at;
  const place = (glide: boolean) => {
    const el = hl.current, g = live.current ? geom.current[at0.current] : null;
    if (!el) return;
    if (!g) { el.style.opacity = '0'; return; }
    const [x, y, w, h] = g;
    if (!glide || el.style.opacity !== '1' || !size.current[0]) {
      el.classList.add('still');
      size.current = [w, h]; el.style.width = `${w}px`; el.style.height = `${h}px`;
      el.style.translate = `${x}px ${y}px`; el.style.scale = ''; el.style.opacity = '1';
      void readMetric(el, 'offsetWidth');   // the new place is drawn with no transition, then it is let go ('still' is dropped a frame later)
      el.classList.remove('still');
      return;
    }
    el.style.translate = `${x}px ${y}px`; el.style.scale = `${(w / size.current[0]).toFixed(4)} ${(h / size.current[1]).toFixed(4)}`; el.style.opacity = '1';
  };
  const measure = () => {
    measuring.current = 0;
    geom.current = hits.map((_, i) => {
      const r = rowEls.current[i];
      return r ? [readMetric(r, 'offsetLeft'), readMetric(r, 'offsetTop'), readMetric(r, 'offsetWidth'), readMetric(r, 'offsetHeight')] : [0, 0, 0, 0];
    });
    live.current = open && hits.length > 0;
    place(false);
  };
  // a new list of rows (a new query, the palette opening) and a resize measure again, in a rest pass after the commit; the highlight then lands with no glide
  useLayoutEffect(() => {
    live.current = false;
    if (!open) return;
    cancelRest(measuring.current); measuring.current = restPass(measure);
    const l = listEl.current, ro = l && typeof ResizeObserver === 'function' ? new ResizeObserver(() => { cancelRest(measuring.current); measuring.current = restPass(measure); }) : null;
    if (l) ro?.observe(l);
    return () => { ro?.disconnect(); cancelRest(measuring.current); };
  }, [open, hits]);
  // an arrow key or the pointer only moves it: a glide to the new row
  useEffect(() => { if (live.current) place(true); }, [at]);
  const run = (i: number) => {
    const r = hits[i];
    if (!r) return;
    if (r.kind === 'try') { setQ(r.q); return; }
    if (r.kind === 'more') { setMore(new Set([...more, r.group])); return; }
    remember(r.h.c, r.h.num, q);
    useShell.getState().close();
    r.h.c.run(r.h.num);
  };
  const onKey = (e: React.KeyboardEvent) => {
    // (the Enter or arrow that ends an input method's composition (Japanese, Chinese, Korean) is the input method's: it never runs a command, I-28)
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(hits.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      // (↑ in an empty field brings back the last search)
      if (!q && at === 0) { const last = lastQuery(); if (last) setQ(last); } else setAt((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') { e.preventDefault(); run(at); }
    else if (e.key === 'Tab' && !e.shiftKey) {
      // Tab finishes the chosen row's name in the field, keeping the number typed ("ti" Tab is "TIPS ")
      const r = hits[at], c = r && (r.kind === 'hit' || r.kind === 'recent') ? r.h.c : null;
      if (c && !c.time && !c.slide) { e.preventDefault(); setQ(`${c.title}${r && r.kind === 'hit' && r.h.num != null ? ` ${r.h.num}` : ''} `); }
    }
  };
  const sayOf = (h: Hit) => said(h.c, h.num, P, talkOf(h.c));
  const chosen = hits[at];
  // closing: the shell fades it (leaveMs('dialog')); the list stays as it was until it has gone
  // The palette.js markup: .pal (.pal-top: icon, field, close; .pal-list of .pal-item; .pal-side on a wide screen; .pal-foot), on the stylesheet; the shell's layer is its backdrop
  return (
    <Dialog id="search" size="l" open={open} label="Search" onCancel={cancel} initialFocus={input} className="pal">
      <SrHeading level={LEVEL.dialog}>Search</SrHeading>
      <div className="pal-top">
        <Icon n="search" className="pal-ic" />
        <Field ref={input} className="pal-input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
          placeholder={UI.search.placeholder[phone ? 0 : 1]} aria-label={UI.topbar.find((t) => t.id === 'btnPalette')!.label!}
          role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="pal-list" aria-activedescendant={hits[at] ? `pal-opt-${at}` : undefined} enterKeyHint="go" />
        <CloseX className="pal-x" label="Close search" onClose={() => cancel('x')} />
      </div>
      <div ref={listEl} className="pal-list glides" id="pal-list" role="listbox" aria-label="Results">
        <div ref={hl} className="pal-glide" aria-hidden="true" />
        {hits.length === 0 ? null : (<>
          {q.trim() && !found.hits.length ? <div className="pal-note"><b>Nothing matches “{q.trim()}”.</b>
            {' '}Search looks at treatments, vessels, patients, talks, every slide and the settings.</div> : null}
          {found.typo && q.trim() ? <div className="pal-note">No exact match for “{q.trim()}”. Showing the closest.</div> : null}
          {hits.map((r, i) => {
            const best = r.kind === 'hit' && r.best;
            const s = r.kind === 'hit' || r.kind === 'recent' ? sayOf(r.h) : null;
            const meta = r.kind === 'hit' && !best ? metaOf(r.h, talkOf(r.h.c)) : null;
            return (
              <Control key={keyOf(r)} ref={(b) => { rowEls.current[i] = b; }} id={`pal-opt-${i}`}
                type="button" tabIndex={-1} role="option" className={`pal-item${i === at ? ' on' : ''}`} aria-selected={i === at}
                data-row={best ? 'best' : r.kind} data-head={r.head ? '' : undefined}
                onPointerMove={(e) => { if (e.clientX === pt.current[0] && e.clientY === pt.current[1]) return; pt.current = [e.clientX, e.clientY]; setAt(i); }}
                onClick={() => run(i)}>
                {best ? <span className="pal-k">{GROUP_NAME[groupOf(r.h.c)]}</span> : <span className="pal-g">{r.head ?? ''}</span>}
                <span className="pal-t">{r.kind === 'more' ? moreWords(r.n, r.group) : r.kind === 'try' ? r.q
                  : s && (best || r.kind === 'recent') ? s.say : <Marked text={r.h.c.title} words={telling(found.parsed.words)} />}</span>
                {best && !phone ? <kbd className="pal-enter">Enter</kbd> : null}
                {r.kind === 'try' ? <span className="pal-m">{r.say}</span> : meta?.right ? <span className="pal-m">{meta.right}</span> : null}
                {best && s!.sub ? <span className="pal-h">{s!.sub}</span> : meta?.under ? <span className="pal-h">{meta.under}</span> : null}
              </Control>
            );
          })}
        </>)}
      </div>
      {wide ? <Side r={chosen} cmds={cmds} q={q} setQ={setQ} sayOf={sayOf} /> : null}
      <div className="pal-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>move</span><span><kbd>Enter</kbd>run</span>
        <span><kbd>Tab</kbd>finish the name</span><span><kbd>Esc</kbd>close</span></div>
    </Dialog>
  );
}

// "3 more talks", "1 more history": the kind's own noun, never the group's heading
const NOUN: Readonly<Record<string, [string, string]>> = {
  Treat: ['treatment', 'treatments'], Change: ['change', 'changes'], 'Go to': ['place', 'places'], Patient: ['patient', 'patients'], Present: ['talk', 'talks'],
  Slide: ['slide', 'slides'], History: ['history', 'histories'], Time: ['time step', 'time steps'],
  Tests: ['test', 'tests'], View: ['view', 'views'], App: ['setting', 'settings'],
};
const moreWords = (n: number, g: string) => `${n} more ${NOUN[g]?.[n === 1 ? 0 : 1] ?? (GROUP_NAME[g] ?? g).toLowerCase()}`;
const keyOf = (r: Line) => {
  if (r.kind === 'more') return `more/${r.group}`;
  if (r.kind === 'try') return `try/${r.q}`;
  return `${r.kind}/${r.h.c.group}/${r.h.c.slide ? `${r.h.c.slide.deck}/${r.h.c.slide.id}` : r.h.c.title}`;
};

/** A row's small words: a talk's length, a slide's talk and number, an order's size. */
function metaOf(h: Hit, talk: ReturnType<typeof talkOf>): { right?: string; under?: string } {
  if (h.c.slide) return { under: talk ? `${talk.short}, slide ${h.c.slide.at}` : '' };
  if (h.c.group === 'Present' && talk) return { right: `${talk.minutes} min` };
  if (h.num != null && h.c.num) return { right: `${h.num} ${h.c.num}` };
  return {};
}

/** The title with the words typed set heavier (weight only, never an underline). */
function Marked({ text, words }: { text: string; words: readonly string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`\\b(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  const parts = text.split(re);
  return <>{parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p))}</>;
}

/** The pane beside the list on a wide screen: what the chosen row is and what Enter does with it. */
type SideProps = { r: Line | undefined; cmds: readonly Command[]; q: string; setQ(q: string): void; sayOf(h: Hit): { say: string; sub: string } };
function Side({ r, cmds, q, setQ, sayOf }: SideProps) {
  let body: React.ReactNode;
  if (r && (r.kind === 'hit' || r.kind === 'recent')) {
    const c = r.h.c, s = sayOf(r.h), talk = talkOf(c), sizes = SIZES[c.title], range = rangeOf(c.title);
    const v = range && r.h.num != null ? Math.min(range[1], Math.max(range[0], r.h.num)) : r.h.num ?? range?.[2];
    body = (<>
      <div><div className="pal-sk">{GROUP_NAME[groupOf(c)]}</div>{c.slide ? null : <div className="pal-sn">{c.time ? s.say.replace(/^Move | ahead$/g, '') : c.title}</div>}</div>
      {c.slide ? <div className="pal-slide"><span className="pal-sk">{c.slide.kicker}</span><span className="pal-st">{c.title}</span></div> : null}
      <p className="pal-sp">{c.slide ? 'Enter starts the talk at this slide. The patient and the figure come with it.' : `Enter: ${s.say}.`}</p>
      {sizes && c.num ? (
        <div className="pal-sizes"><div className="pal-sk">Size</div>
          <div className="pal-sv"><Seg label={`${c.title} size`} options={sizes.map((n) => ({ value: String(n), label: String(n) }))} value={String(v)}
            onChange={(n) => setQ(`${c.title.toLowerCase()} ${n}`)} /><span className="pal-su">{c.num}</span></div>
          <div className="pal-sh">Type another number, or choose one.</div>
        </div>) : null}
      {s.sub && !c.slide && !(r.kind === 'hit' && r.best) ? <p className="pal-sh">{s.sub}</p> : null}
      {talk ? <dl className="pal-kv">
        {c.slide ? <><dt>Talk</dt><dd>{talk.short}</dd><dt>Where</dt><dd>Slide {c.slide.at} of {talk.slides}</dd></>
          : <><dt>Slides</dt><dd>{talk.slides}</dd><dt>Level</dt><dd>{talk.level === 'core' ? 'Core' : 'Advanced'}</dd></>}
        <dt>Length</dt><dd>{talk.minutes} min</dd>
      </dl> : null}
      {talk && !c.slide ? <p className="pal-sh">{talk.summary}</p> : null}
    </>);
  } else if (r && r.kind === 'more') body = <p className="pal-sp">Enter shows the {moreWords(r.n, r.group)} here.</p>;
  else if (r && r.kind === 'try') body = <><div className="pal-sk">Try typing</div><div className="pal-sn">{r.q}</div><p className="pal-sp">Enter types it for you; then Enter again {r.say}.</p></>;
  else body = null;
  const n = (g: string) => cmds.filter((c) => groupOf(c) === g && !c.time).length;
  return (
    <aside className="pal-side" aria-live="polite">
      {body ?? null}
      {!q.trim() ? <>
        <div className="pal-sk">Search reaches</div>
        <dl className="pal-kv">
          <dt>Treatments and changes</dt><dd>{n('Treat') + n('Change')}</dd><dt>Vessels and organs</dt><dd>{n('Go to')}</dd><dt>Patients</dt><dd>{n('Patient')}</dd>
          <dt>Histories</dt><dd>{n('History')}</dd><dt>Talks</dt><dd>{n('Present')}</dd><dt>Slides</dt><dd>{n('Slide')}</dd>
          <dt>Tests, views, time and settings</dt><dd>{n('Tests') + n('View') + n('Time') + n('App')}</dd>
        </dl>
        <p className="pal-sh">Type a number after a treatment for its size, or a time to move the clock. <kbd>↑</kbd> in an empty field brings back your last search.</p>
      </> : null}
    </aside>
  );
}
