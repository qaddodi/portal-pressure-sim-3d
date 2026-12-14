// His ruling (14 Dec 2026, the card "Should printed station pressures always be whole numbers?": "Whole numbers for stations"): in the printed notes a pressure read at one place
// (PV, sinusoids, WHVP, FHVP, IVC, RA, a vessel's label on a figure, its change above healthy) prints whole, as the charts print it; a gradient (HVPG, PPG, EUS-PPG) keeps its decimal.
// Sites 7 said "the right atrium is 3.5 mmHg" over a chart that read 3, and Fig. 1 printed 9.5, 8.3, 5.9 and 3.5 beside a chart of 10, 8, 6 and 3. The app is unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { valueText, plainText, paperWhole } from '../src/ui/text/tokens.ts';
import { stationsWhole, noZeroChange } from '../src/ui/deck/figures/svg.ts';

// (decimals no talk types beside mmHg, so a hit is the patient's reading printed with its decimal)
const STATIONS = { pv: 23.73, sin: 21.83, whvp: 19.63, fhvp: 8.87, ivc: 6.67, ra: 7.93 };
const fp = { ...STATIONS, hvpg: 10.76, ppg: 17.06, asc: 0, saag: 0, tp: 0 };

test('a station reads whole on paper and keeps the slide\'s decimal in the app; a gradient keeps its decimal on paper', () => {
  assert.equal(valueText('ra', fp, false, 'paper'), '8 mmHg');
  assert.equal(valueText('ra', fp, false, 'prose'), '7.9 mmHg', 'the app is unchanged');
  assert.equal(valueText('hvpg', fp, false, 'paper'), '10.8 mmHg');
  assert.equal(plainText('an HVPG of about {hvpg}', fp, () => null, 'paper'), 'an HVPG of about 11 mmHg', 'a reading the words call approximate is whole on paper');
  assert.equal(plainText('an HVPG of {hvpg}', fp, () => null, 'paper'), 'an HVPG of 10.8 mmHg');
  assert.equal(paperWhole('+17.0 vs healthy'), '+17 vs healthy');
  assert.equal(paperWhole('−0.4'), '0', 'a change that rounds to nothing loses its sign');
});

test('every talk\'s printed notes print every station whole', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  const bad: string[] = [];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const html = handoutHTML(d, d.slides.map(() => fp));
    for (const v of Object.values(STATIONS)) {
      const at = new RegExp(`(?<![\\d.])${v.toFixed(1).replace('.', '\\.')}(?:\\s|&nbsp;|\\u00a0)mmHg`).exec(html);
      if (at) bad.push(`${id}: ${html.slice(Math.max(0, at.index - 60), at.index + 12).replace(/<[^>]+>/g, '')}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('a figure\'s vessel pressure prints whole, the words after it closed up; a gradient or a drop keeps its decimal', () => {
  const t = (text: string, x: number, w: number) => ({ k: 'text' as const, text, x, y: 50, w, font: 'normal 500 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const out = stationsWhole([t('Portal vein', 0, 60), t('9.5', 64, 18), t('mmHg', 86, 30)]) as { text: string; x: number }[];
  assert.deepEqual(out.map((i) => i.text), ['Portal vein', '10', 'mmHg']);
  assert.ok(out[2]!.x < 86, 'the unit closes up on the shorter number');
  assert.deepEqual((stationsWhole([t('HVPG', 0, 30), t('11.6', 34, 22), t('mmHg', 60, 30)]) as { text: string }[]).map((i) => i.text), ['HVPG', '11.6', 'mmHg']);
  assert.deepEqual((stationsWhole([t('Sinusoids', 0, 50), t('1.8 mmHg drop', 54, 70)]) as { text: string }[]).map((i) => i.text), ['Sinusoids', '1.8 mmHg drop']);
});

test('a name\'s change line that is zero as printed is left off, its name kept; a pressure of 0 stays (review item 22)', () => {
  const t = (text: string, x: number, y: number, w: number) => ({ k: 'text' as const, text, x, y, w, font: 'normal 500 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const said = (items: ReturnType<typeof noZeroChange>) => (items as { text: string }[]).map((i) => i.text);
  assert.deepEqual(said(noZeroChange([t('Right hepatic vein', 0, 50, 90), t('0.0', 0, 64, 18), t('mmHg drop', 22, 64, 50)])), ['Right hepatic vein'], 'a drop of nothing');
  assert.deepEqual(said(noZeroChange(stationsWhole([t('Portal vein', 0, 50, 60), t('+0.3 mmHg above healthy', 0, 64, 110)]))), ['Portal vein'], 'a change that rounds to nothing once whole');
  assert.deepEqual(said(noZeroChange([t('Portal vein', 0, 50, 60), t('0.2 mmHg drop', 0, 64, 60)])), ['Portal vein', '0.2 mmHg drop'], 'a gradient keeps its tenth');
  assert.deepEqual(said(noZeroChange([t('Right atrium', 0, 50, 60), t('0 mmHg', 0, 64, 40)])), ['Right atrium', '0 mmHg'], 'a reading of 0 is a reading');
});
