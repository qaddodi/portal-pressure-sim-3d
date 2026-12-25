// The data card's tiles, on the markup (presenter-cards.js buildTiles) and so its own stylesheet (src/ui/styles): per tile the name (.pzt-k), the number and its unit
// (.pzt-vu > .pzt-v + small), the rating's word (.pzt-r), the line that says where it started (.pzt-d) and the scale bar (.pzt-bar: bands, cut-off ticks and numbers, a ring where it
// started and a dot where it is). Which tiles, their words and their numbers are tile-model.ts, from the slide's own state in the engine; this file only draws them.
// An instrument card's readings stand in its header row instead (.pz-dh > .pz-hr > .pz-hi) and its tiles card is not drawn (.pz-data.tool-only .pz-tiles is hidden).
import { tightUnit } from '../charts/fmt.ts';
import { headClass, headKind } from './head-class.ts';
import { fitLabels } from './tile-labels.ts';
import { observeThenFit } from '../layout/fit-later.ts';
import { useLayoutEffect, useMemo, useRef, type MouseEvent, type RefObject } from 'react';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { useStates } from '../../decks/hp/calc.ts';
import { useShown } from '../talk/shown-state.ts';
import { useLapse, startFpOf } from '../../decks/hp/lapse.ts';
import type { Slide } from '../../decks/schema.ts';
import { useAfter, useProc } from '../deck/procs-state.ts';
import { gatedSlide } from './proc-gate.ts';
import { liveFp, useLiveFpKey } from '../../decks/hp/figure-engine.ts';
import { useSlidePin } from '../tests/slide/pin.ts';
import { useStood } from '../live/standing.ts';
import { mergeStates } from '../charts/baked/view.ts';
import type { CopiedSlide } from '../../decks/hp/types.ts';
import { layoutOf, isShortSide } from '../layout/card-rules.ts';
import { cardTitle, titleUnits } from '../talk/tool-title.ts';
import { useUi } from '../ui-store.ts';
import { tilesAt, tileView, liveResults, type Fp, type SlideTiles, type TileView } from './tile-model.ts';
import { shownBy } from '../deck/kit/card-tiles.js';
import { Roll } from './Roll.tsx';
import { useSwapped, swapKey, swapParts } from '../surface/use-swapped.ts';
import { I } from '../shell/icons.tsx';
import { useCardZoomOn } from './card-zoom.ts';
import { Fade, fadeAttrs } from '../fade.tsx';
import { readMetric, readStyle } from '../treat/sheet-shim.ts';
import { seriesAttrs } from '../text/series-tone.ts';
import { Control } from '../surface/Button.tsx';

const slideOf = (copied: { slides: readonly object[] } | null | undefined, id: string): object | null => copied?.slides.find((x) => (x as { id?: string }).id === id) ?? null;
/** A slide's tiles from its state: the slide's own (the last one before it that changed the patient), the state its change counts from, and the page's phone-ness. */
export function useSlideTiles(deckId: string, slideId: string): (SlideTiles & { live?: boolean }) | null {
  // (the baked states count as in: the words card has always read them, and a tile that waited for the live chain showed "—" under words that already had the number, audit f9a5d2e0, tips-complete 10 and two-lesions 9)
  const liveResults_ = useStates((s) => s.results[deckId]);
  const merged = useMemo(() => mergeStates(deckId, liveResults_) as typeof liveResults_, [deckId, liveResults_]);
  // (the state the slide stands at: a pressed control's, else its own: the tiles move with the words and the figure, shown-state.ts)
  const results = useShown(deckId, merged) as typeof liveResults_;
  const vp = useUi((s) => s.vp);
  const copied = copiedOf(deckId);
  // while the slide's days run the tiles stand where they begin and then climb with them (playLapse: every poll `dataTo(liveFp(fr))`, but "only once a day has run: before that the live
  // figure is at the bedside, its numbers swinging with each beat, while the card already shows the settled start"); when the days are done they ease to the slide's own end (the counter's `done`)
  const lap = useLapse((s) => (s.key === `${deckId}/${slideId}` && !s.done ? (s.d >= 1 ? s.d : 0) : -1));
  // a procedure graph's slide, once its procedure is done: the tiles read the state the procedure leaves, the graph's own end (proc-after.ts),
  // not the state the slide opened on (Tips-complete 13: PPG 18.5 and liver flow 61% over a graph ending at 10.2 and 32%)
  const afterFp = useAfter((a) => (a.key === `${deckId}/${slideId}` ? a.fp : null)), procDone = useProc((p) => p.key === `${deckId}/${slideId}` && p.phase === 'done');
  const after = procDone && afterFp && gatedSlide(slideOf(copied, slideId) as Slide | null, slideOf(copied, slideId)) ? afterFp : null;
  // while a control plays the live model away from this slide's state with no state of its own to show (a held strain, a slider mid-drag: ui/talk/slide-live.ts),
  // the tiles follow it as the figure does; the card is drawn again only when a number it can show moves
  // (Portal day 7: the strain raised the figure, the tiles stood at 17.7; bug hunt S-1: the same mid-drag on 19 slider slides)
  const strained = useSlidePin((p) => p.live === `${deckId}/${slideId}`);
  const liveKey = useLiveFpKey(strained);
  return useStood(useMemo(() => {
    if (!copied) return null;
    const lay = layoutOf(vp.w, vp.h), slides = copied.slides as CopiedSlide[], i = slides.findIndex((x) => x.id === slideId);
    const fp = after ? after : liveKey ? liveFp() : lap > 0 ? liveFp() : lap === 0 ? (startFpOf(results, i, !!slides[i]?.preset) as Fp | null) : null;
    const live = fp ? liveResults(results, i, fp) : null;
    const t = tilesAt(slides, (live ?? results) as never, i, lay === 'stack' || lay === 'tab');
    return t && live ? { ...t, live: true } : t;
  }, [copied, results, slideId, vp.w, vp.h, lap, after, liveKey]));
}

