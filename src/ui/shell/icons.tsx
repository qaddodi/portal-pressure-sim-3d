// The shell's icons: the app's one stroke family (shell/icon-paths.ts; 24 px grid, 1.8 stroke, round caps), drawn as inline paths so
// nothing loads and nothing flashes in. A name the family lacks draws Info; tests/icon-family.test.ts names every such name.
import { ICON_PATHS, ICON_STROKE } from './icon-paths.ts';

function Glyph({ n, cls }: { n: string; cls: string }) {
  const d = ICON_PATHS[n] ?? ICON_PATHS.info;
  return <svg className={cls} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

export function Icon({ n, className }: { n: string; className?: string }) {
  return <Glyph n={n} cls={`sh-ic${className ? ` ${className}` : ''}`} />;
}

/** An icon in the original markup's classes, `ic ic-NAME` (no wrapper class of ours: the stylesheet sizes it in each place). */
export const I = ({ n, className = '' }: { n: string; className?: string }) => <Glyph n={n} cls={`ic ic-${n}${className ? ` ${className}` : ''}`} />;
