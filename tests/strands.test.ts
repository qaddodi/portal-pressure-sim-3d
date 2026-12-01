// The collagen strand by strand (strands.ts, Mohammad's pick of 30 Nov 2026, "richer B"): the shader's twins of the painter's numbers, and the
// staging he asked for ("doesn't bridge between portal tracts early %"): no portal-portal bridge before F3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CIRR_VEIN_MAX, CUFF_FULL, FIBRO_ALPHA, FIBRO_EVERY, FIBRO_SHARE, INTIMA_ON, INTIMA_WIN, SEPTA_THIN_G, STRAND_T_LAST, STRAND_T_MAX, TRACT_BY_SEPTA_G, hexReach, septaG, tractRingG, veinRingG } from '../src/scene/lobule/strands.ts';
import { cirrhosisStages } from '../src/scene/lobule/model.ts';
import { growGoal, septaGrowth } from '../src/scene/lobule/growth.ts';
import { LOBULE_PLATE_FS } from '../src/scene/lobule/plate.ts';

test('the plate shader reads the strands with the painter\'s own numbers', () => {
  assert.ok(LOBULE_PLATE_FS.includes(`/ ${STRAND_T_MAX.toFixed(2)}`), 'arrival times divided by STRAND_T_MAX');
  assert.ok(LOBULE_PLATE_FS.includes('frontS(at.r, uSG)'), 'septa revealed by uSG, set from septaG');
  assert.equal(septaG(0), 0);
  assert.equal(septaG(1), 1);
});

test('portal-portal septa reach out but do not bridge before about 55%', () => {
  for (let G = 0; G <= 0.55; G += 0.01) assert.ok(2 * hexReach(G) < 1, `bridged at ${G.toFixed(2)}`);
  assert.ok(2 * hexReach(0.8) >= 1, 'bridged by F3');
  assert.ok(hexReach(0.4) > 0.2, 'septa reach out at F2');
});

test('cirrhosis stages follow the engine: F3 bridges about 35%, thin-septa nodules at 45%, thick at 85-90% (owner, 1 Dec)', () => {
  const G = (c: number): number => septaG(septaGrowth(cirrhosisStages(c).septU));
  for (const c of [0.1, 0.25, 0.3]) assert.ok(2 * hexReach(G(c)) < 1, `no bridge at ${c} (G ${G(c).toFixed(2)})`);
  assert.ok(hexReach(G(0.2)) > 0.2, 'septa reach out by 20%');
  // every portal-portal septum is closed (each side's reach past half) by 45%: the compensated preset (40%) is bridging
  assert.ok(2 * hexReach(G(0.4)) >= 1, `bridging at 40% (G ${G(0.4).toFixed(2)})`);
  assert.ok(G(0.45) >= SEPTA_THIN_G - 0.01 && hexReach(G(0.45)) >= 0.99, `nodules closed at 45% (G ${G(0.45).toFixed(2)})`);
  assert.ok(G(0.75) < 0.97, `not yet whole at 75% (G ${G(0.75).toFixed(2)})`);
  assert.ok(G(0.85) > 0.99 && G(0.9) > 0.99, `whole from 85-90% (G ${G(0.85).toFixed(2)})`);
  let last = 0;
  for (let c = 0.01; c <= 1; c += 0.01) { const g = G(c); assert.ok(g >= last - 1e-9, `G rises with the slider at ${c.toFixed(2)}`); last = g; }
});

test('the portal tracts are ringed whenever there is fibrosis (owner, 1 Dec: "no longer goes around the portal triad")', () => {
  assert.ok(LOBULE_PLATE_FS.includes('frontS(at.g, uTG)'), 'the tract rings are revealed by uTG (tractRingG), not the yielding tract channel alone');
  // the root cause: cirrhosis yields the tract channel (TRACT_YIELD), so rings riding it alone vanished at 100 %; uTG is never below the septa's own reach
  for (let c = 0.05; c <= 1.0001; c += 0.05) {
    const st = cirrhosisStages(c), [pS, pT] = growGoal({ septU: st.septU, fibPre: st.pre, fibPost: st.post }), sG = septaG(pS), tg = tractRingG(pT, sG);
    assert.ok(tg > 0, `tracts ringed at cirrhosis ${c.toFixed(2)}`);
    assert.ok(tg >= Math.min(1, sG / TRACT_BY_SEPTA_G) - 1e-9, `rings keep up with the septa at ${c.toFixed(2)}`);
    if (c >= 0.6) assert.ok(tg >= 0.99, `whole rings in cirrhosis at ${c.toFixed(2)} (tract channel alone: ${pT.toFixed(2)})`);
  }
  // portal fibrosis without septa (the tract channel alone) keeps its own growth
  assert.equal(tractRingG(0.4, 0), 0.4 / CUFF_FULL);
  assert.equal(tractRingG(0, 0), 0);
});

