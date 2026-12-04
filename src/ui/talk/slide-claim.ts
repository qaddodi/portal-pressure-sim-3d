// What a slide's cards write into shared state while they stand: the devices an instrument puts on the figure (the ultrasound probe, the FibroScan probe, the scope), the numbers it is pinned to,
// the buttons' patch, the HVPG card's Next/Back. A card that LEAVES stays mounted until its exit ends, which is after the card that came in has mounted and written its own. Each card used to clear
// what it had written when it unmounted, so on a slide whose instrument is the same kind as the one before (Doppler 2 of 3, then the hepatic vein's) the old card's cleanup, running last, took the new
// slide's probe off the figure again (owner, 21 Nov, iPhone: "No US probe" on "Hepatic vein flow is phasic"). The rule: the card that claimed last owns the state; a claim's release clears only while it is
// still the latest of its kind, so a leaving card never undoes the one that arrived.
import { useProbes } from '../../scene/devices/probes/state.ts';
import { useDopplerProbe, setDopplerProbe, type Gate } from '../tests/doppler/probe-state.ts';
import { useTests, type FibroOrgan } from '../tests/store.ts';

const latest = new Map<string, number>();
let n = 0;

/** Claims `kind` of the slide state for the card that calls it. The returned release runs `clear` only if no later card has claimed that kind since (it is a no-op for a card that has been replaced). */
export function claimSlide(kind: string, clear: () => void): () => void {
  const me = ++n;
  latest.set(kind, me);
  return () => { if (latest.get(kind) === me) { latest.delete(kind); clear(); } };
}

/** The instrument devices a slide's data card asks the figure for (bind-tests.ts keeps them on whatever the Tests card does). Returns the release for the card's effect. */
export function holdSlideDevices(on: { doppler: boolean; fibro: boolean; endoscope: boolean; points: boolean }): () => void {
  const p = useProbes.getState();
  p.setSlide({ doppler: on.doppler, fibro: on.fibro, endoscope: on.endoscope }); p.setDopplerPoints(on.points);
  return claimSlide('devices', () => { const q = useProbes.getState(); q.setSlide({ doppler: false, fibro: false, endoscope: false }); q.setDopplerPoints(false); });
}

/** The Tests card's own choices a slide's instrument card overwrites while it stands (the Doppler's vessel and stent gate, the FibroScan's organ): taken once, before the first slide
 *  card writes, and null while no slide card holds them. */
let testsOwn: { probe: string; gate: Gate | null; fibro: FibroOrgan } | null = null;

/**
 * A slide's instrument card sets the Tests card's vessel, gate and organ to the slide's (`write`), and gives them back when it leaves. The slide's choice used to stay behind: after a
 * spleen FibroScan slide or a stent-gate Doppler slide the Tests card opened on the slide's organ and vessel, not on its own (4 Dec 2026 bug hunt L-4; the deleted per-slide tune had
 * held them apart). The Tests card's own choices are taken before the first slide card writes and put back when the last one leaves; from one instrument slide to the next nothing is
 * put back in between, so the arriving slide's choice is never undone (the claim rule above). `clear` is the card's own patch, cleared with it.
 */
export function claimSlideOptions(write: () => void, clear: () => void): () => void {
  if (!testsOwn) { const d = useDopplerProbe.getState(); testsOwn = { probe: d.probe, gate: d.gate, fibro: useTests.getState().fibro }; }
  write();
  return claimSlide('options', () => {
    clear();
    const own = testsOwn;
    testsOwn = null;
    if (!own) return;
    setDopplerProbe(own.probe); useDopplerProbe.getState().setGate(own.gate); useTests.getState().setFibro(own.fibro);
  });
}
