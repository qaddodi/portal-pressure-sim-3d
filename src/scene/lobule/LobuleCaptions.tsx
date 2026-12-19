// The lobule's words over the canvas: the zone names and the stations (portal venule, sinusoids, central vein with their pressures, the arteriole, the ductule, the lymph), as DOM in the figure's one
// label type (labels/labels.css), placed by the one label solver from the items captions.ts builds, moved by the clock (transform and opacity only). As every figure label they ride the picture while the camera pans or zooms it,
// are placed again once it is still, and each one that must move crosses over by itself (labels/ride.ts CaptionRide: the one way every view's captions stand and move).
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import '../labels/labels.css';
import '../circuit/captions.css';
import { clock, DOM } from '../../clock/frame.ts';
import { readModel } from './read-model.ts';
import { useLookId } from '../../looks/use-look.ts';
import { figureTopNow } from '../../ui/layout/figure-top.ts';
import { useUi, talkRects } from '../../ui/ui-store.ts';
import { levelFor } from '../labels/free-set.ts';
import { useShell } from '../../ui/shell/store.ts';
import { useFigure, useLabels } from '../labels/store.ts';
import { cel } from '../api.ts';
import { type Box, leaderGeom, rectToBox } from '../labels/geometry.ts';
import { makeMeasure } from '../labels/LabelLayer.tsx';
import { type Placement, STAY, solveSteps } from '../labels/solver.ts';
import { restyle, writeTone } from '../labels/roll.ts';
import { toneCss } from '../../ui/deck/figure-plan.ts';
import { ZONE_NUM_K, LS, baselineAt, fontPx, lobuleTypeVars, lookVars } from '../labels/type.ts';
import { lymphSays, unitSays } from '../labels/unit-rule.ts';
import { LYMPH_UNIT } from '../../ui/charts/fluid/lymph-day.generated.js';
import { stainGoal } from './trichrome.ts';
import { sinusoidUnsettled } from './model.ts';
import { shutTracts } from './tract-venule.ts';
import { type CapMeta, LOBULE_LEADERS, buildLobuleCaptions, lobuleLabelView, readingSig, readingText, zoneMarkPlan, zoneMarksShown, ZoneMarksDom } from './captions.ts';
import { MICRO_UNIT, microLensOf } from './lens-reading.ts';
import { useFootNote } from '../../shared/foot-note.ts';
import { creditClaim } from '../labels/credit-claim.ts';
import { chromeClaims } from '../labels/chrome-claims.ts';
import { calloutClaims } from '../labels/callout-claims.ts';
import { lobuleLines } from '../labels/lobule-lines.ts';
import { PAIR_AT, pinAbove } from '../labels/pair.ts';
import { CaptionGhosts, CaptionRide, SolveJob, captionsShareMs, paintFrame, type Placed, type Spot } from '../labels/ride.ts';
import { HandWatch } from '../labels/hand-watch.ts';
import { onFontsArrive } from '../../shared/fonts-arrive.ts';

