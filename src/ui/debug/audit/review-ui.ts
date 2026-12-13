// The two buttons beside Brief export, Contact sheets and Full export (capture-deliver.ts): "AI Review" (every slide's record, words, answers, chart tables, boxes and collisions, a small
// preview, the full picture of flagged slides) and "AI Changes" (only what is new or changed since the last run's baseline, the failures, the flagged slides and a small random sample of the
// rest). Both are made once in the background as soon as a run is offered (review-pack.ts), so each Save is one tap; each saves its zip directly.
import { zipStream } from '../../capture/zip.ts';
import { saveFiles } from '../../capture/save-files.ts';
import { sizeWords } from './capture-parts.ts';
import type { Session } from './capture-store.ts';
import { STATE_FILE } from './review-model.ts';
import { makePacks, type MadePacks, type Pack } from './review-pack.ts';
import { browserImageTool } from './review-image.ts';
import { idbBaseline, type BaselineBackend } from './review-baseline.ts';
import type { ImageTool } from './review-pack.ts';

/** The AI review zip's name: the run's, with `-ai-review`. */
export const aiReviewZipName = (zipName: string): string => zipName.replace(/(\.zip)?$/, '-ai-review.zip');
/** The AI changes zip's name: the run's, with `-ai-changes`. */
export const aiChangesZipName = (zipName: string): string => zipName.replace(/(\.zip)?$/, '-ai-changes.zip');
/** A run with at least one slide's state file: what the AI exports are made from (a promotion set or a stress run has none). */
export const hasStates = (names: readonly string[]): boolean => names.some((n) => STATE_FILE.test(n));

export interface AiUi {
  el: HTMLElement;
  /** make both packs from the run in the background; `live` says whether the offer is still the one on screen. `partial`: the run took only part (stopped, picked slides). */
  offer(session: Session, zipName: string, at: Date, o: { live(): boolean; partial?: boolean }): void;
  clear(): void;
}

/** `deps` are the page's own unless a test gives others: the decoder and the baseline store. */
export function aiUi(doc: Document, deps: { tool?: () => ImageTool; baseline?: () => Promise<BaselineBackend | null> } = {}): AiUi {
  const el = doc.createElement('div'); el.hidden = true; el.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  const mk = (): HTMLButtonElement => {
    const b = doc.createElement('button'); b.type = 'button'; b.hidden = true; b.className = 'au-primary'; b.style.cssText = 'min-height:44px;padding:0 16px;border-radius:9px;align-self:flex-start';
    return b;
  };
  const hint = (t: string): HTMLElement => { const h = doc.createElement('div'); h.style.cssText = 'font-size:12px;opacity:.6;margin:-4px 0 4px'; h.textContent = t; return h; };
  const status = doc.createElement('div'); status.style.cssText = 'font-size:13px;white-space:pre-line';
  const review = mk(), changes = mk();
  const reviewHint = hint(
    'AI Review: every slide as text (the words, the answers, chart tables, boxes, collisions) with a small preview, '
    + 'and the full picture of the flagged ones. Made for a reviewer that cannot open the full export.',
  );
  const changesHint = hint('AI Changes: only the slides new or changed since the last run on this browser, the failures, the flagged slides and a few unchanged ones picked at random.');
  reviewHint.hidden = changesHint.hidden = true;
  el.append(status, review, reviewHint, changes, changesHint);
  let gen = 0;

  const arm = (b: HTMLButtonElement, pack: Pack, at: Date, label: string, fileName: string, live: () => boolean): Promise<void> => {
    b.disabled = true; b.hidden = false; b.textContent = `Making ${label}…`;
    return zipStream(pack.names, (n) => pack.read(n), at).then((z) => {
      if (!live()) return;
      b.disabled = false; b.textContent = `${label} (${sizeWords(z.size)})`;
      b.onclick = () => { void saveFiles([new File([z], fileName, { type: 'application/zip' })]); };
    });
  };

  function offer(session: Session, zipName: string, at: Date, o: { live(): boolean; partial?: boolean }): void {
    const mine = ++gen, live = (): boolean => mine === gen && o.live();
    const names = session.names();
    if (!hasStates(names)) { clear(); return; }
    el.hidden = false; status.textContent = 'Making the AI exports…';
    void (async () => {
      let packs: MadePacks;
      try {
        const baseline = await (deps.baseline ?? idbBaseline)().catch(() => null);
        packs = await makePacks({
          names, read: (n) => session.read(n), tool: (deps.tool ?? browserImageTool)(), baseline, runId: session.id, partial: o.partial ?? true, live,
          progress: (n, of) => { if (live() && (n % 50 === 0 || n === of)) status.textContent = `Making the AI exports: ${n} of ${of} slides…`; },
        });
      } catch (e) {
        if (live()) status.textContent = `The AI exports could not be made: ${String((e as Error)?.message ?? e)}`;
        return;
      }
      if (!live()) return;
      const s = packs.stats;
      // (state files that are no slide's, a promotion set's: nothing to review)
      if (!s.pictures) { clear(); return; }
      status.textContent = `AI exports: ${s.pictures} slides, ${s.flagged} flagged, ${s.duplicateGroups} duplicate group${s.duplicateGroups === 1 ? '' : 's'}, ${s.problems} not taken or failed.`
        + `${packs.changes ? ` Since the last run: ${s.changed} changed, ${s.added} new, ${s.removed} gone.` : ''}`;
      try {
        await arm(review, packs.review, at, 'AI Review', aiReviewZipName(zipName), live);
        reviewHint.hidden = false;
        if (packs.changes) { await arm(changes, packs.changes, at, 'AI Changes', aiChangesZipName(zipName), live); changesHint.hidden = false; }
        else if (live()) { changesHint.textContent = `AI Changes: ${packs.changesWhy}`; changesHint.hidden = false; }
      } catch (e) {
        if (live()) status.textContent = `The AI zips could not be made: ${String((e as Error)?.message ?? e)}`;
      }
    })();
  }
  function clear(): void {
    gen++; el.hidden = true; status.textContent = '';
    for (const b of [review, changes]) { b.hidden = true; b.onclick = null; }
    reviewHint.hidden = changesHint.hidden = true;
  }
  return { el, offer, clear };
}