/** The card's header (.pz-dh): its title, and an instrument card's readings beside it. The title is the cardTitle (presenter-question.js): the slide's own `dataTitle`, else its instrument's
 *  (ui/talk/tool-title.ts), else "The patient" for a tiles card with no instrument; a phone, or a phone held sideways, takes the short form of a long one. A unit in it keeps its own case (.pz-unit). */
export function TilesHead({ deckId, slideId, onZoom }: { deckId: string; slideId: string; /** the corner zoom button */ onZoom?: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const t = useSlideTiles(deckId, slideId);
  const zoomed = useCardZoomOn();
  const vp = useUi((s) => s.vp);
  const copied = copiedOf(deckId)?.slides.find((s) => s.id === slideId);
  const row = useRef<HTMLDivElement>(null);
  const lay = layoutOf(vp.w, vp.h), title = copied ? cardTitle(copied, lay === 'stack' || lay === 'tab' || isShortSide(vp.w, vp.h)) : '';
  const heads = t?.toolOnly ? t.tiles.filter((x) => t.head.includes(x.k)) : [];
  // (The Doppler card has no title (28 Nov, Mohammad: "doesn't need a title, just maximize the monitor area"): the heading stays in the page for a screen reader but leaves the flow,
  //  `.pz-dh.dt-off`, and the monitor is as much taller as the header row was deeper with it (`--dh-freed` on the card, written before the first paint: the card keeps its size).)
  const noTitle = (copied?.tool as { kind?: string } | undefined)?.kind === 'doppler';
  useLayoutEffect(() => {
    const el = row.current, card = el?.closest<HTMLElement>('.pz-data');
    if (!el || !card || !noTitle) return;
    const write = () => {
      // the row as it stood with its title, then as it stands without it (both read in one go, nothing painted between)
      const gap = parseFloat(readStyle(el.parentElement ?? el).rowGap) || 0;
      el.classList.remove('dt-off');
      const withT = readMetric(el, 'offsetHeight') + gap;
      el.classList.add('dt-off');
      const without = heads.length ? readMetric(el, 'offsetHeight') + gap : 0;
      const n = Math.max(0, Math.round(withT - without));
      card.style.setProperty('--dh-freed', `${n}px`);
    };
    write();
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (alive) write(); });
    return () => { alive = false; card.style.removeProperty('--dh-freed'); };
  }, [noTitle, title, heads.length, vp.w, vp.h]);
  // The readings the chart calls out itself are not in the header (card-tiles.js shownBy), and the chart takes the row they stood in: a curve's header is measured once with them
  // (a hidden probe, named and sized as they were) and without, and the difference is `--dh-freed` on the card, which the chart adds to the height it wants, so the card keeps its size (3 Dec 2026).
  const gone = useMemo(() => {
    const sl = copied as { tool?: { kind?: string }; tiles?: string[] } | undefined;
    if (sl?.tool?.kind !== 'curve') return [];
    const out = shownBy(sl) as string[];
    return (sl.tiles ?? []).filter((k) => out.includes(k)).map((k) => tileView(k, {} as Fp));
  }, [copied]);
  useLayoutEffect(() => {
    const el = row.current, card = el?.closest<HTMLElement>('.pz-data'), hr = el?.querySelector<HTMLElement>('.pz-hr');
    if (!el || !card || !hr || !gone.length) return;
    const probes = [...hr.querySelectorAll<HTMLElement>('.pz-probe')];
    const write = () => {
      hr.dataset.probe = '1';
      hr.dataset.n = String(heads.length + probes.length);
      const withR = readMetric(el, 'offsetHeight');
      delete hr.dataset.probe;
      hr.dataset.n = String(heads.length);
      const n = Math.max(0, Math.round(withR - readMetric(el, 'offsetHeight')));
      card.style.setProperty('--dh-freed', `${n}px`);
    };
    write();
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (alive) write(); });
    return () => { alive = false; card.style.removeProperty('--dh-freed'); };
  }, [gone, heads.length, title, vp.w, vp.h]);
  if (!copied) return null;
  // (The Gut to Heart card has no title: the chart's own zone words say it (24 Nov, Mohammad: "GUT TO HEART title can drop"). The heading stays in the page for a screen reader but leaves the flow, and the chart
  //  takes the height it held: ProfileCard measures it, `.pz-dh.off`.)
  return (
    <div ref={row} className={headClass(headKind(copied.tool as { kind?: string; range?: string } | undefined), heads.length)}>
      <span>{titleUnits(title).map((p, i) => (i % 2 ? <span key={i} className="pz-unit">{p}</span> : p))}</span>
      <span className="pz-hr" data-n={heads.length}>
        {heads.map((x) => (
          <span key={x.k} className={headItemClass(x)} data-rate={x.rate} data-measured={['hvpg', 'hvpgFall', 'ppg'].includes(x.k) ? '' : undefined}>
            <span className="pz-hk">{x.head.name}</span><b {...seriesAttrs(x.k)}><Roll text={x.head.text} still={t?.live} at={x.k} /></b><Fade as="small" on={!!x.head.unit}>{x.head.unit}</Fade>
          </span>
        ))}
        {gone.map((x) => (
          <span key={x.k} className="pz-hi pz-probe" aria-hidden="true"><span className="pz-hk">{x.head.name}</span><b>00.0</b><small>{x.head.unit}</small></span>
        ))}
      </span>
      {onZoom && <Control className="pz-zbtn" aria-label={zoomed ? 'Shrink this card' : 'Enlarge this card'} aria-expanded={zoomed}
        title={zoomed ? 'Shrink' : 'Enlarge'} onClick={onZoom}><I n="enlarge" /><I n="shrink" /></Control>}
    </div>
  );
}

