// The label layer: the figure's station pills, their leaders, the catheter's reading cards and the colour key, drawn as DOM over the canvas
// and moved by the clock. React builds the skeleton once; the clock's `tags` phase writes transform and opacity straight on the elements
// (never through React state). The decisions (what is shown, where, when) are in controller.ts, the solver, the fader.
import { writeSize } from './room-size.ts';
import { labelsShareMs, placementPass } from './ride.ts';
import { makeMeasure } from './measure.ts';
import { ANATOMY_OWN_WALLS, onFigureWalls } from './figure-walls.ts';
import { onFontsArrive } from '../../shared/fonts-arrive.ts';
import { figurePending } from '../../shared/figure-pending.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reduced } from '../../shared/a11y/motion.ts';
import { D_SMALL } from '../../shared/motion.ts';
import { nextItems, settleItems, startItems, type KeyItem, type KeyItems } from './key-items.ts';
import './labels.css';
import { clock, DOM } from '../../clock/frame.ts';
import { whenQuiet } from '../../clock/idle.ts';
import { solverWarmer } from './solver-warm.ts';
import { latest, patient, shownParams, indexOf, figureMetricsOf } from '../../engine/index.ts';
import { flowReversed } from '../lenses/vel-normal.js';
import { NODES } from '../../engine/hales/portal/topology.js';
import { FIGURE_EDGES } from '../../engine/vessel-data.ts';
import { useLookId } from '../../looks/use-look.ts';
import { figureTopNow } from '../../ui/layout/figure-top.ts';
import { useUi, talkRects } from '../../ui/ui-store.ts';
import { useTestsRoom } from '../../ui/tests/room.ts';
import { labelView, placeBlockers } from './room.ts';
import { cel, sceneApi, usePick } from '../api.ts';
import { scopeClaims } from './scope-claims.ts';
import { vesselLines } from './vessel-lines.ts';
import { chromeClaims } from './chrome-claims.ts';
import { probeClaims } from './probe-claims.ts';
import { dueRooms } from './due-rooms.ts';
import { creditClaim } from './credit-claim.ts';
import { rectToBox, type Box } from './geometry.ts';
import { labelsProgress, labelsShown } from '../../boot/ready.ts';
import { LabelController, type Draw, type LabelDeps, GHOST } from './controller.ts';
import { lobuleLines } from './lobule-lines.ts';
import { baselineAt, linesOf, lookVars, nameAbove, typeVars } from './type.ts';
import { keyGlassLayer, keyVars, ruledEnds, keyFormOf, keyWidthLimit, keyFoot, scaleRows, swatchGrid, unitOwnLine, placeKey } from './key-dock.ts';
import { useRecording } from '../../ui/capture/record-model.ts';
// lint-ok scene-imports-ui: the planner's pure screen geometry, as before
import { pillExtra, wordsOnTop } from '../../ui/layout/plan.ts';
import { STATIONS, TIE_STATION } from './stations.ts';
import { isGraft } from '../../shared/graft.ts';
import { STREAM_STATIONS, streamsOf, type Stream } from './streams.ts';
import { notesNames } from './notes-names.ts';
import { STENT_STATIONS, decodeGeo, geoPx, geoGapPx, geoLineSize } from './stent-labels.ts';
import { stentReads } from './stent-reads.ts';
import { bindLabelHits, labelNodeAt } from './hit.ts';
import { useSelection } from '../../ui/action/selection.ts';
import { stationP, refStationP } from '../../ui/action/read.ts';
import { settledFrame } from './settled.ts';
import { buildCath } from './cath-dom.ts';
import { ClampMarks } from './clamp-marks.ts';
import { WaistBrackets } from './waist-bracket.ts';
import { buildProbeLabels } from './probe-labels-dom.ts';
import { addLabelBox, beginLabelBoxes } from './probe-boxes.ts';
import { cathVars, cathLook } from './cath.ts';
import { KEY_LENSES, keyModel, keyNameShown } from './key.ts';
import { linkLabelsToDeck } from './deck-link.ts';
import { useLabels, useFigure } from './store.ts';
import { FigureCards } from './figure-cards.ts';
import { toneCss } from '../../ui/deck/figure-plan.ts';
import { VesselWalk } from './VesselWalk.tsx';
import { Vector3 } from 'three';
import { presenceOf, type PresenceFrame } from '../vessels/network.ts';
import { PLATE_BOUNDS, FIGURE_Z } from '../anatomy/placeholder.ts';
import { showNumber, restyle, writeTone, writeTint } from './roll.ts';
import { StationExtras, NO_EXTRAS, type ReadEnv } from './readings.ts';
import { EarlierReads, earlierFp } from './earlier.ts';
import { useLens } from '../lenses/store.ts';
import { useCompare } from '../../ui/compare/store.ts';
import { useBlood } from '../blood/options.ts';
import { useShell } from '../../ui/shell/store.ts';
import { NETWORK_BY_ID } from '../vessels/network.ts';
import { OSTIUM_U } from '../procedures/ostium.ts';
import { splitHalves, splitTwinScene, useSplitUi } from '../twin/split.ts';

// the figure's top and bottom (the plate's own bounds), projected to tell how big it stands now (controller.ts FIG_MIN_H)
const plateTop = new Vector3((PLATE_BOUNDS.x0 + PLATE_BOUNDS.x1) / 2, PLATE_BOUNDS.y1, FIGURE_Z), plateBottom = new Vector3((PLATE_BOUNDS.x0 + PLATE_BOUNDS.x1) / 2, PLATE_BOUNDS.y0, FIGURE_Z);
const plateA = { x: 0, y: 0 }, plateB = { x: 0, y: 0 };

/** A box kept to one half of the split orbit's room (across only), or as it is when no twin stands. */
function inHalf(b: Box, side: 'twin' | 'main'): Box {
  const h = splitHalves();
  return h ? { x0: Math.max(b.x0, h[side].x0), y0: b.y0, x1: Math.min(b.x1, h[side].x1), y1: b.y1 } : b;
}

