// Mounts `window.__snapshot` (docs/snapshot.md). Called once from main.tsx behind `DEBUG && isPreview() && ?capture&snapshot`; never in the live build. Exactly one coordinator per page.
import { flagOn, flagValue } from '../../ui/debug/flags.ts';
import { clock } from '../../clock/frame.ts';
import { useEngine } from '../../engine/index.ts';
import { createCoordinator } from './coordinator.ts';
import { createAppHost } from './host.ts';
import { traceLines, watchContext } from './host-lib.ts';
import { checkAny } from './targets.ts';
import { SnapshotError, type SnapshotApi } from './types.ts';
import { lookCapture } from '../look-hook.ts';
import { loadBuiltin } from '../../decks/registry.ts';
import { loadDeckUi } from '../../ui/shell/deck-ui-load.ts';
import { loadToolCard } from '../../ui/talk/tool-card-load.ts';

/** Modes that own the page's state or its frame: a snapshot beside any of them would be two coordinators. */
export const CONFLICTS = ['layout', 'audit', 'stress', 'look', 'sweep', 'promotion', 'debug', 'gallery', 'check', 'req'] as const;

/** (`?look=dark` is the capture address's own look; only a bare `?look` is the look board, entry.ts) */
export function conflictsOf(search: string): string[] { return CONFLICTS.filter((id) => (id === 'look' ? flagValue(id, search) === '' : flagOn(id, search))); }

/** The page is ready for a first request: the engine is up, the splash is gone and the figure has drawn. */
function ready(): Promise<void> {
  return new Promise((ok) => {
    const off = clock.on('tags', () => {
      if (useEngine.getState().status === 'ready' && useEngine.getState().frames > 0 && lookCapture.draws > 0 && document.documentElement.dataset.boot !== 'wait') { off(); ok(); }
    }, 99, { name: 'snapshot-ready' });
    clock.invalidate('snapshot-ready');
  });
}

let mounted = false;
export function mountSnapshot(search: string): void {
  const w = window as Window & { __snapshot?: SnapshotApi };
  const bad = conflictsOf(search);
  if (bad.length) { console.error(`[snapshot] not mounted: ?${bad.join(', ?')} owns this page too`); return; }
  if (mounted || w.__snapshot) { console.error('[snapshot] one coordinator per page'); return; }
  mounted = true;
  watchContext();
  const co = createCoordinator(createAppHost());
  w.__snapshot = {
    ready: ready(),
    async prepare(target) {
      // (output ids are unique per run, which the runner checks over the whole list before a browser starts; a warm page takes the same id again for a retake)
      return co.prepare(checkAny(target));
    },
    verify: (ticket) => co.verify(ticket),
    release: (ticket) => { co.release(ticket); },
    facts: () => co.facts(),
    trace: traceLines,
    // (every chunk a first talk waits on, fetched once here: the talk's words, the talk's own UI, its charts' card and the case runner the reset reads; each was a slide's cold fetch before)
    async warm(decks) {
      await Promise.all([...decks.map((d) => loadBuiltin(d)), loadDeckUi(), loadToolCard(), import('../../ui/patients/index.ts')]);
      // (every face the page declares, read in now: a face first used by a slide's words began loading after the draw, 12 Dec, and the shot was refused)
      if (document.fonts) { await Promise.all([...document.fonts].map((f) => f.load().catch(() => undefined))); await document.fonts.ready; }
    },
    stats: () => {
      const c = clock.stats();
      return { ...co.stats(), clock: { framesDrawn: c.framesDrawn, figureDraws: c.figureDraws, domFrames: c.domFrames, holds: c.holds.map(String), timers: c.timers.length } };
    },
  };
  void SnapshotError;
}
