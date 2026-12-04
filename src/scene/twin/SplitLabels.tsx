// The two names over the split orbit's figures ("Healthy", "Schistosomiasis"; "Chronic PVT", "Months later"): plain words in the slide's type, no pill, no box. Their opacity eases (CSS),
// nothing else about them moves. Each stands over its own figure, just above the top of its half's frame (twin/fit.ts nameOver, 3 Dec).
import { useSplitUi } from './split.ts';
import { D_SURFACE, EASE_ARRIVE } from '../../ui/motion.ts';

export function SplitLabels() {
  const { on, left, right, lx, ly, rx, ry } = useSplitUi();
  const base = { position: 'absolute', transform: 'translateX(-50%)', opacity: on ? 1 : 0, transition: `opacity ${D_SURFACE}ms ${EASE_ARRIVE}`, pointerEvents: 'none', userSelect: 'none', font: '600 var(--t-lab)/1.2 var(--font-ui)', color: 'var(--text)', whiteSpace: 'nowrap' } as const;
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <span style={{ ...base, left: lx, top: ly }}>{left}</span>
      <span style={{ ...base, left: rx, top: ry }}>{right}</span>
    </div>
  );
}