const NODE_AT = new Map<string, number>((NODES as unknown as { id: string }[] | [string][]).map((n, i) => [Array.isArray(n) ? n[0] : (n as { id: string }).id, i]));

/** The stations either side of a narrowed vessel (the findings name them). */
function stenosedNodes(): string[] {
  const sten = (shownParams() as { stenosis?: Record<string, number> } | null)?.stenosis;
  const out: string[] = [];
  if (!sten) return out;
  for (const id of Object.keys(sten)) {
    const e = sten[id]! > 0 ? FIGURE_EDGES.find((x) => x.id === id) : null;
    if (e) out.push(e.from, e.to);
  }
  return out;
}

export { makeMeasure };

interface Rec {
  root: HTMLElement;
  lead?: HTMLElement;
  anchor?: HTMLElement;
  shown: boolean;
  tx: string; op: string;
  form: number; plain?: boolean;
  word?: string;
  size: string;
  value: string;
  name?: HTMLElement;
  cur?: HTMLElement;
  rolling?: HTMLElement | null;
  leadTx: string; anchorTx: string;
  /** what the printed notes read off this label (notesTags): its anchor from the box's corner, and its reading whole */
  notes?: string;
  rev?: boolean;
  tone?: string;
  unit?: HTMLElement; delta?: HTMLElement; alert?: HTMLElement;
  /** the words written after the number, so a frame writes them only when they change */
  say: string;
  deltaUp?: boolean;
  /** a stent's own label: the box its lines are written in, and the words they were written from */
  geo?: HTMLElement; geoWord?: string;
  vtint?: string; gate?: boolean;
}