test('portal and central cuffs are pronounced (owner, 1 Dec: "schisto and SOS must be better pronounced")', () => {
  // Schistosomiasis (tract stage 0.91) and SOS (vein stage 0.53) show their whole cuff, rings and spurs; cirrhosis rings its veins too
  const sch = growGoal({ septU: 0, fibPre: 0.91, fibPost: 0 })[1], sos = growGoal({ septU: 0, fibPre: 0, fibPost: 0.53 })[2];
  assert.ok(tractRingG(sch, 0) >= 0.95, `Schistosomiasis cuff ${tractRingG(sch, 0).toFixed(2)}`);
  assert.ok(veinRingG(sos, 0) >= 0.85, `SOS cuff ${veinRingG(sos, 0).toFixed(2)}`);
  const st = cirrhosisStages(1), g = growGoal({ septU: st.septU, fibPre: st.pre, fibPost: st.post });
  assert.ok(veinRingG(g[2], septaG(g[0])) >= 0.6, 'cirrhosis rings its central vein');
  assert.ok(LOBULE_PLATE_FS.includes('frontS(at.b, uVG)'), 'the vein rings are revealed by uVG');
});

test('the Trichrome stain lays the cells\' pink only where there is tissue (owner, 1 Dec: "Why is trichrome of collagen here pink?")', () => {
  // outside the lobule the cuffs and spurs lie over the field: an opaque pink cytoplasm under them turned the blue fibres pink
  assert.match(LOBULE_PLATE_FS, /float kCell = uTri \* smoothstep\([^;]*\* smoothstep\(0\.0, 0\.5, p\.a\);/);
});

test('a lagged flank or floor still arrives by the end of growth (no dark slashes through a whole cuff)', () => {
  // the shader's front reads a time over 0.995 as never; the stored byte is round(v x STRAND_T_MAX x 255), read back / STRAND_T_MAX
  const back = Math.round(STRAND_T_LAST * STRAND_T_MAX * 255) / 255 / STRAND_T_MAX;
  assert.ok(back < 0.995 - 0.022, `latest arrival reads ${back.toFixed(3)}, revealed at growth 1`);
  assert.ok(LOBULE_PLATE_FS.includes('t > 0.995 ? 0.0'), 'the shader\'s never threshold');
});

test('the lumen\'s scar is SOS\'s only, and grows in (owner, 1 Dec: "Only SOS"; "appears to pop in suddenly")', () => {
  // cirrhosis at its fullest stays a front's width short of the lining
  for (let c = 0; c <= 1.0001; c += 0.05) {
    const st = cirrhosisStages(c), g = growGoal({ septU: st.septU, fibPre: st.pre, fibPost: st.post });
    assert.ok(veinRingG(g[2], septaG(g[0])) <= INTIMA_ON - 0.05, `no lumen scar in cirrhosis ${c.toFixed(2)}`);
  }
  assert.ok(CIRR_VEIN_MAX <= INTIMA_ON - 0.05);
  // SOS (vein stage 0.53) reaches it, and it is laid over a span of growth, not at one step
  assert.ok(veinRingG(growGoal({ septU: 0, fibPre: 0, fibPost: 0.53 })[2], 0) > INTIMA_ON + 0.1);
  assert.ok(INTIMA_WIN >= 0.15 && INTIMA_ON + 0.03 + INTIMA_WIN <= STRAND_T_LAST);
});

test('the fibroblasts are few and faint (owner, 1 Dec, pick D)', () => {
  assert.ok(FIBRO_SHARE <= 0.15 && FIBRO_EVERY >= 30 && FIBRO_ALPHA <= 0.6, 'no more, no closer, no darker than his pick');
});
