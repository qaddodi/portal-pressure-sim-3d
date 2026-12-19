// The Circuit's words: zone titles, station names with their readings, lane captions and the resistors' readings, as DOM over the canvas in the one label type (labels.css), moved by the clock.
// What stands where is decided by the one label solver (labels/solver.ts) from the items captions.ts builds; this file only feeds it the map as the camera shows it and writes the answer.
// The words ride the picture while the camera pans or zooms it, are placed again once it is still, each one that must move crossing over by itself (labels/ride.ts CaptionRide: the one way every
// view's captions stand and move, as the Anatomy's labels do), and fade out while the map itself changes (the turn, the morph).
import { useEffect, useRef } from 'react';
import '../labels/labels.css';
import './captions.css';
import { clock, DOM, type TimerId } from '../../clock/frame.ts';
import { latest, patient, indexOf, hasVessel } from '../../engine/index.ts';
import { flowReversed } from '../lenses/vel-normal.copied.js';
import { stationById } from '../labels/stations.ts';
import { NODES } from '../../engine/hales/portal/topology.js';
import { useLookId } from '../../looks/use-look.ts';
import { figureTopNow } from '../../ui/layout/figure-top.ts';
import { useUi, talkRects } from '../../ui/ui-store.ts';
import { levelFor } from '../labels/free-set.ts';
import { useShell } from '../../ui/shell/store.ts';
import { fmtPressure } from '../../ui/text/line.ts';
import { changeAt, dropAt, fmtChange, heatAt } from '../labels/readings.ts';
import { useLens } from '../lenses/store.ts';
import { shownLens } from '../lenses/in-view.ts';
import { useBlood } from '../blood/options.ts';
import { cel, usePick } from '../api.ts';
import { rectToBox, leaderGeom, within, hits, crosses, grow, type Box } from '../labels/geometry.ts';
import { makeMeasure } from '../labels/LabelLayer.tsx';
import { useLabels } from '../labels/store.ts';
import { calloutClaims } from '../labels/callout-claims.ts';
import { creditClaim } from '../labels/credit-claim.ts';
import { type Placement, STAY, solveSteps } from '../labels/solver.ts';
import { restyle, showNumber } from '../labels/roll.ts';

/** A caption's number, as the Anatomy's labels write theirs (LabelLayer showNumber): a real change rolls, a flicker is swapped in place, the first number and a blank are put in. */
function writeVal(e: { cur: HTMLElement | null; valText: string }, v: string): void {
  const was = e.valText;
  e.valText = v;
  if (!e.cur) return;
  if (!was || !v) { e.cur.textContent = v; return; }
  showNumber({ cur: e.cur }, v, was);
}
import { LS, baselineAt, fontPx, lookVars, typeVars } from '../labels/type.ts';
import { COURSES } from './course.ts';
import { type CapMeta, ZONE_PX, buildCaptions, liverOpenAt } from './captions.ts';
import { CIRCUIT_LABELS, CIRCUIT_NODES, CIRCUIT_TREES, LIVER_EDGES } from './data.copied.ts';
import { courseOf } from './paths.ts';
import { laneCourseOf, laneKeyOf } from './segment-lane.ts';
import { halfWidthOfVessel, halfWidthPx } from './cap-width.ts';
import { chromeClaims } from '../labels/chrome-claims.ts';
import { resSig, resText } from './res-model.ts';
import { selectStructure } from '../../ui/action/selection.ts';
import { CaptionGhosts, CaptionRide, SolveJob, captionsShareMs, paintFrame, type Placed, type Spot } from '../labels/ride.ts';
import { HandWatch } from '../labels/hand-watch.ts';
import { onFontsArrive } from '../../shared/fonts-arrive.ts';

const NODE_AT = new Map<string, number>((NODES as unknown as { id: string }[]).map((n, i) => [n.id, i]));
/** What a leader crossing a vessel costs the solver, per line (the hepatic artery's name hung from a leader across the whole sinusoid bundle). */
const LEADER_LINE_COST = 10;
const VALUE_EVERY_MS = 250;

interface El { root: HTMLElement; name: HTMLElement | null; val: HTMLElement | null; cur: HTMLElement | null; key: HTMLElement | null; lead: HTMLElement | null; ring: null; tx: string; ringTx: string; text: string; valText: string; form: number; size: string }
const NO_WAS: ReadonlyMap<string, Placement> = new Map();