export function LabelLayer() {
  const layer = useRef<HTMLDivElement>(null);
  const probeLayer = useRef<HTMLDivElement>(null);
  const keyHost = useRef<HTMLDivElement>(null);
  const keyLayer = useRef<HTMLDivElement | null>(null);
  // (the key glass's clip and glide are written on this layer, key-dock.ts keyGlassLayer)
  const keyLayerAt = useCallback((el: HTMLDivElement | null) => { keyLayer.current = el; keyGlassLayer(el); }, []);
  const key = useLabels((s) => s.key);
  const lookId = useLookId();
  const lookRef = useRef(lookId); lookRef.current = lookId;
  const applyTypeRef = useRef<() => void>(() => {});
  useEffect(() => { applyTypeRef.current(); }, [lookId]);
  // (the glass reaches the key that is drawn: a new lens clears the old key's box until the new one is drawn, so the glass never keeps the old width round a key that has faded)
  useEffect(() => { useLabels.getState().set({ keyBox: null }); }, [key]);
  const model = useMemo(() => keyModel(key, lookId), [key, lookId]);
  // The key never pops: one that goes (no key, or another lens) stays drawn while the layer eases its pill out (the controller's alpha), and a lens that follows another fades in over the old one fading out.
  const keyItems = useKeyBlend(model);
  const vpNow = useUi((s) => s.vp);

  // a lens key can be asked for by the address while the lenses are not built yet: ?key=velocity
  useEffect(() => {
    const k = new URLSearchParams(location.search).get('key');
    if (k && KEY_LENSES.includes(k)) useLabels.getState().set({ key: k });
  }, []);

  useEffect(() => {
    const root = layer.current!, probeRoot = probeLayer.current!;
    const ui = useUi;
    const readings = new StationExtras(), earlier = new EarlierReads();
    const streamWas = new Map<string, Stream[]>();
    const stentView = stentReads(() => lookRef.current);
    const measure = makeMeasure();
    // (one share of the frame for both figures' placements: each frame's tags phase opens it, and each controller is given what is left of it when it runs: ride.ts LABELS_SHARE_MS)
    let shareEnd = 0, figTop: number | null = ui.getState().boxes.data?.y ?? null;   // (figTop: the instrument card's top, or where its glide is taking the figure's foot)
    // (real time: the share is the labels' COST in a frame; on page time it shrank with the clock's speed, a snapshot's 200x left the solver microseconds a frame and its names moving 20 s)
    const shareLeft = (): number => Math.max(0, shareEnd - clock.nowReal());
    const deps: LabelDeps = {
      now: () => clock.now(),
      // (a placement runs a few ms a frame, as the Lobule's and the Circuit's captions do: whole, it held an iPhone frame for 98 to 115 ms in the Lobule dive, 3 Dec)
      get solveBudgetMs() { return shareLeft(); },
      project: (p, out) => sceneApi.project(p, out),
      cameraMoving: () => sceneApi.cameraMoving,
      // (the split orbit stands two figures in the free room: the page's names keep to the right half, the twin's to the left, so neither figure's names stand over the other: inHalf)
      free: () => inHalf(rectToBox(ui.getState().boxes.free), 'main'),
      view: () => inHalf(labelView(ui.getState().vp, figureTopNow(), useTestsRoom.getState().place), 'main'),
      blockers: () => [
        ...talkRects(ui.getState().boxes).map(rectToBox), ...placeBlockers(useTestsRoom.getState().place), ...figCards.boxes,
        ...creditClaim.boxes, ...chromeClaims.boxes,
      ],
      // (the probe's gate and the scope's ring stand ON the vessel they read: a room its name stands outside of, with its leader reaching in to its dot, never a wall round the dot that
      // drops the name; Variceal bleed 15 and 16, the varices under the ring had no name on the Mac, capture 94f3447 item 11)
      claims: () => [...probeClaims.boxes, ...scopeClaims.boxes],
      roomsDue: () => dueRooms.waits(clock.now()),
      leads: () => figCards.leads,
      measure,
      drawn: (v) => { const f = latest.frame; return f ? presenceOf(v as never, f as unknown as PresenceFrame, { collaterals: false }) === 'shown' : v.kind !== 'collateral' && v.kind !== 'shunt'; },
      figureH: () => { const a = sceneApi.project(plateTop, plateA), b = sceneApi.project(plateBottom, plateB); return Math.abs(b.y - a.y); },
      vp: () => ui.getState().vp,
      words: () => ui.getState().boxes.words,
      keyFoot: () => keyFoot(ui.getState().vp, figTop),
      barMore: () => pillExtra(ui.getState().vp, useRecording.getState().phase === 'recording') + ui.getState().figureGrow,
      reversed: (edge) => { const f = latest.frame, ref = patient.reference; if (!f) return false; const k = indexOf(edge); return flowReversed(f.Qf[k] ?? 0, ref ? (ref.Q[k] ?? 0) : 0); },
      pressure: (node) => { const f = settledFrame(latest.frame), i = NODE_AT.get(node); return f && i !== undefined ? (stationP(f, node, f.Pf) ?? null) : null; },   // (the bottom bar's number where it has one, else the shown node pressure: a label, a card and the bar never disagree)
      reading: (k) => ui.getState().readings[k] ?? null,
      zoom: () => cel.rig.handZoom,
      hand: () => cel.rig.handView,
      level: () => useShell.getState().figure.labelLevel,
      chips: () => useBlood.getState().chips,
      stenosed: () => stenosedNodes(),
      stents: () => stentView,
      surgery: () => ({ graft: isGraft(shownParams()), tie: shownParams()?.splenicRx === 3 }),
      extras: (node, P, flags) => {
        // (the slide's own pressures and flows while the model rests on it: settled.ts)
        const f = settledFrame(latest.frame);
        if (!f) return NO_EXTRAS;
        const cmp = useCompare.getState(), lens = cmp.snap && cmp.view === 'D' ? 'delta' : useLens.getState().lens;
        const ref = patient.reference;
        // (a station's change counts from the healthy patient's number of the same kind as the one it prints: ui/action/read.ts refStationP)
        const refStation = !cmp.snap && cel.lens.refIsHealthy ? (id: string) => refStationP(ref, id) : null;
        const env: ReadEnv = {
          f: f as never, healthy: ref ? { Q: ref.Q } : null, refP: cel.lens.sinceReference, refStation, lens, key: useLabels.getState().key,
          cmp: !!cmp.snap, before: !cel.lens.refIsHealthy, presenting: flags.presenting, selected: flags.selected, lit: flags.lit,
          veinShown: (edge) => { const v = NETWORK_BY_ID.get(edge); return !!v && v.tone !== 'artery' && deps.drawn!(v as never); }, params: shownParams(),
        };
        const ex = readings.read(node, P, env);
        // (the printed notes keep their own figures: a page has the earlier figure beside the new one. One reference a figure: no "vs healthy" where the slide counts from an earlier one)
        if (notesNames.on || !earlierFp()) return ex;
        const was = earlier.read(node, P, ex, env);
        return { ...ex, delta: '', ...(was ? { was } : {}) };
      },
      streams: (edge) => { const s = streamsOf(cel.lens.data, indexOf(edge), streamWas.get(edge)); streamWas.set(edge, s); return s; },
      hidden: () => cel.circuit.t > 0 || cel.circuit.toCircuit || cel.diving || figurePending(),   // (the station names and their values stand only where the body is settled: not over a dive, going in or coming back; the small views have their own captions)
      anatomy: () => cel.view === 'body' && cel.circuit.t === 0 && !cel.circuit.toCircuit && !cel.diving,   // (the readout callouts: only where the body stands settled, never over a dive, going in or coming back)
      // the varices and the fundal varices: hasVarices (a label only where the patient has them; the one whose card is open stays)
      present: (id) => {
        const sel = useSelection.getState().sel, m = figureMetricsOf(latest.frame) as { varix?: { present?: boolean }; gastricVarix?: { present?: boolean; d?: number } } | undefined;
        if (sel?.type === 'organ' && sel.id === (id === 'VAR' ? 'varices' : 'gastric')) return true;
        return id === 'VAR' ? !!m?.varix?.present : (m?.gastricVarix?.d ?? 0) > 0 && !!m?.gastricVarix?.present;
      },
      cathere: (tip: Vector3, ahead: Vector3, blocked = false) => {
        // The tip and the point ahead of it are the DRAWN catheter's (the procedure layer's HVPG route, in the amber column), never the slice catheter's own old curve, which is not drawn any more:
        // read from it the point "ahead" was a fixed 0.4 scene units on, far off the vein, and the WHVP card pointed at nothing (20 Nov 2026).
        const c = cel.catheter;
        // a blocked vein: the tip stands at its mouth (the ostium) and says why nothing can be read there
        if (blocked) return c.current.advance >= OSTIUM_U - 0.01 && cel.procPoints('hvpg', tip, ahead) ? 1 : 0;
        if (c.current.advance < 0.999) return 0;
        if (!cel.catheterRead) return 0;   // (a reading's callout comes with its tracing settled on the monitor, not when the tip arrives)
        if (!cel.procPoints('hvpg', tip, ahead)) return 0;
        return c.current.balloon >= 0.999 ? 2 : 1;
      },
    };
    // what the slide stands on the figure besides the names (marks, sites, steps, calipers); the station names keep clear of its cards
    const figCards: FigureCards = new FigureCards(root, {
      project: deps.project, cameraMoving: deps.cameraMoving, hand: () => cel.rig.handView, roomsDue: () => dueRooms.waits(clock.now()),
      view: () => deps.view(),
      // (the © is a keep-out for the slide's callouts too, HUMANIZED-DESIGN section 6; review 3 Dec P-06: only the station names kept off it)
      blockers: () => talkRects(ui.getState().boxes).map(rectToBox).concat(placeBlockers(useTestsRoom.getState().place), scopeClaims.boxes, probeClaims.boxes, chromeClaims.boxes, creditClaim.boxes),
      vp: () => ui.getState().vp, measure: deps.measure, now: deps.now, organEnds: (id, a, b) => cel.disease.organs.axisEnds(id, a, b),
      circuit: () => (cel.view === 'circuit' && cel.circuit.t >= 1 ? { k: cel.mapScale(), project: (x, y, out) => cel.mapPoint(x, y, out) } : null),
      drawn: (edge) => { const v = NETWORK_BY_ID.get(edge); return !!v && deps.drawn!(v); },
      vessels: () => (cel.view === 'body' && cel.circuit.t === 0 && !cel.circuit.toCircuit && !cel.diving ? vesselLines((p, o) => sceneApi.project(p, o), deps.drawn) : []),
      lobule: (name, out) => { if (cel.view !== 'lobule') return null; const a = cel.lobule.anchor(name, [0, 0, 0]); return out.set(a[0], a[1], a[2]); },
      lobuleRing: (name, out) => { if (cel.view !== 'lobule') return null; const a = cel.lobule.ringEdge(name, [0, 0, 0]); return out.set(a[0], a[1], a[2]); },
    });
    const offLines = lobuleLines.subscribe(() => { clock.invalidate('figure-cards'); });
    const pushFigure = () => { const f = useFigure.getState(); figCards.set(f.cards, f.calipers, f.t0, f.spans); clock.invalidate('figure-cards'); };
    pushFigure();
    const offFigure = useFigure.subscribe(pushFigure);
    const ctl = new LabelController(deps);
    // THE TWIN'S NAMES (7 Dec, "should also label both"): the split orbit's second figure is its own camera, and the names are placed from the camera of the figure they
    // name, so the twin has a controller of its own: the same words (the organs the slide names), projected through the twin's camera and kept to the left half of the
    // room. It names organs only (the twin's vessels are another patient's and the slide's readings are the page's), and never the key or a card. It ticks BEFORE the
    // page's, because the controllers share the one keep-out the probe reads (setKeyRoom).
    const twinRig = () => splitTwinScene()?.rig ?? null;
    const twinDeps: LabelDeps = {
      ...deps,
      // (a spread copies a getter's value once: the twin reads the share left as the page's does)
      get solveBudgetMs() { return shareLeft(); },
      project: (p, out) => twinRig()?.project(p, out) ?? out,
      cameraMoving: () => !!twinRig()?.isMoving,
      free: () => inHalf(rectToBox(ui.getState().boxes.free), 'twin'),
      view: () => inHalf(labelView(ui.getState().vp, figureTopNow(), useTestsRoom.getState().place), 'twin'),
      figureH: () => { const r = twinRig(); return r ? Math.abs(r.project(plateBottom, plateB).y - r.project(plateTop, plateA).y) : 0; },
      zoom: () => twinRig()?.handZoom ?? 1,
      hand: () => twinRig()?.handView ?? { k: 1, x: 0, y: 0 },
      reversed: () => false, pressure: () => null, reading: () => null, extras: () => NO_EXTRAS, stenosed: () => [], stents: () => null, present: () => false, cathere: () => 0,
    };
    const twinCtl = new LabelController(twinDeps);
    let twinUp = false;
    const offHits = bindLabelHits((x, y) => labelNodeAt(ctl.out, x, y));
    const recs = new Map<string, Rec>();
    const mk = (tag: string, cls: string, parent: HTMLElement = root) => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };

    // (the solver's code compiled before the first view needs it: a solve run cold was the worst first-time frame of the 22 Nov audit)
    const warm = whenQuiet(solverWarmer(), { tag: 'solver-warm', budgetMs: 3, delayMs: 1500 });

    // ── build the skeleton once ──
    // (each station has two pictures: the label, and the one it is leaving while it crosses to a new spot or new words, drawn as its own element with no ring: fade.ts)
    const makeRec = (s: (typeof STATIONS)[number] | (typeof STENT_STATIONS)[number], ghost: boolean): Rec => {
      {
        const el = mk('div', ghost ? 'lb lb-ghost' : 'lb');
        if (s.stent?.pt === 'geo') el.dataset.geo = '';
        if (s.kind === 'organ') el.dataset.region = '';
        const name = mk('span', 'lb-name', el);
        const val = mk('span', 'lb-val', el);
        const roll = mk('span', 'lb-roll', val);
        const cur = mk('span', 'lb-cur', roll);
        const unit = mk('span', 'lb-unit', el), delta = mk('span', 'lb-delta', el), alert = mk('span', 'lb-alert', el);
        const rev = mk('span', 'lb-rev', el); rev.textContent = '⟲';
        const rec: Rec = { root: el, shown: false, tx: '', op: '', form: -1, size: '', value: '', name, cur, rolling: null, leadTx: '', anchorTx: '', rev: false, unit, delta, alert, say: '' };
        if (s.stent?.pt === 'geo') rec.geo = mk('div', 'lb-geo', el);
        if (s.kind !== 'organ') {
          const lead = mk('i', 'lb-lead');
          const anchor = mk('i', 'lb-anchor');
          rec.lead = lead; rec.anchor = anchor;
        }
        return rec;
      }
    };
    for (const s of [...STATIONS, ...STENT_STATIONS, ...STREAM_STATIONS, TIE_STATION]) for (const ghost of [false, true]) recs.set(ghost ? s.id + GHOST : s.id, makeRec(s, ghost));
    // the split orbit's twin has its own names, the organs' (a second controller below): each organ's two pictures, drawn in the same layer
    const twinRecs = new Map<string, Rec>();
    for (const s of STATIONS) if (s.kind === 'organ') for (const ghost of [false, true]) twinRecs.set(ghost ? s.id + GHOST : s.id, makeRec(s, ghost));
    // the catheter's reading cards: built once, written by cath-dom.ts as transform and opacity
    const cath = buildCath(root);
    // the Tests devices' readings (the FibroScan probe's screen, the Doppler gate's callout)
    const probeLabels = buildProbeLabels(probeRoot);
    // the stenosis's arrowheads, flat on the screen (disease/clamps.ts says where they stand)
    const clampMarks = new ClampMarks(root, deps.project);
    const waistBrackets = new WaistBrackets(root, deps.project);
    const keyRec: Rec = { root: keyHost.current!, shown: false, tx: '', op: '', form: -1, size: '', value: '', leadTx: '', anchorTx: '', say: '' };
    recs.set('key', keyRec);

    // ── the key reports its size ──
    // (one element: the key as drawn. Its form is the screen's, so its size never depends on where it stands, and the dock reads it directly)
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) { const t = e.target as HTMLElement; if (!t.classList.contains('lb-key-out')) ctl.setKeySize(t.offsetWidth, t.offsetHeight); }
      clock.invalidate('labels-key');
    });
    const watchKey = () => {
      ro.disconnect();
      const now = keyLayer.current?.querySelector('.lb-key:not(.lb-key-out)');
      if (now) ro.observe(now); else ctl.setKeySize(0, 0);
    };
    watchKey();
    const keyMo = new MutationObserver(watchKey);
    keyMo.observe(keyHost.current!, { childList: true });
    // (a recording's Stop widens the pill to the left: the key beside it moves with it)
    const offRec = useRecording.subscribe(() => { ctl.markDirty(); clock.invalidate('labels-key'); });

    // ── state in ──
    const pushState = () => {
      const l = useLabels.getState();
      const { organNames, organOnly } = l;
      ctl.setState({
        named: l.named, shown: l.shown, compared: l.compared, tones: l.tones, picked: usePick.getState().picked, cath: l.cath, organNames, organOnly,
        quiet: l.quiet, panel: l.panel, proc: l.proc, key: l.key, presenting: l.presenting, streams: useLens.getState().lens === 'firstpass',
      });
      // (the twin names the organs the slide names, with the page's own rules: `organ:` ids; no key, no card, nothing picked)
      const organs = new Set([...l.shown].filter((id) => id.startsWith('organ:')));
      twinCtl.setState({
        named: new Set(), shown: organs, tones: {}, picked: null, cath: null, organNames, organOnly, quiet: l.quiet, panel: l.panel, proc: null, key: null, presenting: l.presenting,
      });
      clock.invalidate('labels-state');
    };
    pushState();
    const offLabels = useLabels.subscribe(pushState);
    // (a twin coming or going moves both halves' bounds: both place again)
    const offSplit = useSplitUi.subscribe((s, p) => { if (s.on !== p.on || s.cx !== p.cx) { ctl.markDirty(); twinCtl.markDirty(); clock.invalidate('labels-split'); } });
    const offPick = usePick.subscribe(pushState), offLens = useLens.subscribe(pushState);
    // the type at this screen (sizes follow the short side) and the look's own ink, halo and ring: written on the layer, never in a frame
    const putVars = (v: Record<string, string>) => { for (const [k, val] of Object.entries(v)) root.style.setProperty(k, val); };
    // (the key wears the names' halo where it stands bare on the figure; it has a layer of its own)
    const haloKey = () => { for (const k of ['--lb-halo', '--lb-halo-w']) keyLayer.current?.style.setProperty(k, root.style.getPropertyValue(k)); };
    const applyType = () => { const { vp } = ui.getState(); putVars(typeVars(vp)); putVars(lookVars(lookRef.current, vp)); putVars(cathVars(vp)); putVars(cathLook(lookRef.current)); haloKey();
      ctl.invalidateForms(); clock.invalidate('labels-type'); };
    applyType();
    // (every wall the names keep off, the one list each label layer hears: figure-walls.ts. The names and the callouts place again at rest when any moves)
    const offWalls = onFigureWalls(() => { ctl.markDirty(); figCards.markDirty(); clock.invalidate('labels-walls'); }, ANATOMY_OWN_WALLS);
    const offUi = ui.subscribe((s, p) => {
      if (s.boxes !== p.boxes) figTop = s.boxes.data?.y ?? null;
      else if (s.roomHint && s.roomHint !== p.roomHint) figTop = s.roomHint.free.y + s.roomHint.free.h;
      if (s.vp !== p.vp) applyType(); if (s.boxes !== p.boxes || s.vp !== p.vp || s.roomHint !== p.roomHint || s.figureGrow !== p.figureGrow) { ctl.markDirty(); clock.invalidate('labels-boxes'); }
    });
    applyTypeRef.current = applyType;
    const offLink = linkLabelsToDeck();
    const refonts = () => { measure.reset(); ctl.invalidateForms(); clock.invalidate('labels-fonts'); };
    const offFonts = onFontsArrive(refonts);

    // ── the frame: the clock's tags phase ──
    let hold: { release(): void } | null = null;
    const hide = (r: Rec) => { if (r.shown) { r.shown = false; r.root.style.opacity = '0'; r.root.removeAttribute('data-on'); r.op = '0'; r.lead?.removeAttribute('data-on'); r.anchor?.removeAttribute('data-on'); if (r.lead) r.lead.style.opacity = '0'; if (r.anchor) r.anchor.style.opacity = '0'; } };
    const seen = new Set<string>();
    // (what the layer's frame went to, named in ?perf's slow frames as "tags: LabelLayer place": a 59 ms LabelLayer frame on the iPhone, ?perf at 5db72842, said only "LabelLayer")
    // (the last two laps are inside 'place': what its placement steps took, and the longest single step, which a frame's share cannot end inside)
    const laps: [string, number][] = [['cards', 0], ['place', 0], ['paint', 0], ['probes', 0], ['solve', 0], ['solve step', 0]];
    const offTags = clock.on('tags', (fr) => {
      let at = clock.nowReal();
      shareEnd = at + labelsShareMs();
      const lap = (i: number): void => { const t = clock.nowReal(); laps[i]![1] = t - at; at = t; };
      const cardFrames = figCards.tick();
      lap(0);
      // the twin's names first (the page's controller writes the shared key keep-out last), then the page's
      let twinWant = false;
      if (splitTwinScene()) {
        twinUp = true;
        twinWant = twinCtl.tick();
        const got = new Set<string>();
        for (const d of twinCtl.out) { const r = twinRecs.get(d.id); if (r) { got.add(d.id); paint(r, d, twinCtl); } }
        for (const [id, r] of twinRecs) if (!got.has(id)) hide(r);
      } else if (twinUp) {
        twinUp = false;
        for (const r of twinRecs.values()) hide(r);
        twinCtl.markDirty();
      }
      const wantFrames = ctl.tick() || cardFrames || twinWant;
      lap(1);
      seen.clear();
      for (const d of ctl.out) { const r = recs.get(d.id); if (r) { seen.add(d.id); paint(r, d, ctl); } }
      for (const [id, r] of recs) if (!seen.has(id)) hide(r);
      // (the key is not drawn: its box is cleared, so the glass closes and the next key waits to be drawn)
      if (!seen.has('key') && useLabels.getState().keyBox) useLabels.getState().set({ keyBox: null });
      cath.paint(ctl.cath);
      clampMarks.paint(cel.disease.clamps.marks());
      waistBrackets.paint(cel.procs.stents);
      if (ctl.out.length > 1) { if (ctl.out.every((d) => d.alpha >= 0.999)) labelsShown(); else labelsProgress(ctl.out.reduce((n, d) => n + d.alpha, 0)); }   // (the splash waits for the labels to be fully in, and for as long as they are still coming in; boot/ready.ts)
      // the boxes the Doppler probe keeps off, and the probes' own readings
      beginLabelBoxes();
      for (const d of ctl.out) if (d.kind === 'station' && !d.ghost && d.alpha > 0.05) addLabelBox(d.x, d.y, d.w, d.h);
      lap(2);
      probeLabels.paint(!cel.diving, fr.dt);
      lap(3);
      // (both figures' placements: the split orbit twin's ran inside 'place' and was never in 'solve')
      // (the controller times its solve with the page's clock, which a run at 100x counts 100 times: the laps are real ms, like the others above, so a metered capture read 2800 ms for a 28 ms solve)
      const real = 1 / Math.max(1, clock.scale || 1);
      laps[4]![1] = (ctl.solveMs + (twinUp ? twinCtl.solveMs : 0)) * real; laps[5]![1] = Math.max(ctl.solveStepMs, twinUp ? twinCtl.solveStepMs : 0) * real;
      clock.noteParts('tags', 'LabelLayer', laps);
      if (wantFrames && !hold) hold = clock.hold('labels', DOM);
      else if (!wantFrames && hold) { hold.release(); hold = null; }
    }, 0, { name: 'LabelLayer' });

    // (one list, run in a loop: a remover added above is never left out of a hand-kept line, 19 Dec review C-16)
    const offs: (() => void)[] = [
      () => warm.cancel(), () => figCards.destroy(), offLines, offFigure, () => cath.destroy(), () => clampMarks.destroy(), () => waistBrackets.destroy(), () => probeLabels.destroy(),
      offHits, offTags, offLabels, offSplit, offPick, offLens, offUi, offWalls, offLink, offRec, () => ro.disconnect(), () => keyMo.disconnect(), offFonts, () => hold?.release(),
      () => root.querySelectorAll('.lb, .lb-lead, .lb-anchor').forEach((e) => e.remove()),
    ];
    return () => { for (const off of offs) off(); };
  }, []);

  return (
    <>
      <div ref={layer} className="lb-layer" aria-hidden="true">
      </div>
      <div ref={probeLayer} className="lb-layer lb-probe-layer" aria-hidden="true" />
      {/* the key has a layer of its own, over the cards: it stands beside the slide pill, joined to it (key-dock.ts), and the labels' layer is under the cards */}
      <div ref={keyLayerAt} className="lb-layer lb-key-layer" data-figure={wordsOnTop(vpNow) ? '' : undefined} aria-hidden="true">
        <div ref={keyHost} className="lb-key-wrap">
          {keyItems.map((it) => <KeyBody key={it.id} model={it.model} vp={vpNow} leaving={it.leaving} />)}
        </div>
      </div>
      <VesselWalk />
    </>
  );
}

