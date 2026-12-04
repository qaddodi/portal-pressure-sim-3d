// Every talk slide whose key reading is a station's number names that station on the figure, with its value (Mohammad, 4 Dec, Portal day 7 "Valsalva": "nothing labels on figure"
// while the portal vein's tile climbed; his pick "Yes, name it"). Swept over every deck and slide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecks } from './helpers-slide-labels.ts';
import { labelsAt, copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { TARGETS_FIG } from '../src/scene/labels/figure2d.copied.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';
import { viewAt, lastSlideShot } from '../src/ui/deck/presenter-machine.ts';

const STATION_IDS = new Set(STATIONS.map((s) => s.id));
const list = (v: unknown): string[] => (v == null ? [] : Array.isArray(v) ? v : [v]) as string[];

test('every slide names the station of its key reading, on every deck', async () => {
  const misses: string[] = []; let checked = 0, slides = 0, uncopied = 0;
  for (const [deckId, stops] of await loadDecks()) {
    stops.forEach((s, i) => {
      if (s.kind !== 'slide') return;
      slides++;
      const beat = s.slide.vignette || s.slide.question ? 1 : 0;
      const v = viewAt(stops, { stop: i, beat }, lastSlideShot(stops));
      if (!v.slide || v.words === 'case' || v.words === 'title') return;
      const copied = copiedSlideOf(deckId, v.slide);
      if (!copied) { uncopied++; return; }
      const nodes = list((copied as { key?: unknown }).key).map((k) => TARGETS_FIG[k]?.node).filter((n): n is string => !!n && STATION_IDS.has(n));
      if (!nodes.length) return;
      const at = labelsAt(stops, { stop: i, beat }, deckId);
      for (const n of nodes) { checked++; if (!at.named.has(n) || !at.shown.has(n)) misses.push(`${deckId} #${i} ${v.slide.id}: ${n}`); }
    });
  }
  console.log(`slides ${slides}, key stations ${checked}, uncopied ${uncopied}`);
  assert.ok(checked > 50, `too few key stations checked (${checked})`);
  assert.deepEqual(misses, []);
});

test('Portal day 7, the strain: the portal vein is named', async () => {
  const decks = new Map(await loadDecks());
  const stops = decks.get('ag-day') ?? [...decks.entries()].find(([k]) => k.includes('day'))?.[1];
  assert.ok(stops);
  const i = stops!.findIndex((s) => s.kind === 'slide' && s.slide.id === 'strain');
  assert.ok(i >= 0);
  const at = labelsAt(stops!, { stop: i, beat: 0 }, [...decks.entries()].find(([, v]) => v === stops)![0]);
  assert.ok(at.named.has('CONF') && at.shown.has('CONF'));
});