interface El {
  tone: string; root: HTMLElement; name: HTMLElement; val: HTMLElement | null; lead: HTMLElement | null; ring: HTMLElement | null; ringTx: string; tx: string; text: string; valText: string; size: string
}
const NO_WAS: ReadonlyMap<string, Placement> = new Map();
const boxKey = (b: Box): string => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`;

export function LobuleCaptions() {
  const layer = useRef<HTMLDivElement>(null);
  const lookId = useLookId();
  const lookRef = useRef(lookId); lookRef.current = lookId;
  const retype = useRef<() => void>(() => {});
  useEffect(() => { retype.current(); }, [lookId]);

  useEffect(() => {
    const root = layer.current!;
    const measure = makeMeasure();
    const els = new Map<string, El>();
    const v3 = new Vector3(), pt = { x: 0, y: 0 }, w3: [number, number, number] = [0, 0, 0];
    let placed = new Map<string, Placement>(), metas = new Map<string, CapMeta>();
    const zoneMarks = new ZoneMarksDom(root);
    const gate = new CaptionRide(), ghosts = new CaptionGhosts(root), pa = { x: 0, y: 0 }, pb = { x: 0, y: 0 }, pc = { x: 0, y: 0 }, pd = { x: 0, y: 0 };
    let alpha = 0, last = -1, hold: { release(): void } | null = null;

    const putVars = () => {
      const { vp } = useUi.getState();
      for (const [k, v] of Object.entries({ ...lobuleTypeVars(vp), ...lookVars(lookRef.current, vp) })) root.style.setProperty(k, v);
      root.style.setProperty('--cc-ink', (LS.LOOKS as Record<string, Record<string, string>>)[lookRef.current]!['text-3']!);
      gate.invalidate();
    };
    putVars();
    retype.current = putVars;
    const offUi = useUi.subscribe((s, p) => { if (s.vp !== p.vp) putVars(); });

    const proj = (x: number, y: number): [number, number] => {
      cel.lobule.anchorAt(x, y, w3);
      cel.rig.project(v3.set(w3[0], w3[1], w3[2]), pt);
      return [pt.x, pt.y];
    };
    const projCell = (x: number, y: number): [number, number] => {
      cel.lobule.anchorCell(x, y, w3);
      cel.rig.project(v3.set(w3[0], w3[1], w3[2]), pt);
      return [pt.x, pt.y];
    };
    const view = (): Box => lobuleLabelView(useUi.getState().vp, figureTopNow(), cel.rig.targetRoom);
    const blockers = (): Box[] => {
      const out = talkRects(useUi.getState().boxes).map(rectToBox);
      // (The slide's callout ("Resistance") stands first, at the point the slide names, and the names keep off its words, as the Circuit's captions do: the words
      //  of "Resistance" lay over "Hepatic arteriole" and its leader on slide 4.2, 23 Nov)
      // (the app's own chrome too: the Tests card, a playing case's cards and bar, the pills, the foot note while it shows, labels/chrome-claims.ts)
      return [...out, ...calloutClaims.boxes, ...creditClaim.boxes, ...chromeClaims.boxes];
    };

    // (a ring callout's room: the names' boxes keep off it, the dots it rings stand inside it and keep their names. callout-claims.ts `rings`)
    const rings = (): readonly Box[] => calloutClaims.rings;

    const make = (id: string, m: CapMeta): El => {
      const r = document.createElement('div');
      r.className = `lb cc cc-${m.kind}`;
      r.dataset.target = m.target;
      const name = document.createElement('span'); name.className = 'lb-name'; r.appendChild(name);
      let val: HTMLElement | null = null, lead: HTMLElement | null = null, ring: HTMLElement | null = null;
      val = document.createElement('span'); val.className = 'lb-val'; r.appendChild(val);   // (a zone's too: the oxygen lens prints the saturation after its name)
      if (m.kind === 'station') {
        lead = document.createElement('i'); lead.className = 'lb-lead'; root.appendChild(lead);
        // (2D draws the dot on what each name names, leader or none; a lobule unit's vein is ringed by the unit's own ink, unit-ink.ts)
        if (m.ring !== false) { ring = document.createElement('i'); ring.className = 'lb-anchor'; root.appendChild(ring); }
      }
      root.appendChild(r);
      const e: El = { tone: '', root: r, name, val, lead, ring, ringTx: '', tx: '', text: '', valText: '', size: '' };
      els.set(id, e);
      return e;
    };

    /** a slide is on */
    const onSlide = () => useLabels.getState().presenting;
    /** the key in force: a slide's (none while it leans out for the teaching card), or in free play the lens itself (labels/unit-rule.ts unitSays) */
    const unitEnv = () => ({ presenting: onSlide(), key: useLabels.getState().key, lens: cel.lobule.currentLens });
    /** a pressure says mmHg unless the key in force already says it; lymph says mL/day (no key counts in it) */
    const pUnit = () => unitSays(unitEnv(), MICRO_UNIT[lensNow()]);
    const lUnit = () => lymphSays(unitEnv(), LYMPH_UNIT);
    /** what the three stations print: the quantity the lens in force colours by (lens-reading.ts; his pick 4 Dec, "The drop the key names"), counted from the reference the ink counts from */
    // (under Oxygen with the Zones layer on, the zones' names carry the saturations the lens colours by: the stations then keep their pressures, as Lobule 2 teaches,
    //  never a second copy of zone 1's number)
    const lensNow = () => { const l = microLensOf(cel.lobule.currentLens); return l === 'oxygen' && cel.lobule.currentLayers.zones ? 'pressure' : l; };
    const refNow = () => cel.lobule.inkContext()?.ref ?? null;
    /** The placement of the names on the picture as it stands, in steps (ride.ts SolveJob: a frame takes its share of them; the answer is the one the whole solve gives, only later). */
    const placeSteps = function* (was: ReadonlyMap<string, Placement>): Generator<void, Placed, void> {
      const { vp } = useUi.getState();
      const level = levelFor(useShell.getState().figure.labelLevel, useLabels.getState().presenting);
      const m = readModel(cel.lobule.inkContext()?.model) ?? null;
      const L = cel.lobule.currentLayers;
      const vw = view(), bl = blockers(), fig = useFigure.getState();
      const ROOM = 64;   // (a tract takes the names only with room round it for them: the venule at least this far inside the view)
      const inView = (x: number, y: number) => x > vw.x0 + ROOM && x < vw.x1 - ROOM && y > vw.y0 + ROOM && y < vw.y1 - ROOM && !bl.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
      const capLayers = { zones: L.zones, lymph: L.lymph, stain: stainGoal(L) !== null, zonemarks: !!L.zonemarks };
      const built = buildLobuleCaptions({
        proj, projCell, vp, measure, net: cel.lobule.net, layers: capLayers, oxygen: cel.lobule.currentLens === 'oxygen', hide: !m, lymphOff: !!m && sinusoidUnsettled(m),
        shut: shutTracts(m?.psvdU ?? 0), inView,
        unit: lUnit(), pUnit: pUnit(), lens: lensNow(), must: new Set(useFigure.getState().reads), lobuleUnit: cel.lobule.unitDrawn,
      });
      yield;
      const items = level === 'none' ? built.items.filter((it) => it.id.startsWith('z:')) : built.items;
      // (the pair of readings, labels/pair.ts: the Sinusoids name stands straight above its ring, over the vessel,
      //  as the slide's callout stands below its own ring on the same sinusoid; the rest of the names keep off it.
      //  Where no place above is clear it goes to the solver, which keeps its number wherever it stands.)
      const hasPair = fig.cards.some((c) => 'lobule' in c.anchor && c.anchor.lobule === PAIR_AT);
      const paired = level !== 'none' && fig.reads.includes('sin') && hasPair;
      const sinIt = paired ? items.find((it) => it.id === 'sin') : undefined, sinForm = sinIt?.forms[0];
      const above = sinIt && sinForm ? pinAbove({ x: sinIt.ax, y: sinIt.ay }, sinForm, vw, bl) : null;
      const pinned: Placement | null = above && sinIt && sinForm
        ? { id: 'sin', form: 0, dx: above.box.x0 - sinIt.ax, dy: above.box.y0 - sinIt.ay, w: sinForm.w, h: sinForm.h, leader: true, au: sinIt.au } : null;
      // (each name that shows weighs where it stands: it moves only for a spot better by STAY, as the Anatomy's names do)
      const withWas = (it: (typeof items)[number]) => { const w = was.get(it.id); return w ? { ...it, was: { form: w.form, dx: w.dx, dy: w.dy, au: w.au } } : it; };
      // (`?capwhy`: the solver also counts, for each name, what threw out its near spots, so a run can say why a name was left out)
      const why = typeof location !== 'undefined' && /[?&]capwhy\b/.test(location.search) ? new Map<string, Record<string, number>>() : undefined;
      const out = yield* solveSteps({
        items: (pinned ? items.filter((it) => it.id !== 'sin') : items).map(withWas), view: vw, lines: built.lines, keep: built.keep,
        ...LOBULE_LEADERS, blockers: above ? [...bl, above.claim] : bl, encircled: rings(), leads: calloutClaims.leads.map((l) => [l[0], l[1], l[2], l[3]]), stay: was.size ? STAY : 0,
        ...(why ? { why } : {}),
      });
      if (why) {
        const r = (b: Box) => [b.x0, b.y0, b.x1, b.y1].map(Math.round);
        const anchors = Object.fromEntries(items.map((it) => [it.id, [Math.round(it.ax), Math.round(it.ay)]]));
        const talk = talkRects(useUi.getState().boxes).map((x) => r(rectToBox(x)));
        const walls = { talk, callouts: calloutClaims.boxes.map(r), credit: creditClaim.boxes.map(r), chrome: chromeClaims.boxes.map(r) };
        console.info('[lobule-captions] why:', JSON.stringify({ vp, tri: built.tri, dropped: out.dropped, hidden: out.hidden, anchors, why: Object.fromEntries(why), walls }));
      }
      if (pinned) out.placed.push(pinned);
      if (typeof location !== 'undefined' && /[?&]capwhy\b/.test(location.search)) console.info('[lobule-captions] solved:', JSON.stringify({ items: items.length, placed: out.placed.length, view: vw, room: cel.rig.targetRoom, fit: cel.rig.fitRoom, hand: cel.rig.handView, moving: cel.rig.isMoving, corners: [pa, pb, pc, pd], walls: bl.length }));
      lobuleLines.set(built.lines);   // (the slide's ring callout stands its words clear of these courses: figure-cards.ts placeClear)
      const next = new Map(out.placed.map((p) => [p.id, p]));
      const spots = new Map<string, Spot>();
      for (const [id, p] of next) { const it = items.find((x) => x.id === id); if (it) spots.set(id, { p, ax: it.ax, ay: it.ay }); }
      const write = () => {
        placed = next;
        metas = built.meta;
        itemsNow = new Map(items.map((it) => [it.id, it]));
        for (const [id, p] of placed) {
          const mt = metas.get(id)!;
          const e = els.get(id) ?? make(id, mt);
          const f = mt.forms[Math.min(p.form, mt.forms.length - 1)]!;
          // (the words first: a caption that is showing crosses over to its new words from the caption as it stood; an empty one takes no room: labels.css `:empty`)
          if (e.text !== f.name) restyle(e.root, () => { e.text = f.name; e.name.textContent = f.name; }, e.text ? alpha : 0);   // (a caption with no words yet has nothing to cross over from)
          const size = `${p.w}x${p.h}|${p.form}`;
          if (e.size !== size) {
            e.size = size;
            e.root.style.width = `${Math.round(p.w * 100) / 100}px`; e.root.style.height = `${Math.round(p.h * 100) / 100}px`;
            e.root.dataset.form = f.name ? '0' : '2';
            e.root.style.setProperty('--b', `${Math.round(baselineAt(p.h, LS.PAD.y) * 100) / 100}px`);
            if (mt.kind === 'zone' && id.startsWith('z:')) e.name.style.fontSize = `${fontPx(10.5, vp)}px`;   // (a unit's name, u:name, is a name's size)
          }
          // (a station the slide shows its reading for takes the colour the slide's words give it, with its leader and ring: they cross over to it, never step)
          const tone = mt.kind === 'station' && fig.lit.includes(id) && fig.readsTone ? toneCss(fig.readsTone) : '';
          if (e.tone !== tone) {
            e.tone = tone;
            restyle(e.root, () => writeTone(e.root, tone), e.text ? alpha : 0);
            for (const part of [e.lead, e.ring]) if (part) restyle(part, () => writeTone(part, tone), Number(part.style.opacity) || 0);
          }
          e.root.setAttribute('aria-label', mt.label);
          if (e.val) {
            const v = !f.value ? '' : m ? readingText(mt.read, m, false, lUnit(), pUnit(), lensNow(), refNow()) : '?';
            if (e.valText !== v) { e.valText = v; e.val.textContent = v; }
          }
        }
      };
      return { spots, write };
    };
    let job: SolveJob<Placed> | null = null;
    const resume = (): Placed | null => { const r = job ? job.run(captionsShareMs()) : null; if (r) job = null; return r; };
    const solveNow = (was: ReadonlyMap<string, Placement> = NO_WAS): Placed | null => { job = new SolveJob(placeSteps(was)); return resume(); };
    let itemsNow = new Map<string, import('../labels/solver.ts').Item>();

    /** The readings as the model has them now, written in place into the names that stand (no solve, no fade): the numbers move with the pulse and the treatments, the places do not. */
    const refreshReadings = () => {
      const m = readModel(cel.lobule.inkContext()?.model) ?? null;
      for (const [id, p] of placed) {
        const mt = metas.get(id), e = els.get(id);
        if (!mt || !e?.val) continue;
        const f = mt.forms[Math.min(p.form, mt.forms.length - 1)]!;
        const v = !f.value ? '' : m ? readingText(mt.read, m, false, lUnit(), pUnit(), lensNow(), refNow()) : '?';
        if (e.valText !== v) { e.valText = v; e.val.textContent = v; }
      }
    };

    /** Everything that decides what the words say and where they may stand but the picture's place on the screen (a pan only carries them). */
    /** What the slide asks of the names: which stand with their reading, and which take the callout's colour. */
    const figSig = (): string => { const f = useFigure.getState(); return `${f.reads.join()}/${f.readsTone}/${f.lit.join()}`; };
    const layoutSig = (): string => {
      const { vp, boxes } = useUi.getState();
      const L = cel.lobule.currentLayers, m = readModel(cel.lobule.inkContext()?.model);
      return [vp.w, vp.h, L.zones, !!L.zonemarks, L.lymph, cel.lobule.unitDrawn?.id ?? '', levelFor(useShell.getState().figure.labelLevel, useLabels.getState().presenting), boxKey(rectToBox(boxes.free)), blockers().map(boxKey).join(';'), boxKey(view()), calloutClaims.rings.map(boxKey).join(';'), calloutClaims.leads.map((l) => l.map(Math.round).join(',')).join(';'), lookRef.current,
        readingSig(m, lUnit(), pUnit(), lensNow(), refNow()), [...shutTracts(m?.psvdU ?? 0)].join(), lUnit(), pUnit(), figSig(),
        cel.lobule.currentLens === 'oxygen'].join('|');   // (the readings' widths, never their values: a value that moves a tenth is written in place, refreshReadings, and sends nothing through a fade)
    };
    const hand = new HandWatch();
    const tick = () => {
      const now = clock.now(), dt = last < 0 ? 16 : Math.min(clock.hitchCap(100), now - last);
      last = now;
      // (a dive still waiting for the lobule's parts has set the view and shown the lobule while the camera has not left the body: the plate then projects somewhere tiny and the words were placed against that, none standing,
      //  and the empty answer was kept. Names are placed only once the camera is on its way or there: `diveHeld` is the signal that the shot they belong to has not been flown to yet)
      const on = cel.view === 'lobule' && cel.lobule.group.visible && !cel.diveHeld && cel.fieldLock() < 0.5;   // (the wide field frame has no lobule in focus to name)
      // (four corners of a square on the plate: the dots ride the plate's own perspective, exact under a tilt, ride.ts)
      // (Off: the corners stay where they were last read. They were set to 0, so a name still fading out as the view went away was carried by a collapsed quad to the screen's corner, 700 to 1300 px in one
      //  frame at half opacity: Presinusoidal stop 7, 21 Nov audit.)
      if (on) { const a = proj(0, 0), b = proj(1, 0), c = proj(1, 1), d = proj(0, 1); pa.x = a[0]; pa.y = a[1]; pb.x = b[0]; pb.y = b[1]; pc.x = c[0]; pc.y = c[1]; pd.x = d[0]; pd.y = d[1]; }
      const g = gate.step({
        now, dt, on, moving: cel.rig.isMoving, byHand: hand.step(cel.rig.handView, cel.rig.isMoving), a: pa, b: pb, c: pc, d: pd, layout: layoutSig,
        place: solveNow, resume, snap: (id) => { const e = els.get(id); if (e) ghosts.snap(id, e); }, view, walls: () => [...blockers(), ...rings()],
      });
      if (g.solved) { if (typeof location !== 'undefined' && /[?&]capwhy\b/.test(location.search)) console.info('[lobule-captions] re-placed:', gate.gate.why, gate.gate.whySig); } else if (g.alpha > 0) refreshReadings();
      alpha = g.alpha;
      // (the zone marks, a slide's numbers 1 2 3 with arrows between: stood on the picture each frame,
      //  shown only while all three are in the room and clear of every card, faded with the captions)
      let zmPlan: ReturnType<typeof zoneMarkPlan> | null = null, zmGoal = 0;
      if (on && cel.lobule.currentLayers.zonemarks) {
        const { vp } = useUi.getState();
        zmPlan = zoneMarkPlan(proj, fontPx(LS.NAME.size, vp) * ZONE_NUM_K * 0.6);
        zmGoal = zoneMarksShown(zmPlan, view(), blockers()) ? g.alpha : 0;
      }
      zoneMarks.paint(dt, zmPlan, zmGoal);
      // (the dot rides the picture; the words keep their place beside it until the picture is still, then the ones that must move cross over: ride.ts CaptionRide)
      paintFrame(g.draws, els, ghosts);
      const busy = g.busy || zoneMarks.busy;
      if (busy && !hold) hold = clock.hold('lobule-captions', DOM);
      else if (!busy && hold) { hold.release(); hold = null; }
    };
    const off = clock.on('tags', tick, 1, { name: 'LobuleCaptions' });
    // (a store change only asks for a frame: everything the words depend on is in the layout signature, compared at rest. They used to force a new placement on ANY change of the shell store, which
    //  changes all the time, so the names faded out and in again and again: the flashing, 20 Nov. Only what the signature cannot see, a font or the type variables, forces one.)
    const wake = () => { clock.invalidate('lobule-captions'); };
    const refont = () => { measure.reset(); gate.invalidate(); clock.invalidate('lobule-captions'); };
    const offShell = useShell.subscribe(wake);
    const offUi2 = useUi.subscribe((s, p) => { if (s.boxes !== p.boxes) wake(); });
    const offFoot = useFootNote.subscribe(wake);
    const offClaims = calloutClaims.subscribe(wake);
    const offChrome = chromeClaims.subscribe(wake);
    const offReads = useFigure.subscribe((s, p) => { if (s.reads !== p.reads || s.readsTone !== p.readsTone || s.lit !== p.lit) wake(); });
    const offFonts = onFontsArrive(refont);   // (each batch of fonts, however late it began: 19 Dec review C-1)
    return () => {
      offFonts(); off(); offShell(); offUi(); offUi2(); offFoot(); offClaims(); offChrome(); offReads(); lobuleLines.set([]);
      hold?.release(); ghosts.clear(); zoneMarks.dispose(); for (const e of els.values()) { e.root.remove(); e.lead?.remove(); e.ring?.remove(); } };
  }, []);

  return <div ref={layer} className="lb-layer cc-layer" aria-hidden="true" />;
}