export function CircuitCaptions() {
  const layer = useRef<HTMLDivElement>(null);
  const lookId = useLookId();
  const lookRef = useRef(lookId); lookRef.current = lookId;
  const retype = useRef<() => void>(() => {});
  useEffect(() => { retype.current(); }, [lookId]);

  useEffect(() => {
    const root = layer.current!;
    const measure = makeMeasure();
    const els = new Map<string, El>();
    const tmp = { x: 0, y: 0 };
    let placed = new Map<string, Placement>();
    let metas = new Map<string, CapMeta>();
    const gate = new CaptionRide(), ghosts = new CaptionGhosts(root), pa = { x: 0, y: 0 }, pb = { x: 0, y: 0 }, pc = { x: 0, y: 0 }, pd = { x: 0, y: 0 };
    let alpha = 0, last = -1, lastValues = 0, hold: { release(): void } | null = null;

    const putVars = () => {
      const { vp } = useUi.getState();
      for (const [k, v] of Object.entries({ ...typeVars(vp), ...lookVars(lookRef.current, vp) })) root.style.setProperty(k, v);
      root.style.setProperty('--cc-ink', (LS.LOOKS as Record<string, Record<string, string>>)[lookRef.current]!['text-3']!);
      gate.invalidate();
    };
    putVars();
    retype.current = putVars;
    const offUi = useUi.subscribe((s, p) => { if (s.vp !== p.vp) putVars(); });

    const make = (id: string, m: CapMeta): El => {
      const kind = m.kind;
      const root_ = document.createElement('div');
      root_.className = `lb cc cc-${kind}`;
      const name = document.createElement('span'); name.className = 'lb-name';
      let val: HTMLElement | null = null, key: HTMLElement | null = null, lead: HTMLElement | null = null;
      // (the number sits in the Anatomy's own roll box, labels.css .lb-roll: a station's reading rolls when it changes, never jumps, 4 Dec M-08)
      let cur: HTMLElement | null = null;
      if (kind === 'station' || kind === 'res') {
        val = document.createElement('span'); val.className = 'lb-val';
        const box = document.createElement('span'); box.className = 'lb-roll'; val.appendChild(box);
        cur = document.createElement('span'); cur.className = 'lb-cur'; box.appendChild(cur);
      }
      // (the reversal mark, as the Anatomy's labels carry it: shown by data-rev, labels.css)
      const rev = kind === 'station' || kind === 'lane' ? document.createElement('span') : null;
      if (rev) { rev.className = 'lb-rev'; rev.textContent = '⟲'; }
      if (kind === 'res') {
        const row = document.createElement('div'); row.className = 'cc-row'; row.append(name, val!); root_.appendChild(row);
        key = document.createElement('span'); key.className = 'cc-key'; root_.appendChild(key);
      } else { root_.appendChild(name); if (val) root_.appendChild(val); if (rev) root_.appendChild(rev); }
      if (kind === 'station') { lead = document.createElement('i'); lead.className = 'lb-lead'; root.appendChild(lead); }
      if (kind === 'zone' && m.link) {
        // the Liver's and the Heart's titles open their cards (2D: there is no organ to click in the Circuit)
        const organ = m.link;
        root_.classList.add('cc-link'); root_.setAttribute('role', 'button'); root_.tabIndex = 0;
        root_.setAttribute('aria-label', `${m.forms[0]!.name}: open its card`);
        root_.addEventListener('click', () => selectStructure({ type: 'organ', id: organ }));
        root_.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectStructure({ type: 'organ', id: organ }); } });
      }
      root.appendChild(root_);
      const e: El = { root: root_, name, val, cur, key, lead, ring: null, tx: '', ringTx: '', text: '', valText: '', form: -1, size: '' };
      els.set(id, e);
      return e;
    };

    const view = (): Box => { const { vp } = useUi.getState(); return { x0: vp.safe.left, y0: figureTopNow(), x1: vp.w - vp.safe.right, y1: vp.h - vp.safe.bottom }; };
    // the app's own chrome (the floating bars and chips, the Tests card, a playing case's cards and bar) is one list for every writer of words on the figure: labels/chrome-claims.ts
    /** The widest reading a station's box holds: under Change and Since a signed change, "+12.3", a sign wider than a pressure (UI review 4 Dec, B-02). */
    const changeWidest = (): string => { const l = shownLens('circuit', useLens.getState().lens); return l === 'delta' || l === 'since' ? '+00.0' : '00.0'; };
    const offChrome = chromeClaims.subscribe(() => { clock.invalidate('circuit-captions'); });
    // (the figure's callouts stand first, at the points a slide names: the captions keep off them as they keep off the cards and bars)
    const blockers = (): Box[] => { return [...talkRects(useUi.getState().boxes).map(rectToBox), ...chromeClaims.boxes, ...calloutClaims.boxes, ...creditClaim.boxes]; };   // (the © line is a wall like the bars: no name or leader stands under it)
    const offClaims = calloutClaims.subscribe(() => { clock.invalidate('circuit-captions'); });
    const offCredit = creditClaim.subscribe(() => { clock.invalidate('circuit-captions'); });

    /** The placement of the names on the picture as it stands, in steps (ride.ts SolveJob: a frame takes its share; the answer is the one the whole solve gives, only later). */
    const placeSteps = function* (was: ReadonlyMap<string, Placement>): Generator<void, Placed, void> {
      const { vp, boxes } = useUi.getState();
      const level = levelFor(useShell.getState().figure.labelLevel, useLabels.getState().presenting);
      const picked = usePick.getState().picked;
      const named = useLabels.getState().named;
      // (what a slide names in its words and what it shows by its `labels` both stand: 4 Dec bug hunt M3, a slide's labels alone stood nowhere on the Circuit)
      const must = new Set([...named, ...useLabels.getState().shown].filter((id) => CIRCUIT_LABELS[id]));
      const zoom = cel.handZoom;
      const upright = cel.circuit.upright;
      const free = rectToBox(boxes.free), room = view();   // (the words stand in the screen's room, kept off the cards by the blockers: `boxes.free` is empty in free play and is the cards' leftovers otherwise, it must not clip a tier's title or a lane's caption)
      const laneOf = laneCourseOf;   // (a segment is one lane: its caption and its resistor run along the whole of it)
      // the vessels' centrelines on the canvas, for the soft cost of standing on one (and, by vessel, for a lane's caption to stand clear of every other)
      const lines: [number, number, number, number, number][] = [];   // (the fifth: half the width it is drawn at, so a name keeps off the tube's edge and not only its middle)
      const owned: { id: string; s: [number, number, number, number]; w: number }[] = [];
      const sc = cel.mapScale();
      for (const [id, c] of COURSES) {
        if (!cel.vesselDrawn(id)) continue;
        const p = c.mapPts, hw = halfWidthOfVessel(id, sc);
        let px = NaN, py = NaN;
        for (let i = 0; i < p.length; i += Math.max(1, Math.floor(p.length / 24))) {
          cel.mapPoint(p[i]![0], p[i]![1], tmp);
          if (!Number.isNaN(px)) { lines.push([px, py, tmp.x, tmp.y, hw]); owned.push({ id: laneKeyOf(id), s: [px, py, tmp.x, tmp.y], w: hw }); }
          px = tmp.x; py = tmp.y;
        }
      }
      // the liver's branches (the sinusoid bundle) are lines a caption keeps off too, drawn with their parent
      for (const [id, list] of Object.entries(CIRCUIT_TREES)) {
        if (!cel.vesselDrawn(id)) continue;
        for (const b of list) {
          const p = courseOf(b.d), hw = halfWidthOfVessel(id, sc) * b.k;
          let px = NaN, py = NaN;
          for (let i = 0; i < p.length; i += Math.max(1, Math.floor(p.length / 12))) {
            cel.mapPoint(p[i]![0], p[i]![1], tmp);
            if (!Number.isNaN(px)) { lines.push([px, py, tmp.x, tmp.y, hw]); owned.push({ id: `${id}~tree`, s: [px, py, tmp.x, tmp.y], w: hw }); }
            px = tmp.x; py = tmp.y;
          }
        }
      }
      const walls = blockers();
      const clear = (box: Box, own: string): boolean => within(box, room) && !walls.some((w) => hits(box, w)) && !owned.some((o) => o.id !== own && crosses(o.s[0], o.s[1], o.s[2], o.s[3], grow(box, o.w)));
      const built = buildCaptions({
        proj: (x, y) => { cel.mapPoint(x, y, tmp); return [tmp.x, tmp.y]; },
        upright, vp, measure,
        stationOn: (id) => cel.stationOn(id),
        laneDrawn: (id) => cel.vesselDrawn(id),
        view: room,
        liverOpen: liverOpenAt(cel.mapScale(), zoom, !!picked && LIVER_EDGES.includes(picked)),
        zoomed: level === 'all' || zoom > 1.3,
        compact: vp.w < 700,
        laneCourse: laneOf,
        station: (id) => CIRCUIT_NODES[id]?.at ?? null,
        res: cel.resistorsNow,
        scale: cel.mapScale(),
        resWidth: (k) => cel.resistors.widthNow(k),
        resLane: (k) => laneOf(k === 'rGut' ? 'A_SMA' : 'C1b'),
        must: level === 'none' ? new Set([...must]) : must,
        clear,
        halfW: (id) => halfWidthPx(id, cel.mapScale()),
        reversed: (id) => { const v = stationById(id)?.vessel; return !!v && reversedNow(v); },
        laneReversed: reversedNow,
        valueWidest: changeWidest(),
      });
      const shown = level === 'none' ? built.items.filter((it) => !it.id.startsWith('lane:') && (it.id.startsWith('res:') || it.id.startsWith('z:') || must.has(it.id))) : built.items;
      // (each name that shows weighs where it stands: it moves only for a spot better by STAY, as the Anatomy's names do)
      const withWas = (it: (typeof shown)[number]) => { const w = was.get(it.id); return w ? { ...it, was: { form: w.form, dx: w.dx, dy: w.dy, au: w.au } } : it; };
      yield;
      const out = yield* solveSteps({ items: shown.map(withWas), view: view(), blockers: blockers(), lines, leaderLineCost: LEADER_LINE_COST,
        leads: calloutClaims.leads.map((l) => [l[0], l[1], l[2], l[3]]), stay: was.size ? STAY : 0 });
      const next = new Map(out.placed.map((p) => [p.id, p]));
      const byId = new Map(built.items.map((it) => [it.id, it]));
      const spots = new Map<string, Spot>();
      for (const [id, p] of next) { const it = byId.get(id); if (it) spots.set(id, { p, ax: it.ax, ay: it.ay }); }
      const write = () => {
        placed = next;
        metas = built.meta;
        itemsNow = byId;
        // what stands: write each element's words and size
        for (const [id, p] of placed) {
          const m = metas.get(id)!;
          const e = els.get(id) ?? make(id, m);
          const f = m.forms[Math.min(p.form, m.forms.length - 1)]!;
          const rot = !!m.rot;
          // (the words first: a caption that is showing crosses over to new words or a new key, from the caption as it stood; an empty one takes no room: labels.css `:empty`)
          const keyText = f.key ?? '';
          if (e.text !== f.name || (e.key && e.key.textContent !== keyText)) {
            restyle(e.root, () => { e.text = f.name; e.name!.textContent = f.name; if (e.key) e.key.textContent = keyText; }, e.text ? alpha : 0);   // (a caption with no words yet has nothing to cross over from)
          }
          if (m.rev) e.root.setAttribute('data-rev', ''); else e.root.removeAttribute('data-rev');
          const size = `${p.w}x${p.h}|${p.form}|${rot ? 'r' : ''}`;
          if (e.size !== size) {
            e.size = size;
            // (a turned caption's element is the text's own box, turned about its middle: the placed box is the turned one, so its width and height swap)
            const ow = rot ? p.h : p.w, oh = rot ? p.w : p.h;
            e.root.style.width = `${Math.round(ow * 100) / 100}px`; e.root.style.height = `${Math.round(oh * 100) / 100}px`;
            e.root.dataset.form = f.name ? '0' : '2';
            e.root.style.setProperty('--b', `${Math.round(baselineAt(oh, LS.PAD.y) * 100) / 100}px`);
            if (m.kind === 'zone') { e.name!.style.fontSize = `${fontPx(ZONE_PX, vp)}px`; }
            else if (m.kind === 'lane') { e.name!.style.fontSize = `${fontPx(10, vp)}px`; }
            else if (m.kind === 'res') { e.name!.style.fontSize = `${fontPx(11.5, vp)}px`; e.val!.style.fontSize = `${fontPx(11.5, vp)}px`; if (e.key) { e.key.style.fontSize = `${fontPx(9.5, vp)}px`; } }
          }
          if (m.kind === 'res') {
            const v = resText(cel.resistorsNow[m.res!] ?? 1);
            if (e.valText !== v) writeVal(e, v);
            e.root.setAttribute('aria-label', m.label ?? '');
          }
        }
        writeValues(true);
      };
      return { spots, write };
    };
    let job: SolveJob<Placed> | null = null;
    const resume = (): Placed | null => { const r = job ? job.run(captionsShareMs()) : null; if (r) job = null; return r; };
    const solveNow = (was: ReadonlyMap<string, Placement> = NO_WAS): Placed | null => { job = new SolveJob(placeSteps(was)); return resume(); };
    let itemsNow = new Map<string, import('../labels/solver.ts').Item>();

    /** A station's reading under the lens the map wears: under Pressure drop, the pressure lost along its vessel; under Congestion, its pressure above healthy; else its pressure (Mohammad, 4 Dec,
     *  "The drop the key names": one rule with the Anatomy's labels, labels/readings.ts). The same mmHg and widths, so no box changes. */
    const circuitReading = (node: string, f: NonNullable<typeof latest.frame>, i: number): string => {
      const lens = shownLens('circuit', useLens.getState().lens), P = f.Pf[i] ?? null;
      if (lens === 'drop') { const d = dropAt(node, { P: f.Pf, Q: f.Qf }, () => true); return Number.isFinite(d) ? fmtPressure(d, 1, false) : '—'; }
      if (lens === 'delta' || lens === 'since') return fmtChange(changeAt(node, P, { refP: cel.lens.sinceReference }));   // (UI review 4 Dec, B-02: the change the key names)
      if (lens === 'heat') { const h = heatAt(node, P, { refP: cel.lens.sinceReference }); return Number.isFinite(h) ? fmtPressure(h, 1, false) : '—'; }
      return fmtPressure(P, 1, false);
    };
    /** The stations' readings, from the engine's newest frame (written when a number changes, at most four times a second). */
    const writeValues = (force: boolean, now = clock.now()) => {
      if (!force && now - lastValues < VALUE_EVERY_MS) return;
      lastValues = now;
      const f = latest.frame;
      for (const [id, p] of placed) {
        const m = metas.get(id);
        if (m?.kind === 'res') {   // (a resistor's ratio eases: its reading is written in place, the layout signature holds only its width, resSig)
          const e = els.get(id), v = resText(cel.resistorsNow[m.res!] ?? 1);
          if (e?.val && e.valText !== v) writeVal(e, v);
          continue;
        }
        if (!m || m.kind !== 'station') continue;
        const e = els.get(id);
        if (!e?.val) continue;
        const i = NODE_AT.get(m.node!), v = f && i !== undefined ? circuitReading(m.node!, f, i) : '';
        const show = m.forms[Math.min(p.form, m.forms.length - 1)]!.value && useBlood.getState().chips ? v : '';   // (Pressure values off: the name only, as 2D's `.chips-off .lb-val`)
        if (e.valText !== show) writeVal(e, show);
      }
    };

    /** Everything that decides what the words say and where they may stand but the map's place on the screen (a pan only carries them). */
    /** The blood in a vessel (an edge id) runs backwards now, against the healthy patient's direction (vel-normal flowReversed: the Direction lens's own rule). */
    const reversedNow = (edge: string): boolean => {
      const f = latest.frame, ref = patient.reference, k = f && hasVessel(edge) ? indexOf(edge) : -1;
      return !!f && k >= 0 && flowReversed(f.Qf[k] ?? 0, ref ? (ref.Q[k] ?? 0) : 0);
    };
    const layoutSig = (): string => {
      const { vp, boxes } = useUi.getState();
      // (which stations and lanes carry the reversal mark: a vein that turns back gives its name the mark, and the box takes it)
      const revs = [...Object.keys(CIRCUIT_LABELS).filter((id) => { const v = stationById(id)?.vessel; return !!v && reversedNow(v); }), ...[...COURSES.keys()].filter(reversedNow)].join(',');
      const res = cel.resistorsNow;
      return [vp.w, vp.h, cel.circuit.upright, [...cel.stationsOf.keys()].filter((id) => cel.stationOn(id)).join(','), Object.keys(CIRCUIT_LABELS).length,
        COURSES.size, resSig(res), Math.round(cel.resistors.widthNow('rLiver')), Math.round(cel.resistors.widthNow('rColl')), Math.round(cel.resistors.widthNow('rGut')),
        levelFor(useShell.getState().figure.labelLevel, useLabels.getState().presenting), [...useLabels.getState().named].join(','), usePick.getState().picked, Math.round(cel.handZoom * 20), boxKey(rectToBox(boxes.free)), blockers().map(boxKey).join(';'),
        calloutClaims.leads.map((l) => l.map(Math.round).join(',')).join(';'), [...COURSES.keys()].filter((id) => cel.vesselDrawn(id)).length, lookRef.current, revs,
        changeWidest()].join('|');
    };
    const hand = new HandWatch();
    const tick = () => {
      const now = clock.now(), dt = last < 0 ? 16 : Math.min(clock.hitchCap(100), now - last);
      last = now;
      const onMap = cel.view === 'circuit' && cel.circuit.t >= 1 && !cel.circuit.moving;
      // two points of the map: where the picture stands (the words ride it while the camera moves it, and are placed again once it is still)
      cel.mapPoint(700, 400, tmp); pa.x = tmp.x; pa.y = tmp.y;
      cel.mapPoint(800, 400, tmp); pb.x = tmp.x; pb.y = tmp.y;
      cel.mapPoint(800, 500, tmp); pc.x = tmp.x; pc.y = tmp.y;   // (four corners of a square on the plate: the words ride its perspective exactly under a tilt, ride.ts)
      cel.mapPoint(700, 500, tmp); pd.x = tmp.x; pd.y = tmp.y;
      const g = gate.step({
        now, dt, on: onMap, moving: cel.rig.isMoving, byHand: hand.step(cel.rig.handView, cel.rig.isMoving), a: pa, b: pb, c: pc, d: pd, layout: layoutSig,
        place: solveNow, resume, snap: (id) => { const e = els.get(id); if (e) ghosts.snap(id, e); }, view, walls: blockers,
      });
      alpha = g.alpha;
      if (alpha > 0) writeValues(false, now);
      // (the dot rides the picture; the words keep their place beside it until the picture is still, then the ones that must move cross over: ride.ts CaptionRide)
      paintFrame(g.draws, els, ghosts, (id) => !!metas.get(id)?.rot);
      const busy = g.busy;
      if (busy && !hold) hold = clock.hold('circuit-captions', DOM);
      else if (!busy && hold) { hold.release(); hold = null; }
    };
    const off = clock.on('tags', tick, 1, { name: 'CircuitCaptions' });
    // (a store change only asks for a frame: everything these captions depend on is in the layout signature, which is compared at rest. They used to force a new placement on ANY change of the shell
    //  store, and the shell store changes all the time, so the words faded out and in again and again: the flashing. Only what the signature cannot see, a font or a measure, forces one.)
    const offLabels = useLabels.subscribe(() => { clock.invalidate('circuit-captions'); });
    const offLens = useLens.subscribe(() => { clock.invalidate('circuit-captions'); });   // (a signed change reserves its sign: changeWidest)
    const offPick = usePick.subscribe(() => { clock.invalidate('circuit-captions'); });
    const offShell = useShell.subscribe(() => { clock.invalidate('circuit-captions'); });
    const offUi2 = useUi.subscribe((s, p) => { if (s.boxes !== p.boxes) { clock.invalidate('circuit-captions'); } });
    const measureReset = () => { measure.reset(); gate.invalidate(); clock.invalidate('circuit-captions'); };
    const offFonts = onFontsArrive(measureReset);   // (the words measured in a stand-in face are measured again as the face arrives, however late: 19 Dec review C-1)
    return () => {
      offFonts(); off(); offLens(); offClaims(); offCredit(); offLabels(); offPick(); offShell(); offUi(); offUi2(); offChrome(); hold?.release(); ghosts.clear();
      for (const e of els.values()) { e.root.remove(); e.lead?.remove(); }
    };
  }, []);

  return <div ref={layer} className="lb-layer cc-layer" aria-hidden="true" />;
}

const boxKey = (b: Box): string => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`;
