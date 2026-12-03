// One change to the engine's store a frame (12-prong review P10-09, 3 Dec): every selector of every card and pane runs on each setState, and adoptFrame made up to five a frame
// (the headline, blocked, stented, status, then the frame count). And a selector of the shown frame alone works its value out once a frame (perShownFrame).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adoptFrame, latest, perShownFrame, useEngine } from '../src/engine/store.ts';
import type { EngineFrame } from '../src/engine/hales/host/protocol.d.ts';

const frame = (hvpg: number): EngineFrame => ({ metrics: { hvpg, whvp: hvpg + 5, fhvp: 5, pv: hvpg + 7, ivc: 4, ra: 3 } }) as unknown as EngineFrame;

test('a frame whose headline, status and flags all change makes ONE store change, with the frame count', () => {
  useEngine.setState({ status: 'booting', presetId: 'p', hvpg: null, frames: 0 });
  let sets = 0;
  const off = useEngine.subscribe(() => { sets++; });
  try {
    adoptFrame(frame(12));
    assert.equal(sets, 1, 'one change');
    const s = useEngine.getState();
    assert.equal(s.hvpg, 12); assert.equal(s.status, 'ready'); assert.equal(s.frames, 1);
    adoptFrame(frame(12));
    assert.equal(sets, 2, 'a frame with nothing new still counts once (the panes that follow the frame read on)');
    assert.equal(useEngine.getState().frames, 2);
    adoptFrame(frame(14));
    assert.equal(sets, 3); assert.equal(useEngine.getState().hvpg, 14);
  } finally { off(); }
});

test('perShownFrame works its value out once per shown frame, however often the selector runs', () => {
  const memo = perShownFrame<string>();
  let runs = 0;
  const sel = (): string => memo(() => { runs++; return JSON.stringify({ v: latest.version }); });
  sel(); sel(); sel();
  assert.equal(runs, 1);
  adoptFrame(frame(9));
  const a = sel(); sel();
  assert.equal(runs, 2);
  assert.equal(a, JSON.stringify({ v: latest.version }));
});
