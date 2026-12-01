// The Tests card drives the devices: the Doppler tab puts the ultrasound probe on the figure, FibroScan puts its probe on the organ the exam reads, Endoscopy puts the scope down the esophagus.
// Open and on that instrument means on; closing the card or going to another instrument takes the device away (it eases out). The panes set the rest (the probed vessel, the scope's mode) through `useProbes`.
import { useTests } from '../../../ui/tests/store.ts';
import { useProbes, type DopplerSeg } from './state.ts';
import { useScope } from '../../../ui/tests/endo/scope-state.ts';
import { MEASURES } from '../../procedures/copied/proc-anim.js';
import { EDGES, isStent, stentGate } from '../../../engine/hales/portal/topology.js';
import { shownParams } from '../../../engine/index.ts';
import { useDopplerProbe } from '../../../ui/tests/doppler/probe-state.ts';
import { useUi } from '../../../ui/ui-store.ts';
import { useTestsRoom } from '../../../ui/tests/room.ts';
import { clock } from '../../../clock/frame.ts';
import { DEFAULT_TUNE, useWidgets } from '../../../ui/widgets/store.ts';

/** Starts following the Tests card; returns the remover. */
export function bindTests(): () => void {
  const sync = (): void => {
    const t = useTests.getState(), p = useProbes.getState(), w = useWidgets.getState();
    // (an instrument a deck slide has up keeps its device on the figure however the Tests card changes: p.slide, written by ui/talk/ToolCard.tsx)
    // (a widget card puts its device on the figure only while it is the card in use, never while pinned: docs/approved/card-controls.md 2.1; its card id is the pane's id)
    const tests = (pane: string): boolean => t.open && t.pane === pane;
    const on = (pane: string, slide: boolean): boolean => slide || tests(pane) || w.inUse === pane;
    if (p.doppler.on !== on('doppler', p.slide.doppler)) p.setDoppler({ on: on('doppler', p.slide.doppler) });
    // (the organ the exam reads: the Tests card's while it is on FibroScan, else the card in use's own, from its back)
    const organ = !tests('fibroscan') && w.inUse === 'fibroscan' ? (w.tune.fibroscan?.organ ?? DEFAULT_TUNE.fibroscan.organ) : t.fibro;
    if (p.fibro.on !== on('fibroscan', p.slide.fibro) || p.fibro.organ !== organ) p.setFibro({ on: on('fibroscan', p.slide.fibro), organ });
    if (p.endoscope.on !== on('endoscopy', p.slide.endoscope)) { const want = on('endoscopy', p.slide.endoscope); p.setEndoscope(want ? { on: true, place: false } : { on: false }); }   // (the card's own scope travels in: it never takes a slide's `place`)
  };
  // the Doppler pane's vessel and sample gate (a stent's third) place the probe
  const syncDop = (): void => {
    // (the third of a stent the gate stands at: 'site' is the stent's tightest narrowing, no gate the mid stent; 2D stentGate. A vessel that is no stent has none.)
    const d = useDopplerProbe.getState(), edge = (EDGES as { id: string }[]).find((e) => e.id === d.probe);
    const seg: DopplerSeg = isStent(edge) ? (stentGate(d.gate, shownParams(), d.probe) as DopplerSeg) : null, p = useProbes.getState().doppler;
    if (p.edge !== d.probe || p.seg !== seg) useProbes.getState().setDoppler({ edge: d.probe, seg });
  };
  // the Endoscopy pane's work: the EUS measurement sends the needle to the station its step names (a band press does nothing to the scope: no cap, no ring, no move)
  const syncScope = (): void => {
    const e = useScope.getState(), p = useProbes.getState().endoscope;
    const steps = (MEASURES as unknown as { eus: { steps: [string][] } }).eus.steps;
    const station: 'pv' | 'hv' = e.step >= 0 && steps[e.step]?.[0] === 'hv' ? 'hv' : 'pv';
    const mode = e.eus === 'run' ? 'eus' : 'scope';
    if (p.mode !== mode || p.station !== station) useProbes.getState().setEndoscope({ mode, station });
  };
  sync(); syncDop(); syncScope();
  // the cards the devices keep clear of moved (a slide's card, the Tests card's place, the bars): they look again (the 2D probe reads the page's boxes four times a second)
  const offBoxes = useUi.subscribe((s, p) => { if (s.boxes !== p.boxes || s.vp !== p.vp) clock.invalidate('probe-cards'); });
  const offRoom = useTestsRoom.subscribe((s, p) => { if (s.place !== p.place) clock.invalidate('probe-cards'); });
  const offs = [useTests.subscribe(sync), useWidgets.subscribe((s, prev) => { if (s.inUse !== prev.inUse || s.tune !== prev.tune) sync(); }), useProbes.subscribe((s, prev) => { if (s.slide !== prev.slide) sync(); }), useDopplerProbe.subscribe(syncDop), useScope.subscribe(syncScope), offBoxes, offRoom];
  return () => { offs.forEach((f) => f()); };
}