const px = (n: number) => Math.round(n * 100) / 100;

/**
 * While the printed notes take their pictures (notesNames.on), each station's label carries what the paper needs and the screen does not show: `data-anchor`, the point it names (its
 * vessel's, as `d.anchor`) from the label box's corner, so every leader on paper ends there (figures/names-dom.ts); and `data-whole`, its reading rounded once from the raw value
 * (Draw.whole), so the paper never rounds the screen's tenth again. Written only when it changes, and taken off when the walk ends; the app's own labels are as they were.
 */
function notesTags(r: Rec, d: Draw): void {
  const el = r.root, want = notesNames.on && d.anchor ? `${px(d.anchor.x - d.x)} ${px(d.anchor.y - d.y)}|${d.whole ?? ''}|${d.deltaWhole ?? ''}` : '';
  if ((r.notes ?? '') === want) return;
  r.notes = want;
  const [at, whole, dWhole] = want ? want.split('|') : ['', '', ''];
  // (the change badge's own number, rounded once from its raw value too)
  if (r.delta) { if (dWhole) r.delta.setAttribute('data-whole', dWhole); else r.delta.removeAttribute('data-whole'); }
  if (at) el.setAttribute('data-anchor', at); else el.removeAttribute('data-anchor');
  // (on the number's own element: the change line under it keeps its own number)
  const num = r.cur ?? el;
  if (whole) num.setAttribute('data-whole', whole); else num.removeAttribute('data-whole');
}

