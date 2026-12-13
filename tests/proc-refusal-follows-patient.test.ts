// A procedure card's refusal ("There is no splenorenal shunt.") is the spec's word for the patient who stands now. A slide opened from a link or a jump is first met by the patient that stood before it
// (its own arrives with the engine's next frame), so a refusal worked out once at arrival stayed on the card, and the step walk (proc-walk.ts nextMove) refused to play a patient who has the shunt:
// Encephalopathy 8 ("procedure-cannot-play in model: There is no splenorenal shunt."). The link works it out again when the patient's parameters move. No browser: the link is run on the stores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('the refusal on a procedure card follows the patient: gone when the shunt arrives, back when it goes', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { useProc, clearProc } = await server.ssrLoadModule('/src/ui/deck/procs-state.ts');
    const { linkProcs } = await server.ssrLoadModule('/src/ui/deck/procs-link.ts');
    const { setParams } = await server.ssrLoadModule('/src/engine/store.ts');
    const { defaultParams } = await server.ssrLoadModule('/src/engine/hales/portal/scenario.js');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { stopsOf, first, next, isLast, viewAt } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const deck = await reg.loadBuiltin('encephalopathy');
    const stops = stopsOf(deck);
    let at = null as unknown;
    for (let pos = first(), guard = 0; guard < 500; pos = next(stops, pos), guard++) {
      const st = stops[pos.stop], v = st.kind === 'slide' ? viewAt(stops, pos) : null;
      if (st.kind === 'slide' && st.slide.id === 'plug' && v?.words === 'teach') { at = pos; break; }
      if (isLast(stops, pos)) break;
    }
    assert.ok(at, 'the encephalopathy talk has its plug slide');
    const patient = (shunt: boolean) => { const p = structuredClone(defaultParams()); p.spontaneous = { ...(p.spontaneous ?? {}), C6: shunt }; p.occluded = { ...(p.occluded ?? {}), C6: false }; return p; };
    // the slide is opened while the previous patient (no shunt) still stands
    setParams(patient(false));
    clearProc();
    useUi.setState({ deck, stops, pos: first() });
    const off = linkProcs();
    try {
      useUi.setState({ pos: at });
      assert.match(useProc.getState().why, /no splenorenal shunt/i, 'the stale patient is refused at arrival');
      // the slide's own patient arrives with the engine's next frame
      setParams(patient(true));
      assert.equal(useProc.getState().why, '', 'the refusal is gone once the patient has the shunt');
      assert.equal(useProc.getState().phase, 'wait', 'the card is ready to play again');
      // and a patient who loses it is refused again
      setParams(patient(false));
      assert.match(useProc.getState().why, /no splenorenal shunt/i, 'the refusal comes back with the patient');
    } finally { off(); clearProc(); }
    // (the link asks for a few lazy modules as a slide opens: let them land before the server closes)
    await new Promise((r) => setTimeout(r, 2500));
  } finally { await server.close(); }
});
