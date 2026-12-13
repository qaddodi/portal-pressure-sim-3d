// The printed notes' paper and the page that stands in the new tab while they are made. Kept apart from the notes page (handout.ts, its own chunk) so the tap that opens the tab can write
// it at once: it once said "Preparing the notes…" in the system face on white, not in the notes' own type and inks (review 4 Dec E-11). handout.ts reads the same inks.
/** The notes' inks and paper, as CSS custom properties (the page is paper: light whatever the app's look). */
export const PAPER_VARS = '--ink: #1b1a18; --ink-2: #45423d; --ink-3: #75716a; --rule: #d8d3c9; --panel: #f6f3ed; --paper: #fff;';
/** The notes' body type. */
export const PAPER_FONT = "15px/1.55 Inter, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

/** The tab's page while the notes are made: the notes' paper, ink and type (Inter from the app's own fonts folder, beside `app`). */
export function notesWaitHTML(app: string): string {
  const fonts = `${app.replace(/[^/]*$/, '')}fonts/`;
  const face = /^https?:\/\/[^"'()\s]+$/.test(fonts) ? `@font-face { font-family: 'Inter'; font-weight: 400 700; src: url(${fonts}inter-latin.woff2) format('woff2'); }` : '';
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lecture notes</title>'
    + `<style>${face}:root { color-scheme: light; ${PAPER_VARS} } body { margin: 0; padding: 40px 24px; background: var(--paper); color: var(--ink-3); font: ${PAPER_FONT}; }</style>`
    + '<p>Preparing the notes…</p>';
}