function paint(r: Rec, d: Draw, ctl: LabelController): void {
  const el = r.root;
  if (!r.shown) { r.shown = true; el.setAttribute('data-on', ''); }
  // (the key is drawn from its corner on the pill, growing left and up, so it is never placed by a size or by an earlier lens's box: key-dock.ts keyCorner)
  // In still captures avoid reusing separately composited glyphs from a previous slide.
  const flat = placementPass && d.kind !== 'key';
  if (d.kind === 'key') placeKey(r, d.dock);
  else {
    const tx = flat ? `translate(${px(d.x)}px,${px(d.y)}px)` : `translate3d(${px(d.x)}px,${px(d.y)}px,0)`;
    if (tx !== r.tx) { el.style.willChange = flat ? 'auto' : ''; el.style.transform = tx; r.tx = tx; }
  }
  // (a label crossing to a new spot or new words: this picture's share of the label's opacity; the ring is the label's own)
  // (the key's wrap never fades: each key fades itself with the glass, labels.css; the wrap stays up for as long as the controller draws it)
  const op = d.kind === 'key' ? '1' : String(Math.round(d.alpha * d.mix * 1000) / 1000);
  if (op !== r.op) { el.style.opacity = op; r.op = op; }
  const ringOp = String(Math.round(d.ringAlpha * 1000) / 1000);
  if (d.kind === 'key') {
    const dock = d.dock;
    // (its box, for the pill: the pill's one glass grows by it to take the key in, PresenterBar; written only when it changes, never per frame)
    if (dock) {
      const w = Math.round(dock.box.x1 - dock.box.x0), h = Math.round(dock.box.y1 - dock.box.y0), was = useLabels.getState().keyBox;
      if (!was || was.w !== w || was.h !== h) useLabels.getState().set({ keyBox: { w, h } });
    }
    return;
  }
  // a new spot or form is taken while the label is invisible: its size and words are written then, never in a visible frame
  if (!!r.plain !== !!d.plain) { r.plain = !!d.plain; r.form = NaN; r.geoWord = undefined; writeSize(el, useUi.getState().vp, r.plain); }
  if (d.form !== r.form || r.word !== d.word || r.size !== `${d.w}x${d.h}` || r.rev !== d.rev) {
    r.form = d.form; r.word = d.word; r.size = `${d.w}x${d.h}`; r.rev = d.rev;
    el.style.width = `${px(d.w)}px`; el.style.height = `${px(d.h)}px`;
    if (r.geo) writeGeo(r, d.word);
    if (r.name) {
      const word = r.geo ? '' : d.word;   // (the controller's own words for this form; an organ's already stand in capitals; a stent's lines are written in its own box)
      // (a two-line name: its last line is the name, the lines over it stand in `data-above`, written by the stylesheet above it; the baseline is the last line's)
      const cut = word.lastIndexOf('\n');
      r.name.textContent = cut < 0 ? word : word.slice(cut + 1);   // (an empty name takes no room: labels.css `.lb-name:empty`)
      if (cut < 0) r.name.removeAttribute('data-above'); else r.name.setAttribute('data-above', word.slice(0, cut));
      // (a name with no reading is the label's lead: full ink, as a reading is; one rule for every such name, labels.css [data-bare]; root-cause audit 5 Dec 2026)
      if (d.bare) el.setAttribute('data-bare', ''); else el.removeAttribute('data-bare');
      el.dataset.form = word ? '0' : '2';   // ('2' is the number alone, whatever index the form has: the solver's third form is the full name with its reading bare, whose gap was zeroed here: "Left portal vein22.4", capture 572259fd)
      if (d.rev) el.setAttribute('data-rev', ''); else el.removeAttribute('data-rev');
      el.style.setProperty('--b', `${px(baselineAt(d.h, d.pad.y, nameAbove(linesOf(word), { ...useUi.getState().vp, plain: !!d.plain })))}px`);
    }
  }
  if (d.kind === 'station') notesTags(r, d);
  if (d.kind === 'station') {
    // what follows the name: the unit, the change badge, an alert, or words in place of the number (written when they change: the box was laid out for them when it took its place)
    if (r.unit) {
      const u = d.note || d.unit, say = `${u}|${d.delta}|${d.alert}|${d.note ? 'n' : ''}`;
      if (say !== r.say) {
        r.say = say;
        r.unit.textContent = u; r.delta!.textContent = d.delta; r.alert!.textContent = d.alert;
        if (d.note) el.setAttribute('data-note', ''); else el.removeAttribute('data-note');
      }
    }
    // a stent point's number colour (the velocity lens's against the stent's own normal), the Doppler's point (its name in bold) and the colour the slide's words give this station (.lb.term).
    // Each is part of the label's look, which is in LabelFader's key: a change of it crosses over like new words (this picture is written while it stands at zero, the old one keeps the old look in its ghost),
    // so it is written here plainly. The station's ring is not crossed by the fader (it has no ghost): it restyles.
    const tint = d.tint ?? '', tone = d.tone ? toneCss(d.tone) : '', gate = !!d.gate;
    if ((r.vtint ?? '') !== tint || !!r.gate !== gate) { r.vtint = tint; r.gate = gate; writeTint(el, tint, gate); }
    if ((r.tone ?? '') !== tone) {
      r.tone = tone;
      writeTone(el, tone);
      if (r.lead) writeTone(r.lead, tone);   // (the leader fades with its picture, and the ghost's leader keeps the old colour)
      const ring = r.anchor;
      if (ring) restyle(ring, () => writeTone(ring, tone), Number(ring.style.opacity) || 0);
    }
    if (d.value !== r.value && r.cur) {
      const was = r.value;
      r.value = d.value;
      if (!was || d.alpha < 0.05 || was === '') r.cur.textContent = d.value;
      else showNumber(r, d.value, was);
    }
    if (r.lead && r.anchor) {
      // the ring stands on the vessel for every station; the leader joins it to the words only when they stand away
      if (d.dot) {
        const a = `translate(${px(d.dot.x)}px,${px(d.dot.y)}px)`;
        if (a !== r.anchorTx) { r.anchor.style.transform = a; r.anchorTx = a; }
        r.anchor.setAttribute('data-on', ''); r.anchor.style.opacity = ringOp;
      } else { r.anchor.removeAttribute('data-on'); r.anchor.style.opacity = '0'; }
      if (d.leader) {
        const t = `translate(${px(d.leader.x)}px,${px(d.leader.y)}px) rotate(${d.leader.angle.toFixed(4)}rad) scaleX(${px(d.leader.len)})`;
        if (t !== r.leadTx) { r.lead.style.transform = t; r.leadTx = t; }
        r.lead.setAttribute('data-on', ''); r.lead.style.opacity = op;
      } else { r.lead.removeAttribute('data-on'); r.lead.style.opacity = '0'; }
    }
  }
}

