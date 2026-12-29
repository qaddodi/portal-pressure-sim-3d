// @ts-check
// The talks as the notes list names them, and the key that says which version of a talk a printed PDF was made from (scripts/notes-pdf.mjs, scripts/notes-site.mjs).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
// (the code that draws and lays out the pages: a change here prints every talk again, while the copy on the page stays good until then)
const CODE_DIRS = ['src/ui/deck', 'src/ui/capture', 'src/ui/charts', 'src/ui/styles', 'src/scene', 'src/looks', 'src/shared', 'src/debug', 'scripts/notes-pdf.mjs'];

/** @returns {Promise<{ topic: string, label: string, talks: { id: string, title: string, file: string, key: string }[] }[]>} */
export async function talkGroups() {
  const { listGroups } = await import('../src/ui/deck/notes-list/picks.ts');
  const { pdfName } = await import('../src/ui/deck/pdf-keep.ts');
  const { allCopiedDecks } = await import('../src/ui/charts/baked/make.ts');
  const { deckSig, engineKey, fnv } = await import('../src/ui/charts/baked/key.ts');
  const decks = new Map((await allCopiedDecks()).map((d) => [d.id, d]));
  return listGroups().map((g) => ({
    ...g,
    talks: g.talks.map((t) => {
      const d = decks.get(t.id);
      return { ...t, file: pdfName(t.title), key: d ? fnv(`${deckSig(d)} ${engineKey()}`) : '' };
    }),
  }));
}

/** The mark of the code that prints, from git's own trees; '' with no git. */
export function codeKey() {
  try { return CODE_DIRS.map((d) => execFileSync('git', ['rev-parse', `HEAD:${d}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().slice(0, 6)).join(''); }
  catch { return ''; }
}
