// The build's name, from the page alone: no engine, no scene, no store. The self-test's outer page (audit/outer.ts) shows it in its first paint and must not load the app to do so;
// packet/sources.ts re-exports it for everything else (tests/audit-outer-light.test.ts holds the outer page's import graph).
import { buildLabel } from '../shell/build-pill.ts';

export function buildInfo(): { release: string; badge: string; commit: string } {
  const build = String(import.meta.env.VITE_BUILD ?? 'dev');
  const label = buildLabel(import.meta.env.VITE_BUILD as string | undefined);
  const badge = document.getElementById('preview-badge')?.textContent?.replace(/\s+/g, ' ').trim() || (label ? `PREVIEW · ${label}` : 'Live site');
  return { release: build, badge, commit: /^[0-9a-f]{7,40}$/.test(build) ? build : (label.match(/[0-9a-f]{7,40}/)?.[0] ?? '') };
}

