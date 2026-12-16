// 1-Page Bedside Pocket Card (US Letter quick-reference handout for any talk):
// title, QR deep-link to the interactive 3D talk, key clinical rules/takeaways, objectives, and quick review pearls.
// Pure HTML generator (zero WebGL wait, prints on a single US Letter sheet).
import type { Deck } from '../../decks/schema.ts';
import { textbook } from '../../decks/say/textbook.ts';
import { CREDIT } from '../shell/words.ts';
import { qrSvg, talkQrUrl } from './notes-qr.ts';
import { curlyQuotes } from './notes-quotes.ts';
import { pageCSS } from './notes-pages.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const clean = (t: string): string => textbook(t).replace(/\{[^}]+\}/g, '').replace(/\s+/g, ' ').trim();

// lint-ok raw-colour: standalone print stylesheet for 1-Page Bedside Pocket Card
const POCKET_CSS = ` // lint-ok raw-colour: standalone print stylesheet
${pageCSS()}
/* lint-ok raw-colour: standalone print stylesheet */
:root { --ink: #161614; --muted: #57554d; --sub: #44433d; --body: #262522; --accent: #7f1d1d; --bg: #ecebe6; --card: #f7f6f2; --rule: #e2e0d8; --foot-r: #d4d2c8; --paper: #fff; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); font: 8.4pt/1.32 "Inter", -apple-system, BlinkMacSystemFont, sans-serif; color: var(--ink); }
.bar { position: sticky; top: 0; z-index: 9; display: flex; gap: 10px; justify-content: center; padding: 10px; background: var(--ink); color: var(--paper); }
.bar button { padding: 6px 14px; border: 0; border-radius: 6px; font: 600 13px/1.2 inherit; cursor: pointer; background: var(--paper); color: var(--ink); }
.sheet { width: 215.9mm; min-height: 278.8mm; margin: 12px auto; padding: 12mm 13mm 12mm; background: var(--paper); box-shadow: 0 4px 18px rgb(0 0 0 / 12%); display: flex; flex-direction: column; }
.pk-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 6mm; border-bottom: 1.5pt solid var(--ink); padding-bottom: 3.5mm; margin-bottom: 4mm; }
.pk-kicker { margin: 0 0 1mm; font-size: 6.8pt; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--accent); }
.pk-head h1 { margin: 0; font-size: 18pt; line-height: 1.1; letter-spacing: -.015em; }
.pk-sum { margin: 1.5mm 0 0; font-size: 8.8pt; color: var(--sub); }
.pk-qr { flex: none; width: 15mm; text-align: center; }
.pk-qr .qr-svg { display: block; width: 15mm; height: 15mm; }
.pk-qr span { display: block; margin-top: .6mm; font-size: 6pt; color: var(--muted); }
.pk-cols { columns: 2; column-gap: 6mm; flex: 1 1 auto; }
.pk-sec { break-inside: avoid; margin-bottom: 3mm; padding-bottom: 2.2mm; border-bottom: .4pt solid var(--rule); }
.pk-sec h2 { margin: 0 0 .8mm; font-size: 9pt; font-weight: 600; color: var(--ink); }
.pk-sec p { margin: 0; font-size: 8.1pt; line-height: 1.32; color: var(--body); }
.pk-box { break-inside: avoid; margin-top: 2mm; padding: 2.5mm 3mm; background: var(--card); border-left: 2pt solid var(--accent); }
.pk-box h3 { margin: 0 0 1.2mm; font-size: 7.2pt; text-transform: uppercase; letter-spacing: .1em; color: var(--accent); }
.pk-box ul, .pk-box ol { margin: 0; padding-left: 4mm; font-size: 7.9pt; }
.pk-box li { margin-bottom: 1mm; }
.pk-foot { margin-top: auto; padding-top: 2.5mm; border-top: .5pt solid var(--foot-r); display: flex; justify-content: space-between; font-size: 7pt; color: var(--muted); }
@media print { body { background: var(--paper); } .bar { display: none; } .sheet { margin: 0; box-shadow: none; width: 215.9mm; min-height: 278.8mm; } }
`;

/** Builds a single US Letter 1-Page Bedside Pocket Card HTML document for talk `d`. */
export function pocketCardHTML(d: Deck): string {
  const seen = new Set<string>();
  const items = d.slides
    .filter((s) => {
      const k = (s.title ?? '').trim().toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 14)
    .map((s, i) => {
      const body = clean(s.line || s.notes || '');
      return `<article class="pk-sec"><h2>${i + 1}. ${esc(clean(s.title))}</h2>${body ? `<p>${esc(body)}</p>` : ''}</article>`;
    })
    .join('\n');

  const obj = d.objectives.length
    ? `<div class="pk-box"><h3>Key Objectives</h3><ol>${d.objectives.map((o) => `<li>${esc(clean(o))}</li>`).join('')}</ol></div>`
    : '';
  const checks = (d.checks ?? []).slice(0, 4).length
    ? `<div class="pk-box"><h3>Bedside Pearls</h3><ul>${(d.checks ?? []).slice(0, 4).map(([q, a]) => `<li><strong>${esc(clean(q))}</strong> ${esc(clean(a))}</li>`).join('')}</ul></div>`
    : '';

  return curlyQuotes(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.title)} · 1-Page Pocket Card</title><style>${POCKET_CSS}</style></head><body>
<div class="bar"><button type="button" onclick="window.print()">Print or save as PDF</button><button type="button" onclick="window.close()">Close</button></div>
<section class="sheet">
  <header class="pk-head">
    <div>
      <p class="pk-kicker">1-Page Bedside Pocket Card · Portal Hypertension</p>
      <h1>${esc(d.title)}</h1>
      ${d.summary ? `<p class="pk-sum">${esc(clean(d.summary))}</p>` : ''}
    </div>
    ${d.mine ? '' : `<div class="pk-qr">${qrSvg(talkQrUrl(d.id))}<span>Interactive 3D</span></div>`}
  </header>
  <div class="pk-cols">${items}${obj}${checks}</div>
  <footer class="pk-foot"><span>${esc(CREDIT)}</span><span>1-Page Bedside Quick Reference · US Letter</span></footer>
</section>
</body></html>`);
}
