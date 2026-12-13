// The two titles over the split orbit's figures: a name with one plain line under it ("Chronic PVT / Before the bypass", "Months later / After the Rex bypass";
// the owner's pick, 7 Dec, title B): plain words in the slide's type, no pill, no box. Their opacity eases (CSS), nothing else about them moves. Each stands over
// its own figure, its foot a gap above the top of what that half draws (twin/fit.ts nameOver).
// And the one switch of the turn by hand (mock D, 7 Dec): under the cut, "Turn together" or "Turn separately".
import { useSplitUi, splitSetTogether, SWITCH_H } from './split.ts';
import { D_SURFACE, EASE_ARRIVE } from '../../shared/motion.ts';
import { Button } from '../../ui/surface/Button.tsx';

export function SplitLabels() {
  const { on, left, right, leftNote, rightNote, lx, ly, rx, ry, cx, cy, together } = useSplitUi();
  const fade = { opacity: on ? 1 : 0, transition: `opacity ${D_SURFACE}ms ${EASE_ARRIVE}` } as const;
  const base = { position: 'absolute', transform: 'translateX(-50%)', pointerEvents: 'none', userSelect: 'none', color: 'var(--text)', whiteSpace: 'nowrap', textAlign: 'center', ...fade } as const;
  const name = { font: '600 var(--t-lab)/1.2 var(--font-ui)', display: 'block' } as const;
  const note = { font: '500 var(--t-cap)/1.2 var(--font-ui)', color: 'var(--text-2)', display: 'block', marginTop: 2 } as const;
  return (
    <div aria-hidden={!on} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <span aria-hidden style={{ ...base, left: lx, top: ly }}><span style={name}>{left}</span>{leftNote ? <span style={note}>{leftNote}</span> : null}</span>
      <span aria-hidden style={{ ...base, left: rx, top: ry }}><span style={name}>{right}</span>{rightNote ? <span style={note}>{rightNote}</span> : null}</span>
      <div style={{ position: 'absolute', left: cx, top: cy, height: SWITCH_H, transform: 'translateX(-50%)', pointerEvents: on ? 'auto' : 'none', ...fade }}>
        <Button kind="text" quiet aria-pressed={together} tabIndex={on ? 0 : -1} onClick={() => splitSetTogether(!together)}>
          {together ? 'Turn together' : 'Turn separately'}
        </Button>
      </div>
    </div>
  );
}