/** A stent's own label written as lines (stent-labels.ts encodeGeo): each line a row of runs at this screen's sizes. Written when its words change, while it is invisible. */
function writeGeo(r: Rec, word: string): void {
  if (!r.geo || r.geoWord === word) return;
  r.geoWord = word;
  const vp = { ...useUi.getState().vp, plain: !!r.plain };
  r.geo.textContent = '';
  for (const line of decodeGeo(word)) {
    const row = document.createElement('div');
    row.className = 'lb-gl';
    const h = geoLineSize(line, vp, (t, size) => t.length * size * 0.56).h;   // (only the height is used: the line's tallest run at the line height)
    row.style.height = `${px(h)}px`; row.style.setProperty('--b', `${px(baselineAt(h, 0))}px`);
    line.forEach((run, i) => {
      const sp = document.createElement('span');
      sp.className = `lb-g-${run.k}`;
      sp.textContent = run.t;
      sp.style.fontSize = `${px(geoPx(run, vp))}px`; sp.style.fontWeight = String(run.weight);
      if (i) sp.style.marginLeft = `${px(geoGapPx(run, vp))}px`;
      row.appendChild(sp);
    });
    r.geo.appendChild(row);
  }
}

/** The key's pill: the lens named, then its scale or its named swatches. */
type KeyM = NonNullable<ReturnType<typeof keyModel>>;
const KEY_BLEND_MS = D_SMALL;
/** The keys on show: the one the slide has, and each one it replaces while it fades out (key-items.ts). */
function useKeyBlend(model: KeyM | null): KeyItem<KeyM>[] {
  // (derived while rendering, so the commit that brings the new key also holds the old one fading out: no frame has the old key gone and the new one not yet there)
  const [st, setSt] = useState<KeyItems<KeyM>>(() => startItems(model));
  const next = nextItems(st, model, reduced());
  if (next !== st) setSt(next);
  const gone = st.items.filter((i) => i.leaving).map((i) => i.id).join(',');
  useEffect(() => {
    if (!gone) return;
    const t = clock.after(() => setSt((x) => settleItems(x)), KEY_BLEND_MS + 40);
    return () => clock.cancel(t);
  }, [gone]);
  return st.items;
}

