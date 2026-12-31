// What the IR pane's Measure view says in its figures and its line (docs/approved/instrument-layout.md, IR: FHVP, WHVP | HVPG, Usual HVPG; the step as the line). Pure, so a test reads it in node.
import { HVPG_CUTS, hvpgWord } from '../../../engine/hales/portal/pressure-cuts.js';
import { PSG, psgSev, psgWord } from '../../../engine/hv-flag.ts';
import { fmt } from '../../charts/fmt.ts';
import { STEPS } from './hvpg.ts';
import type { Side } from './side.ts';

/** One ruled row: its name, its number (or the words that stand for it), the unit, a rating word in its colour, and whether it is the quiet "usual" row. */
export interface Fig { k: string; name: string; v: string; u: string; word?: string; sev?: string; quiet?: boolean; nm?: boolean; title?: string }

/** The two columns of figures. A stented patient reads the gradient across the stent in the HVPG's place (hv-flag.ts PSG, F-17), against its target. */
export function irFigures(side: Side, stented: boolean, psg: number | null, hemiMm: number | null = null): Fig[][] {
  const row = (k: 'fhvp' | 'whvp' | 'hvpg', name: string): Fig => {
    const shown = side.shown[k], v = side.texts[k];
    const word = k === 'hvpg' && shown ? hvpgWord(Number(v)) : undefined;
    return { k, name, v, u: shown ? 'mmHg' : '', word, sev: word ? side.sev[k] : undefined, nm: side.nm[k] || undefined };
  };
  // (a graft's hemiportocaval shunt: the target after a TIPS is not its target, so its own width stands there and the gradient is not rated)
  if (stented && hemiMm != null) {
    return [[{ k: 'psg', name: PSG.short, v: psg == null ? '—' : psg.toFixed(1), u: psg == null ? '' : 'mmHg', title: PSG.why }],
      [{ k: 'target', name: 'Shunt width', v: fmt(hemiMm, 0), u: 'mm', quiet: true }]];
  }
  if (stented) {
    return [
      [psg == null
        ? { k: 'psg', name: PSG.short, v: '—', u: '', title: PSG.why }
        : { k: 'psg', name: PSG.short, v: psg.toFixed(1), u: 'mmHg', word: psgWord(psg), sev: psgSev(psg), title: PSG.why }],
      [{ k: 'target', name: 'Post-TIPS target', v: `<${PSG.target}`, u: '', quiet: true }],
    ];
  }
  return [[row('fhvp', 'FHVP'), row('whvp', 'WHVP')], [row('hvpg', 'HVPG'), { k: 'usual', name: 'Usual HVPG', v: `≤${HVPG_CUTS.amber}`, u: '', quiet: true }]];
}

/** The line: the step as one quiet sentence ("Step 4 of 4 · …") while a measurement runs or has run; otherwise what the pane says now (a treatment's step, the idle words, the abort). */
export function irLine(side: Pick<Side, 'caption' | 'cur'>, ph: string, say: string): string {
  if (say) return say;
  if (ph !== 'idle' && ph !== 'abort' && side.cur >= 0) return `Step ${side.cur + 1} of ${STEPS.length} · ${side.caption}`;
  return side.caption;
}