/** A header reading's classes: the key one, and a unit that hugs its number ("64%", as the words and the tiles write it: fmt.ts tightUnit). */
const headItemClass = (x: { key?: boolean; head: { unit: string } }) => `pz-hi${x.key ? ' key' : ''}${tightUnit(x.head.unit) ? ' pct' : ''}`;

export function Tile({ t, live }: { t: TileView; live?: boolean }) {
  const b = t.bar;
  // (the rating word and its colour change together under one fade, never in a frame: the word's own data-rate, not the tile's, colours it; surface/use-swapped.ts)
  const wordRef = useRef<HTMLSpanElement>(null);
  const [rate, word] = swapParts(useSwapped(swapKey(t.rate, t.word), wordRef, false));
  return (
    <div className={`pz-tile${b ? ' scaled' : ''}${t.key ? ' key' : ''}`} data-rate={t.rate} data-was-on={b && b.was != null ? '' : undefined}>
      <span className="pzt-k" data-s={t.short ?? undefined}>{t.name}</span>
      <span className={`pzt-vu${t.pct ? ' pct' : ''}`}><span className="pzt-v" {...seriesAttrs(t.k)}>
        <Roll text={t.text} still={live} at={t.k} />
      </span><Fade as="small" on={!!t.unit}>{t.unit}</Fade></span>
      <span ref={wordRef} className="pzt-r" data-rate={rate}>{word}</span>
      <span className="pzt-d">{t.delta}</span>
      <span className={`pzt-bar${b ? '' : ' empty'}`} aria-hidden="true">
        <span className="pzb-track">
          <span className="pzb-zs">{b?.zones.map((z, i) => <i key={i} className="pzb-z" data-rate={z.rate} style={{ left: `${z.left}%`, width: `${z.width}%` }} />)}</span>
          {b?.ticks.map((x, i) => <i key={i} className="pzb-t" style={{ left: `${x}%` }} />)}
          {b && <i className="pzb-link" {...fadeAttrs(b.was != null)} style={b.was == null || b.now == null ? undefined : { translate: `${Math.min(b.now, b.was)}% 0`, scale: `${(Math.abs(b.now - b.was) / 100).toFixed(4)} 1` }} />}
          {b && <i className="pzb-was" {...fadeAttrs(b.was != null)} style={{ translate: `clamp(4.5px, ${b.was ?? 0}%, calc(100% - 4.5px)) 0` }} />}
          {b && <i className="pzb-now" {...fadeAttrs(b.now != null)} style={{ translate: `clamp(6px, ${b.now ?? 0}%, calc(100% - 6px)) 0` }} />}
        </span>
        {b?.labels.map((l, i) => <span key={i} className="pzb-l" style={{ left: `${l.left}%` }}>{l.text}</span>)}
      </span>
    </div>
  );
}