/** The one-line key's scale: a long bar with the legend's numbers under their places (Mohammad, 23 Dec 2026; docs/approved/lens-key.md). */
function RuledBar({ model }: { model: KeyM }) {
  const [a, b] = ruledEnds(model), s = model.scale!;
  return (
    <span className="lb-ruled" style={{ marginInline: `${a.toFixed(3)}em ${b.toFixed(3)}em` }}>
      <i className="lb-ruled-bar" style={{ background: s.gradient }} />
      {s.nums.map((n) => <span key={n.text} className="lb-ruled-n" style={{ left: `${n.at.toFixed(1)}%` }}>{n.text}</span>)}
    </span>
  );
}

function KeyBody({ model, vp, leaving }: { model: KeyM; vp: ReturnType<typeof useUi.getState>['vp']; leaving: boolean }) {
  // (it stands at nothing until the controller draws the key (its box is written then: the glass opens on the same news) and eases up a frame later, so the browser has a start to fade from)
  const drawn = useLabels((s) => s.keyBox !== null);
  const [armed, arm] = useState(false);
  useEffect(() => {
    if (!drawn) { arm(false); return; }
    // (Reduce Motion too: the fade needs its start frame, never armed in the same frame it is drawn; a11y/motion.ts)
    const t = clock.after(() => arm(true), 16);
    return () => clock.cancel(t);
  }, [drawn]);
  const grad = !!model.scale, named = keyNameShown(model.name, useLabels((s) => s.controls));
  // (the form is the screen's, key-dock.ts keyFormOf: one line on a wide screen, the name over the scale or swatches in two short lines beside a phone's pill; short swatch names in the two-line form)
  const form = keyFormOf(vp), grow = useUi((s) => s.figureGrow), more = pillExtra(vp, useRecording((s) => s.phase === 'recording')) + grow;
  const room = keyWidthLimit(vp, more), rows = scaleRows(model, vp, room), under = rows > 1 ? String(rows) : undefined;
  // (the swatches' grid and the unit's own line in the two-line form, worked out from Inter's widths so the key is as wide as what it shows: key-dock.ts swatchGrid, unitOwnLine)
  const grid = swatchGrid(model, vp, named, room), unitLine = unitOwnLine(model, vp, named, room);
  const vars = { ...keyVars(vp, grad, more), ...(grid ? { '--lb-key-cols': String(grid.cols) } : {}) };
  return (
    <div className={`lb-key${leaving ? ' lb-key-out' : ''}`} data-st={leaving ? 'out' : armed ? 'on' : 'in'} role="img" aria-label={model.aria}
      data-lens={model.lens} data-grad={grad ? '' : undefined} data-form={form} data-under={under} data-grid={grid?.at}
      style={vars as React.CSSProperties}>
      {(named || model.unit) && <b>{named && model.name}{named && model.unit && ' '}
        {model.unit && <span className="lb-unit" data-alone={named ? undefined : ''} data-line={unitLine ? '' : undefined}>{model.unit}</span>}
      </b>}
      {model.scale && form === 'line' && <RuledBar model={model} />}
      {model.scale && form === 'stack' && (
        <span className="lb-ends" data-under={under}>
          <span className="lb-lo">{model.scale.lo}</span>
          {model.scale.halves
            ? <><i className="lb-bar lb-half" style={{ background: model.scale.halves[0] }} /><span className="lb-mid">{model.scale.mid}</span><i className="lb-bar lb-half" style={{ background: model.scale.halves[1] }} /></>
            : <i className="lb-bar" style={{ background: model.scale.gradient }} />}
          <span className="lb-hi">{model.scale.hi}</span>
        </span>
      )}
      {model.swatches && (
        <span className="lb-items">
          {model.swatches.map((s) => <span key={s.label} className="lb-k"><i className="lb-sw" style={{ background: s.colour }} /><span>{form === 'stack' && s.short ? s.short : s.label}</span></span>)}
        </span>
      )}
    </div>
  );
}
