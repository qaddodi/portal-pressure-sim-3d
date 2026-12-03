// The icons of the action cards and Treat: the app's one stroke family (shell/icon-paths.ts). A verb names its icon ('pinch', 'clot',
// 'stent'…); a name the family lacks draws a dot, and tests/action-cards.test.ts names it.
import { ICON_PATHS, ICON_STROKE, hasIcon } from '../shell/icon-paths.ts';

export { hasIcon };
export function OrderIcon({ n, className }: { n: string; className?: string }) {
  const d = ICON_PATHS[n] ?? 'M12 12h.01';
  return <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}