/** The card fit that is a decision of layout, not of the numbers (presenter-zoom.js fitCards): a name wider than its tile takes its short form, then wraps; a scale bar's cut-off
 *  numbers stay inside it, and where two would come within 8 px of each other it shows none; a row whose bars show no number keeps no row for them. Read once, written once. */
export function useTileFit(row: RefObject<HTMLDivElement | null>, sig: string) {
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const fit = () => {
      const names = [...el.querySelectorAll<HTMLElement>('.pzt-k')];
      const room = (k: HTMLElement) => { const t = k.parentElement!, cs = getComputedStyle(t); return t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); };
      names.forEach((k) => k.classList.remove('wrap', 'short'));
      names.filter((k) => k.dataset.s).forEach((k) => { const r = room(k); if (r > 0 && k.scrollWidth > r + 0.5) k.classList.add('short'); });
      names.forEach((k) => { const r = room(k); if (r > 0 && k.scrollWidth > r + 0.5) k.classList.add('wrap'); });
      const bars = [...el.querySelectorAll<HTMLElement>('.pzt-bar')].map((bar) => ({ bar, ls: [...bar.querySelectorAll<HTMLElement>('.pzb-l')] }));
      bars.forEach(({ ls }) => ls.forEach((l) => l.classList.remove('lo', 'hi', 'off')));
      // lint-ok layout-read: one pass at a slide's change, as before; a second only where a cut-off would be lost
      const measure = () => bars.map((b) => ({ B: b.bar.getBoundingClientRect(), rs: b.ls.map((l) => l.getBoundingClientRect()) }));
      const lost = (bs: ReturnType<typeof measure>) => bs.reduce((n, { B, rs }) => n + (B.width ? fitLabels(B, rs).filter((f, i) => f.off && rs[i]!.width > 0).length : 0), 0);
      // (on a lecture-room screen the row's cut-offs keep the laptop's size where a grown one would be left out: type.md)
      el.classList.remove('pzb-plain');
      let boxes = measure();
      if (lost(boxes)) {
        el.classList.add('pzb-plain');
        const small = measure();
        if (lost(small) < lost(boxes)) boxes = small; else el.classList.remove('pzb-plain');
      }
      let anyShown = false, measured = true;
      bars.forEach(({ ls }, n) => {
        const { B, rs } = boxes[n]!;
        if (!B.width) { measured = false; return; }
        const fits = fitLabels(B, rs);
        ls.forEach((l, i) => { const f = fits[i]!; if (f.lean) l.classList.add(f.lean); if (f.off) l.classList.add('off'); });
        if (fits.some((f, i) => rs[i]!.width > 0 && !f.off)) anyShown = true;
      });
      if (measured && bars.length) el.classList.toggle('pzb-nonum', !anyShown);
    };
    fit();
    // the fonts arriving change what a name measures even when the row's own box stays as it was (the observer is silent then): judged again at once, before the card is let in on this height (24 Nov)
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (alive) fit(); });
    const off = observeThenFit([el], fit);
    return () => { alive = false; off(); };   // (the pass writes `pzb-nonum` on the row it observes: never inside the observer's own delivery)
  }, [row, sig]);
}

/** The tiles of a slide that has them and no instrument (an instrument card's readings are its header's: TilesHead). */
export function TilesCard({ deckId, slideId }: { deckId: string; slideId: string }) {
  const t = useSlideTiles(deckId, slideId);
  const row = useRef<HTMLDivElement>(null);
  useTileFit(row, t ? t.tiles.map((x) => `${x.k}${x.text}`).join('|') : '');
  if (!t || t.toolOnly) return null;
  return (
    <div className="pz-tiles" ref={row} data-n={t.tiles.length} data-keys={t.keys.join()}>
      {t.tiles.map((x) => <Tile key={x.k} t={x} live={t.live} />)}
    </div>
  );
}
