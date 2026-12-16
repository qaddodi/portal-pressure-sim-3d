// Complete Book PDF compiler (all built-in talks in canonical order):
// book cover, master Table of Contents, and structured US Letter chapters using the notes' PAPER_VARS and expanded clinical facts.
import type { Deck } from '../../decks/schema.ts';
import { isFactKey, factText } from '../../clinical/facts.ts';
import { textbook } from '../../decks/say/textbook.ts';
import { CREDIT } from '../shell/words.ts';
import { curlyQuotes } from './notes-quotes.ts';
import { pageCSS } from './notes-pages.ts';
import { PAPER_VARS } from './notes-wait.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const expandFacts = (t: string): string => t.replace(/\{fact:([^}]+)\}/g, (_, k: string) => (isFactKey(k) ? factText(k) : ''));
const clean = (t: string): string => textbook(expandFacts(t)).replace(/\{[^}]+\}/g, '').replace(/\s+/g, ' ').trim();

// lint-ok raw-colour: standalone print stylesheet for Complete Book PDF
const BOOK_CSS = `
${pageCSS()}
:root { ${PAPER_VARS} }
* { box-sizing: border-box; }
body { margin: 0; background: var(--panel); font: 9pt/1.4 "Inter", -apple-system, BlinkMacSystemFont, sans-serif; color: var(--ink); }
.bar { position: sticky; top: 0; z-index: 9; display: flex; gap: 10px; justify-content: center; padding: 10px; background: var(--ink); color: var(--paper); }
.bar button { padding: 6px 14px; border: 0; border-radius: 6px; font: 600 13px/1.2 inherit; cursor: pointer; background: var(--paper); color: var(--ink); }
.book { max-width: 215.9mm; margin: 12px auto; background: var(--paper); border: 1px solid var(--rule); }
.b-cover, .b-toc, .b-ch { padding: 16mm 15mm 17mm; page-break-after: always; break-after: page; }
.b-cover { min-height: 278.8mm; display: flex; flex-direction: column; justify-content: space-between; }
.b-kicker { font-size: 8pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); margin: 0 0 4mm; }
.b-cover h1 { font-size: 36pt; line-height: 1.06; margin: 0 0 6mm; letter-spacing: -.02em; }
.b-sub { font-size: 13pt; line-height: 1.4; color: var(--ink-2); max-width: 145mm; }
.b-meta { display: flex; justify-content: space-between; align-items: flex-end; border-top: 1.5pt solid var(--ink); padding-top: 5mm; }
.b-meta .b-cr { color: var(--ink-3); font-size: 8.5pt; }
.b-toc h2 { font-size: 18pt; margin: 0 0 5mm; border-bottom: 1.5pt solid var(--ink); padding-bottom: 2.5mm; }
.b-toc ol { columns: 2; column-gap: 8mm; margin: 0; padding-left: 6mm; font-size: 8.6pt; }
.b-toc li { margin-bottom: 2mm; break-inside: avoid; }
.b-toc a { color: inherit; text-decoration: none; font-weight: 600; }
.b-toc .b-tm { display: block; font-size: 7.4pt; color: var(--ink-3); font-weight: 400; }
.b-ch-head { border-bottom: 1.5pt solid var(--ink); padding-bottom: 3.5mm; margin-bottom: 4.5mm; }
.b-ch-head h2 { margin: 0; font-size: 18pt; line-height: 1.12; }
.b-ch-sum { margin: 1.5mm 0 0; color: var(--ink-2); font-size: 8.8pt; }
.b-ch-cols { columns: 2; column-gap: 6mm; }
.b-slide { break-inside: avoid; margin-bottom: 3.5mm; }
.b-slide h3 { margin: 0 0 1mm; font-size: 9.5pt; font-weight: 600; }
.b-slide p { margin: 0 0 1mm; font-size: 8.5pt; }
.b-slide .b-note { color: var(--ink-2); }
.b-checks { break-inside: avoid; margin-top: 3mm; padding: 3mm; background: var(--panel); border-left: 2pt solid var(--accent); }
.b-checks h3 { margin: 0 0 1.5mm; font-size: 7.5pt; text-transform: uppercase; letter-spacing: .1em; color: var(--accent); }
.b-checks ol { margin: 0; padding-left: 4.5mm; font-size: 8pt; }
.b-checks li { margin-bottom: 1.2mm; }
@media print { body { background: var(--paper); } .bar { display: none; } .book { margin: 0; box-shadow: none; max-width: none; } }
`;

/** Builds the compiled Complete Book HTML document across all provided `decks`. */
export function completeBookHTML(decks: readonly Deck[]): string {
  const toc = decks.map((d, i) =>
    `<li><a href="#ch-${esc(d.id)}">${esc(d.title)}</a><span class="b-tm">Chapter ${i + 1} · ${d.slides.length} slides</span></li>`).join('\n');
  const chapters = decks.map((d, idx) => {
    const obj = d.objectives.length
      ? `<div class="b-checks"><h3>Objectives</h3><ol>${d.objectives.map((o) => `<li>${esc(clean(o))}</li>`).join('')}</ol></div>`
      : '';
    const slides = d.slides.map((s, si) => {
      const line = clean(s.line || '');
      const notes = clean(s.notes || '');
      const body = `${line ? `<p>${esc(line)}</p>` : ''}${notes && notes !== line ? `<p class="b-note">${esc(notes)}</p>` : ''}`;
      return `<article class="b-slide"><h3>${si + 1}. ${esc(clean(s.title))}</h3>${body}</article>`;
    }).join('\n');
    const checks = (d.checks ?? []).length
      ? `<div class="b-checks"><h3>Chapter Review</h3><ol>${(d.checks ?? []).map(([q, a]) => `<li><strong>${esc(clean(q))}</strong> ${esc(clean(a))}</li>`).join('')}</ol></div>`
      : '';
    return `<section class="b-ch" id="ch-${esc(d.id)}">
      <header class="b-ch-head">
        <p class="b-kicker">Chapter ${idx + 1} of ${decks.length}</p>
        <h2>${esc(d.title)}</h2>
        ${d.summary ? `<p class="b-ch-sum">${esc(clean(d.summary))}</p>` : ''}
      </header>
      <div class="b-ch-cols">${obj}${slides}${checks}</div>
    </section>`;
  }).join('\n');

  return curlyQuotes(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Portal Hypertension — Complete Lecture Notes (${decks.length} Chapters)</title><style>${BOOK_CSS}</style></head><body>
<div class="bar"><button type="button" id="book-print">Print or save Complete Book as PDF</button><button type="button" id="book-close">Close</button></div>
<main class="book">
  <section class="b-cover">
    <div>
      <p class="b-kicker">Complete Curriculum Compendium · US Letter</p>
      <h1>Portal Hypertension<br>Lecture Notes</h1>
      <p class="b-sub">All ${decks.length} teaching modules compiled into a single printable reference, with objectives and chapter reviews.</p>
    </div>
    <div class="b-meta">
      <div><strong>Mohammad Almeqdadi, MD</strong><br><span class="b-cr">${esc(CREDIT)}</span></div>
    </div>
  </section>
  <section class="b-toc">
    <h2>Table of Contents</h2>
    <ol>${toc}</ol>
  </section>
  ${chapters}
</main>
</body></html>`);
}
