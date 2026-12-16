// A printed Doppler's spectrum picture is made at the layout width it is set at (owner, 15 Dec 2026: "check every Doppler spectrum in the printed notes").
// Root cause found: the notes draw each chart at 420 px and again at the narrower, taller TALL_WIDTHS (370, 345, 320: notes-charts.ts), and a page that wants a taller figure takes the narrow drawing.
// The spectrum was made once, at 420 px, and kept by the recording alone, so the 320 px plate laid that picture squeezed a quarter: the trace ran 24 px past the baseline's end, under the scale's
// labels (-20, -40, -60), and began 7 px before it (Doppler Figs 4 and 6 on Letter). Rule, for every Doppler of every talk at every width the notes draw it: a picture is the one made for that width;
// a width with none prints the shapes' stand-in, never another width's picture stretched.
// Node only (the shader itself needs a GPU; the picture's keep and the frame's choice of it are pure).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureChartsBaked } from './baked-decks.ts';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { trustNotes, notesOf } from '../src/ui/charts/baked/notes.ts';
import { keep } from '../src/ui/tests/doppler/print-gl.ts';
import { dopplerPaperFrame } from '../src/ui/tests/doppler/print-frame.ts';
import { dopplerFlow, type Tool } from '../src/ui/tests/doppler/print-build.ts';
import { build, BOX_H } from '../src/ui/tests/doppler/print-build.ts';
import { SPECTRUM_WIDTHS, PRINT_CHART_W, TALL_WIDTHS } from '../src/ui/deck/chart-widths.ts';
import { paperPalette } from '../src/ui/charts/paper-ink.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { PAD_L, PAD_R } from '../src/ui/tests/doppler/copied/doppler-tables.copied.js';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
ensureChartsBaked();
const decks: Any[] = await Promise.all(SOURCE_IDS.map((id) => loadSource(id)));
const pal = paperPalette(paletteOf('light'));

test('a spectrum is made for every layout width the notes draw a chart at', () => {
  assert.deepEqual([...SPECTRUM_WIDTHS], [PRINT_CHART_W, ...TALL_WIDTHS]);
  assert.ok(SPECTRUM_WIDTHS.length >= 4);
});

test('every printed Doppler lays the picture made for its own width, never another width\'s, and its trace edges are its own width\'s', () => {
  let n = 0;
  for (const d of decks) {
    if (!trustNotes(d)) continue;
    const notes = notesOf(d.id)!;
    for (const s of d.slides as Any[]) {
      const note = notes.doppler[s.id], tool = s.tool as Tool & { kind?: string };
      if (tool?.kind !== 'doppler' || !note || dopplerFlow(note) !== 'flow') continue;
      for (const w of SPECTRUM_WIDTHS) {
        const { m } = build(note, tool, w, pal, true, null);
        assert.ok(m.spec, `${d.id}/${s.id} at ${w}: the model asks the shader for a spectrum`);
        // (the trace's left and right edges as the model lays them at this width: the picture is drawn with exactly these)
        assert.equal(Math.round(m.spec!.dx / m.dpr), PAD_L as number, `${d.id}/${s.id} at ${w}: trace starts at the scale's left pad`);
        assert.equal(Math.round(m.spec!.RW / m.dpr), w - (PAD_L as number) - (PAD_R as number), `${d.id}/${s.id} at ${w}: trace ends at the right pad of this width`);
        const mode = m.mode === 'spectrum' ? 0 : m.mode === 'velocity' ? 1 : 2;
        assert.equal(dopplerPaperFrame(note, tool, w, pal).picture, undefined, `${d.id}/${s.id} at ${w}: no picture made for this width yet, so none is laid`);
        keep(note, mode, PRINT_CHART_W, 'made-at-420.jpg');
        const pic = dopplerPaperFrame(note, tool, w, pal).picture;
        if (w === PRINT_CHART_W) assert.deepEqual([pic?.href, pic?.w, pic?.h], ['made-at-420.jpg', w, BOX_H], 'the 420 px picture is laid at 420 px');
        else assert.equal(pic, undefined, `${d.id}/${s.id} at ${w}: the 420 px picture is never stretched into a ${w} px plate`);
        n++;
      }
    }
  }
  assert.ok(n >= 25 * SPECTRUM_WIDTHS.length, `the walk covers every printed Doppler at every width (${n})`);
});
