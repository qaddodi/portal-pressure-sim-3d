// The proof's pages (scripts/notes-proof.mjs steps b and c): a talk's notes laid out by the app's own code from the captured figures, on Letter (a Mac, 1280 px wide) and on an iPhone
// (US Letter, the one sheet: notes-pages.ts PAPER), and every sheet judged against the owner's rules (scripts/notes-proof/checks.ts). The notes are written into a
// blank page of the dev server's origin by handout.ts openHandout, the same call the notes page makes once its figures are drawn (figures/notes-page.ts), so the sheets are the app's.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

/** The devices the notes are judged on. */
export const DEVICES = {
  letter: { viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2, locale: 'en-US' },
};
/** Cells a millimetre for the figures' ink and the hole check. */
const CPM = 4;
const KEY = 'pps3d.scripts';

/** In the page: writes the notes of `id` with `figs` ({block: svg}) by openHandout, as the notes page does. */
async function writeNotes([id, figs]) {
  await import(/** @type {string} */ ('/src/boot/started.ts'));
  const { loadDeck } = await /** @type {Promise<typeof import('../../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts')));
  const h = await /** @type {Promise<typeof import('../../src/ui/deck/handout.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/handout.ts')));
  window.__notesErr = '';
  h.openHandout(loadDeck(id), window, new Map(Object.entries(figs)), location.href).catch((e) => { window.__notesErr = String(e?.message ?? e); });
}

/** @typedef {Text & { parentElement: Element }} Word  a text node inside a sheet */

/** In the page: every sheet's facts and the rules judged on it, except the holes (which need the painted render). Distances in mm from the sheet's top left. */
async function probeSheets([cpm, inkSeen]) {
  const C = await /** @type {Promise<typeof import('./checks.ts')>} */ (import(/** @type {string} */ ('/scripts/notes-proof/checks.ts')));
  const r1 = (v) => Math.round(v * 10) / 10;
  const box = (r) => ({ x0: r1(r.x0), y0: r1(r.y0), x1: r1(r.x1), y1: r1(r.y1) });
  const sheets = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('.full.paged .sheet')]);
  const out = [];
  for (const [si, sh] of sheets.entries()) {
    const S = sh.getBoundingClientRect(), wMm = (sh.offsetWidth * 25.4) / 96, hMm = (sh.offsetHeight * 25.4) / 96, k = wMm / S.width;
    const mm = (r) => ({ x0: (r.left - S.left) * k, y0: (r.top - S.top) * k, x1: (r.right - S.left) * k, y1: (r.bottom - S.top) * k });
    const cs = getComputedStyle(sh), px = (v) => (parseFloat(v) * 25.4) / 96;
    const head = sh.querySelector('.sheet-head'), foot = sh.querySelector('.sheet-foot'), band = sh.querySelector(':scope > .band:not(.plate-band)');
    const area = { x0: px(cs.paddingLeft), x1: wMm - px(cs.paddingRight), y0: head ? mm(head.getBoundingClientRect()).y1 : px(cs.paddingTop),
      y1: foot ? mm(foot.getBoundingClientRect()).y0 : hMm - px(cs.paddingBottom) };
    // (the block a thing belongs to: its section's title, or the last title printed before it, for a piece of a block that goes on in the columns)
    const titleOf = (el) => (el.closest('section')?.querySelector('h2')?.textContent
      ?? document.evaluate('preceding::h2[1]', el, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue?.textContent ?? '').replace(/^\s*\d+\s*/, '').trim();
    // (the figures: each printed picture, its block's title, its faults, its ink grid)
    const figs = [...sh.querySelectorAll('figure.fig .fig-pic > svg')].map((svg, i) => ({ i, svg, fig: svg.closest('figure.fig'), r: mm(svg.getBoundingClientRect()), title: titleOf(svg),
      no: svg.closest('figure.fig')?.querySelector('.fk-no')?.textContent?.trim() ?? '',
      inkShare: /** @type {number | undefined} */ (undefined), inkFailed: false }));
    // (the words: every word of text outside the pictures, with what it captions)
    const words = [];
    const tw = document.createTreeWalker(sh, NodeFilter.SHOW_TEXT);
    for (let n = /** @type {Word | null} */ (tw.nextNode()); n; n = /** @type {Word | null} */ (tw.nextNode())) {
      if (!n.data.trim() || n.parentElement.closest('svg')) continue;
      const cap = n.parentElement.closest('.fig-key, .pic-cap'), own = cap?.closest('figure') ?? null;
      for (const m of n.data.matchAll(/\S+/g)) {
        const rg = document.createRange();
        rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        for (const q of rg.getClientRects()) if (q.width > 0.5) words.push({ t: m[0], r: mm(q), own, el: n.parentElement, foot: !!n.parentElement.closest('.sheet-head, .sheet-foot') });
      }
    }
    // (the plates' initials, drawn by the plate's ::before: a letter printed beside the figure)
    const initials = [];
    const meas = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
    for (const body of /** @type {NodeListOf<HTMLElement>} */ (sh.querySelectorAll('.plate-body[data-dc]'))) {
      const st = getComputedStyle(body, '::before'), b = mm(body.getBoundingClientRect()), letter = body.getAttribute('data-dc') ?? '';
      meas.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const m = meas.measureText(letter), x0 = b.x0 + parseFloat(body.style.getPropertyValue('--dc-x') || '0') + px(String(-m.actualBoundingBoxLeft));
      const lines = C.linesOf([...body.querySelectorAll('.plate-text')].flatMap((t) => {
        const rs = [], w2 = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
        for (let n = /** @type {Text | null} */ (w2.nextNode()); n; n = /** @type {Text | null} */ (w2.nextNode())) { if (!n.data.trim()) continue; const rg = document.createRange();
          rg.selectNodeContents(n); rs.push(...[...rg.getClientRects()].map(mm)); }
        return rs;
      }));
      // (the letter stands three body lines deep from the first line's top: its ink, measured in its own face)
      const top = lines[0]?.y0 ?? b.y0, lh = lines.length > 1 ? lines[1].y0 - lines[0].y0 : 4.41;
      const r = { x0, y0: top, x1: x0 + px(String(m.actualBoundingBoxLeft + m.actualBoundingBoxRight)), y1: top + C.DC_DEPTH * lh - 0.6 };
      initials.push({ kind: 'plate', letter, r, faults: C.initialFaults(r, lines), title: titleOf(body) });
      words.push({ t: `initial ${letter}`, r, own: null, foot: false });
    }
    // (the columns' initials: the first letter of the notes' opening paragraph, floated)
    for (const p of sh.querySelectorAll('.say:not(.cont) > p.lead:first-child')) {
      if (p.closest('.plate-text')) continue;
      const n = /** @type {Text[]} */ ([...p.childNodes]).find((c) => c.nodeType === 3 && c.data.trim());
      if (!n) continue;
      const at = n.data.search(/\S/), rg = document.createRange();
      rg.setStart(n, at); rg.setEnd(n, at + 1);
      const lr = rg.getBoundingClientRect(), r = mm(lr);
      const rest = document.createRange(); rest.setStart(n, at + 1); rest.setEnd(n, n.data.length);
      const lines = C.linesOf([...rest.getClientRects()].map(mm));
      initials.push({ kind: 'column', letter: n.data[at], r, faults: C.initialFaults(r, lines), title: titleOf(p) });
    }
    // (the figures' names, as laid out (grown) on paper)
    const names = figs.flatMap((f) => [...f.svg.querySelectorAll('g[data-name]')].map((g) => {
      // (a name's halo is a second text of the same words under it: each is counted once)
      const texts = [...g.querySelectorAll('text')].map((t) => ({ t: t.textContent, r: mm(t.getBoundingClientRect()) }))
        .filter((t, i, a) => !a.slice(0, i).some((q) => q.t === t.t && Math.abs(q.r.x0 - t.r.x0) < 0.3 && Math.abs(q.r.y0 - t.r.y0) < 0.3));
      const all = texts.map((t) => t.r);
      return { f, text: texts.map((t) => t.t).join(' '), texts, r: { x0: Math.min(...all.map((q) => q.x0)), y0: Math.min(...all.map((q) => q.y0)),
        x1: Math.max(...all.map((q) => q.x1)), y1: Math.max(...all.map((q) => q.y1)) } };
    })).filter((n) => n.texts.length);

    // rule 1: each figure's ink, as it prints (the svg drawn whole: the picture through its mask, its leaders and names), and the words near it
    const near = [], edge = [];
    for (const f of figs) {
      const W = Math.max(1, Math.round((f.r.x1 - f.r.x0) * cpm)), H = Math.max(1, Math.round((f.r.y1 - f.r.y0) * cpm));
      const clone = /** @type {Element} */ (f.svg.cloneNode(true));
      clone.setAttribute('width', String(W)); clone.setAttribute('height', String(H));
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
      try { await img.decode(); } catch { f.inkFailed = true; continue; }
      const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d', { willReadFrequently: true }));
      g.drawImage(img, 0, 0, W, H);
      const mask = C.inkMask(g.getImageData(0, 0, W, H).data, W, H, inkSeen), s = C.sums(mask, W, H);
      f.inkShare = r1((100 * C.countIn(s, W, H, 0, 0, W, H)) / (W * H));
      // rule 14: no ink in the printer's dead band at the paper's edge
      const dead = C.edgeInk(mask, W, H, f.r, cpm, wMm);
      if (dead) edge.push({ figure: f.title, figNo: f.no, cells: dead.cells, at: box(dead.at) });
      for (const w of words) {
        if (w.own === f.fig || C.rectGap(w.r, f.r) >= C.WORD_AIR_MM) continue;
        const cell = { x0: (w.r.x0 - f.r.x0) * cpm, y0: (w.r.y0 - f.r.y0) * cpm, x1: (w.r.x1 - f.r.x0) * cpm, y1: (w.r.y1 - f.r.y0) * cpm };
        const hit = C.nearestInk(mask, s, W, H, cell, C.WORD_AIR_MM * cpm);
        if (hit) near.push({ w, f, d: hit.d / cpm, what: 'ink', at: { x: f.r.x0 + hit.x / cpm, y: f.r.y0 + hit.y / cpm } });
      }
    }
    for (const nm of names) for (const w of words) {
      if (w.own === nm.f.fig) continue;
      const d = C.rectGap(w.r, nm.r);
      if (d < C.WORD_AIR_MM) near.push({ w, f: nm.f, d, what: `the name "${nm.text}"`, at: { x: (nm.r.x0 + nm.r.x1) / 2, y: (nm.r.y0 + nm.r.y1) / 2 } });
    }
    // (one fault a line of words and a figure: its nearest word, and how many of its words are too near)
    const groups = new Map();
    for (const n of near) {
      const key = `${n.f.i}|${Math.round((n.w.r.y0 + n.w.r.y1) * 2)}`, g = groups.get(key);
      if (!g) groups.set(key, { ...n, n: 1, ws: new Set([n.w]) });
      else { if (!g.ws.has(n.w)) { g.ws.add(n.w); g.n++; } if (n.d < g.d) Object.assign(g, { w: n.w, d: n.d, what: n.what, at: n.at }); }
    }
    const wordsNear = [...groups.values()].map((g) => ({ figure: g.f.title, figNo: g.f.no, word: g.w.t, words: g.n, mm: r1(g.d), near: g.what, word_at: box(g.w.r),
      ink_at: { x: r1(g.at.x), y: r1(g.at.y) } })).sort((a, b) => a.mm - b.mm);

    // rule 4: the strong ink under each name's letters (its type box less the space above and below the letters)
    const onInk = /** @type {{ figure: string, figNo?: string, name: string, cells?: number, of?: number, share?: number, at?: object, error?: string }[]} */ ([]),
      onPlate = [];
    for (const nm of names) {
      let cells = 0, of = 0;
      const fr = nm.f.r, fw = fr.x1 - fr.x0, fh = fr.y1 - fr.y0, ink = nm.f.svg.getAttribute('data-ink');
      // (a plate is tissue to its edges (wrap.ts isPlate): every name on it stands on the drawing by design, so it is listed apart, never counted as a fault)
      const plate = nm.f.svg.hasAttribute('data-plate');
      if (!ink) { onInk.push({ figure: nm.f.title, name: nm.text, error: 'the figure carries no ink grid (data-ink)' }); continue; }
      // (the ink grid covers the picture only: a figure whose view is widened for a column of names is wider than its picture, so a client x maps through the view box to the picture)
      const vb = (nm.f.svg.getAttribute('viewBox') ?? '').split(' ').map(Number), im = nm.f.svg.querySelector('image');
      const pw = im ? Number(im.getAttribute('width')) : 0, ph = im ? Number(im.getAttribute('height')) : 0;
      const toPic = vb.length === 4 && pw > 0 && ph > 0
        ? { x: (px) => ((px - fr.x0) / fw * vb[2] + vb[0]) / pw, y: (py) => ((py - fr.y0) / fh * vb[3] + vb[1]) / ph }
        : { x: (px) => (px - fr.x0) / fw, y: (py) => (py - fr.y0) / fh };
      for (const t of nm.texts) {
        const pad = (t.r.y1 - t.r.y0) * 0.18;
        const c = C.nameInk(ink, { x0: toPic.x(t.r.x0), y0: toPic.y(t.r.y0 + pad), x1: toPic.x(t.r.x1), y1: toPic.y(t.r.y1 - pad) });
        if (c) { cells += c.cells; of += c.of; }
      }
      if (cells >= C.NAME_INK_CELLS) (plate ? onPlate : onInk).push({ figure: nm.f.title, figNo: nm.f.no, name: nm.text, cells, of, share: r1((100 * cells) / Math.max(1, of)), at: box(nm.r) });
    }
    onInk.sort((a, b) => (b.share ?? 0) - (a.share ?? 0));
    // (rule 4's other half: two names of one figure whose letters run into each other once laid out on paper)
    const clash = [];
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const a = names[i], b = names[j];
      if (a.f !== b.f) continue;
      let over = 0;
      const meet = (p, q) => Math.max(0, Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) * Math.max(0, Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0));
      for (const p of a.texts) for (const q of b.texts) over += meet(p.r, q.r);
      if (over > 0.3) clash.push({ figure: a.f.title, figNo: a.f.no, names: [a.text, b.text], mm2: r1(over), at: box({ x0: Math.min(a.r.x0, b.r.x0), y0: Math.min(a.r.y0, b.r.y0),
        x1: Math.max(a.r.x1, b.r.x1), y1: Math.max(a.r.y1, b.r.y1) }) });
    }
    // rule 13: every head on the type scale, none ending on a word alone (the kind of a head is its class: a title is an h2, a key line the paragraph under .line-say)
    const headKind = (e) => (e.tagName === 'H2' ? 'h2' : e.matches('.line-say p') ? 'key' : e.matches('.kick') ? 'kick' : e.matches('.lbl') ? 'lbl' : e.matches('.from') ? 'from' : e.matches('.q') ? 'q' : '');
    const heads = [];
    for (const e of sh.querySelectorAll('h2, .line-say p, .kick, .lbl, .from, .q')) {
      const kind = headKind(e);
      if (!kind || e.closest('.sheet-head, .sheet-foot, svg')) continue;
      const rg = document.createRange();
      rg.selectNodeContents(e);
      const rows = [];
      for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) { const row = rows.find((y) => Math.abs(y.t - q.top) < q.height * 0.5); if (row) { row.l = Math.min(row.l, q.left); row.r = Math.max(row.r, q.right); } else rows.push({ t: q.top, l: q.left, r: q.right }); }
      if (!rows.length) continue;
      rows.sort((a, b) => a.t - b.t);
      let lastWords = 0, lastWord = '';
      if (rows.length > 1) {
        const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n = /** @type {Text | null} */ (tw.nextNode()); n; n = /** @type {Text | null} */ (tw.nextNode())) for (const m of n.data.matchAll(/\S+/g)) {
          const r2 = document.createRange(); r2.setStart(n, m.index); r2.setEnd(n, m.index + m[0].length);
          const q = r2.getClientRects()[0];
          if (q && Math.abs(q.top - /** @type {{ t: number }} */ (rows.at(-1)).t) < q.height * 0.5) { lastWords++; lastWord = m[0]; }
        }
      }
      const fact = { kind, text: (e.textContent ?? '').trim().slice(0, 60), pt: r1(parseFloat(getComputedStyle(e).fontSize) * 0.75), lines: rows.length, lastWords, lastWord, at: mm(e.getBoundingClientRect()) };
      const faults = C.headFaults(fact);
      if (faults.length) heads.push({ ...fact, at: box(fact.at), faults });
    }
    // (a chart that printed its waiting words in place of its picture: its numbers were not ready when the notes were laid out)
    const pending = [...sh.querySelectorAll('p, div, span, text')].filter((e) => !e.children.length && !e.closest('.pic-cap, .fig-key') && /^\s*Working this out\b/.test(e.textContent ?? ''))
      .map((e) => ({ title: titleOf(e), words: (e.textContent ?? '').trim(), at: box(mm(e.getBoundingClientRect())) }));

    // rule 3: the figures' own faults
    const figFaults = figs.flatMap((f) => { const a = f.svg.getAttribute('data-faults'); return a ? [{ figure: f.title, figNo: f.no, faults: a.split('; '), at: box(f.r) }] : []; });
    const noInk = figs.filter((f) => !f.svg.getAttribute('data-ink')).map((f) => f.title);

    // (for the holes, judged on the painted render in node's next step: the type area, the columns and what is drawn, mm)
    const gap = 6, cw = (area.x1 - area.x0 - gap) / 2;
    const cols = [{ x0: area.x0, x1: area.x0 + cw }, { x0: area.x1 - cw, x1: area.x1 }];
    // rule 6: every text box inside the sheet's padding box (the words, and the letters a figure's own labels print)
    const safe = { x0: px(cs.paddingLeft), x1: wMm - px(cs.paddingRight), y0: px(cs.paddingTop), y1: hMm - px(cs.paddingBottom) };
    // (`in`: the element's place, six ancestors up, each with its x extent in mm, so a fault says which box carried the text out)
    const where = (e) => { const p = []; for (let x = e; x && x !== sh && p.length < 6; x = x.parentElement) p.push(`${(() => { const q = mm(x.getBoundingClientRect()); return `[${Math.round(q.x0)}-${Math.round(q.x1)}]`; })()}${x.tagName.toLowerCase()}${x.className && typeof x.className === 'string' ? `.${x.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`); return p.join(' < '); };
    const texts = [...words.filter((w) => !String(w.t).startsWith('initial ')).map((w) => ({ t: w.t, r: w.r, foot: w.foot, fig: false, in: w.el ? where(w.el) : '' })),
      ...[...sh.querySelectorAll('svg text, svg tspan')].filter((e) => !e.closest('defs') && (e.textContent ?? '').trim() && !(e.tagName === 'tspan' && e.parentElement?.tagName === 'text'))
        .map((e) => ({ t: (e.textContent ?? '').trim().slice(0, 40), r: mm(e.getBoundingClientRect()), foot: false, fig: true, in: where(e) })).filter((x) => x.r.x1 > x.r.x0)];
    const margin = C.marginFaults(texts, safe).map((f) => ({ ...f, at: box(f.at) }));
    // rule 7: a text set in a face the notes do not carry (the faces the page's own @font-face names are `carried`)
    const carried = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/^['"]|['"]$/g, '').toLowerCase()));
    const fam = (e) => getComputedStyle(e).fontFamily;
    const fonts = C.fontFaults([...words.filter((w) => w.el).map((w) => ({ t: w.t, family: fam(w.el) })),
      ...[...sh.querySelectorAll('svg text')].map((e) => ({ t: (e.textContent ?? '').trim().slice(0, 30), family: fam(e) }))], carried);
    // rule 8: a label cut by its own picture's edge (each figure's text boxes against the figure's box)
    const clipped = [];
    for (const f of figs) {
      const own = [...f.svg.querySelectorAll('text')].filter((e) => !e.closest('defs') && (e.textContent ?? '').trim())
        .map((e) => ({ t: (e.textContent ?? '').trim().slice(0, 50), r: mm(e.getBoundingClientRect()), name: e.closest('[data-name]')?.getAttribute('data-name') ?? '' })).filter((x) => x.r.x1 > x.r.x0);
      // (a name's halo is a second text of the same words under it: each is counted once)
      for (const c of C.clippedLabels(own, f.r)) if (!clipped.some((o) => o.t === c.t && Math.abs(o.at.x0 - r1(c.at.x0)) < 0.2 && Math.abs(o.at.y0 - r1(c.at.y0)) < 0.2)) clipped.push({ ...c, name: own.find((o) => o.t === c.t && o.r === c.at)?.name ?? '', figure: f.title, no: f.no, at: box(c.at) });
    }
    // rules 9 to 12: the marks of every block's text, texts over each other, a word cut by its box, a lone short last line
    const blockEls = [...sh.querySelectorAll('p, li, h1, h2, h3, h4, td, th, dt, dd')].filter((e) => !e.closest('svg') && !e.querySelector('p, li, h1, h2, h3, h4, td, th'));
    const seenText = new Set(), marks = [];
    for (const e of blockEls) {
      const txt = (e.textContent ?? '').replace(/\u00AD/g, '').trim();
      if (!txt || seenText.has(txt)) continue;
      seenText.add(txt);
      for (const f of C.textFaults(txt)) marks.push({ ...f, in: where(e) });
    }
    const keyed = new Map(), ids = [];
    const idOf = (k) => { if (!keyed.has(k)) keyed.set(k, keyed.size); return keyed.get(k); };
    for (const w of words) if (!w.foot && w.el && !String(w.t).startsWith('initial ')) ids.push({ t: w.t, r: w.r, id: idOf(`b${[...sh.querySelectorAll('*')].indexOf(w.el.closest('p, li, h1, h2, h3, h4, td, th, figcaption') ?? w.el)}`) });
    // (a text the picture does not show, opacity 0, hidden or no fill, is no text on paper)
    const shown = (e) => { for (let x = e; x && x !== sh; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) === 0) return false; } const c = getComputedStyle(e); return !(c.fill === 'none' && c.stroke === 'none') && Number(c.fillOpacity) > 0; };
    for (const e of sh.querySelectorAll('svg text')) {
      if (e.closest('defs') || !(e.textContent ?? '').trim() || !shown(e)) continue;
      const r = mm(e.getBoundingClientRect());
      if (r.x1 > r.x0) ids.push({ t: (e.textContent ?? '').trim().slice(0, 40), r, id: idOf(`s${(e.textContent ?? '').trim()}|${Math.round(r.x0)}|${Math.round(r.y0)}`), kind: e.closest('[data-name]') ? 'name' : e.closest('svg')?.closest('.chart, [data-chart]') ? 'chart' : 'label' });
    }
    const kindOf = new Map(ids.map((x) => [x.t, x.kind ?? 'text']));
    const seenO = new Set();
    const overlaps = C.overlappingTexts(ids.filter((x) => !/[\u{1D400}-\u{1D7FF}]/u.test(x.t))).filter((o) => { const k = `${o.a}|${o.b}|${Math.round(o.at.x0)}|${Math.round(o.at.y0)}`; if (seenO.has(k)) return false; seenO.add(k); return true; }).map((o) => ({ ...o, at: box(o.at), kinds: `${kindOf.get(o.a)}/${kindOf.get(o.b)}` }));
    const clipOf = (e) => { for (let x = e.parentElement; x && x !== sh; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') return mm(x.getBoundingClientRect()); } return null; };
    const cut = C.cutWords(words.filter((w) => !w.foot && w.el).map((w) => ({ t: w.t, r: w.r, clip: clipOf(w.el) }))).map((c) => ({ ...c, at: box(c.at) }));
    const byBlock = new Map();
    for (const w of words) { const b = w.el?.closest('p, li'); if (b && !b.closest('svg, .sheet-head, .sheet-foot, figure')) { (byBlock.get(b) ?? byBlock.set(b, []).get(b)).push(w); } }
    const widows = [];
    for (const [b, ws] of byBlock) {
      const rows = new Map();
      for (const w of ws) { const k = Math.round(((w.r.y0 + w.r.y1) / 2) / 1.2); (rows.get(k) ?? rows.set(k, []).get(k)).push(w.t); }
      const lines = [...rows.entries()].sort((a, c) => a[0] - c[0]).map((x) => x[1]);
      if (C.widowLine(lines)) widows.push({ t: lines.at(-1).join(' '), at: box(ws.at(-1).r), in: where(b) });
    }
    // (Rule 14, 17 Dec review kind H: an algorithm (a flowchart, drawn for both columns: svg data-wide) prints its 12 px words at no less than ALGO_MIN_PT, whether across the sheet or in a column)
    const smallAlgos = [...sh.querySelectorAll('figure.pic svg[data-wide]')].flatMap((svg) => {
      const vb = /** @type {SVGSVGElement} */ (svg).viewBox.baseVal, k = vb.width ? svg.getBoundingClientRect().width / vb.width : 1, pt = 12 * k * 0.75;
      return pt < C.ALGO_MIN_PT ? [{ no: svg.closest('figure.pic')?.querySelector('.fk-no')?.textContent?.trim() ?? '', pt: r1(pt), at: box(mm(svg.getBoundingClientRect())) }] : [];
    });
    const content = [...words.filter((w) => !w.foot).map((w) => w.r), ...figs.map((f) => f.r),
      ...[...sh.querySelectorAll('svg, hr')].filter((e) => !/** @type {Element} */ (e.parentElement).closest('svg') && !e.closest('.sheet-head, .sheet-foot')).map((e) =>
        mm(e.getBoundingClientRect()))];
    const held = si === sheets.length - 1 ? C.afterLast(cols, content, area.y1) : [];
    out.push({ sheet: si + 1, wMm: r1(wMm), hMm: r1(hMm), area: box(area), held: held.map((h) => ({ ...h, y0: Number.isFinite(h.y0) ? h.y0 : area.y0 })),
      figures: figs.map((f) => ({ title: f.title, no: f.no, at: box(f.r), inkShare: f.inkShare ?? null, inkFailed: !!f.inkFailed })),
      wordsNear, edge, onInk, onPlate, clash, heads, pending, figFaults, noInk, margin, fonts, clipped, marks, overlaps, cut, widows, smallAlgos, cover: band ? box(mm(band.getBoundingClientRect())) : null,
      initials: initials.map((x) => ({ kind: x.kind, letter: x.letter, title: x.title, at: box(x.r), faults: x.faults })) });
  }
  return out;
}

/** In the page: the holes of one sheet from its painted render (a PNG, base64). */
async function holesOf([png, area, held, wMm, cpm, holeW, holeH, white]) {
  const C = await /** @type {Promise<typeof import('./checks.ts')>} */ (import(/** @type {string} */ ('/scripts/notes-proof/checks.ts')));
  const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const cv = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height }),
    g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d', { willReadFrequently: true }));
  g.drawImage(bmp, 0, 0);
  const d = g.getImageData(0, 0, bmp.width, bmp.height).data, ppm = bmp.width / wMm;
  const W = Math.floor(wMm * cpm), H = Math.floor((bmp.height / ppm) * cpm), paper = new Uint8Array(W * H).fill(1);
  // (a cell is paper only when every pixel in it is)
  for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) {
    const i = (y * bmp.width + x) * 4;
    if (d[i] >= white && d[i + 1] >= white && d[i + 2] >= white) continue;
    const cx = Math.floor((x / ppm) * cpm), cy = Math.floor((y / ppm) * cpm);
    if (cx < W && cy < H) paper[cy * W + cx] = 0;
  }
  const sc = (r) => ({ x0: r.x0 * cpm, y0: r.y0 * cpm, x1: r.x1 * cpm, y1: r.y1 * cpm });
  return C.holes(paper, W, H, sc(area), { w: holeW * cpm, h: holeH * cpm }, held.map(sc))
    .map((r) => ({ x0: Math.round((r.x0 / cpm) * 10) / 10, y0: Math.round((r.y0 / cpm) * 10) / 10, w: Math.round(((r.x1 - r.x0) / cpm) * 10) / 10, h: Math.round(((r.y1 - r.y0) / cpm) * 10) / 10 }));
}

/** In the page: red boxes over one sheet where its faults are (taken off again by `unmark`). */
function mark([si, boxes]) {
  const sh = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.full.paged .sheet'))[si], k = (sh.offsetWidth * 25.4) / 96 / sh.getBoundingClientRect().width;
  const S = sh.getBoundingClientRect(), z = parseFloat(getComputedStyle(/** @type {HTMLElement} */ (document.getElementById('full'))).zoom) || 1;
  const layer = document.createElement('div');
  layer.className = 'proof-marks';
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:99';
  if (getComputedStyle(sh).position === 'static') sh.style.position = 'relative';
  for (const b of boxes) {
    const e = document.createElement('div'), mmPx = 96 / 25.4;
    e.style.cssText = `position:absolute;left:${b.x0 * mmPx}px;top:${b.y0 * mmPx}px;width:${Math.max(1, (b.x1 - b.x0) * mmPx)}px;height:${Math.max(1, (b.y1 - b.y0) * mmPx)}px;`
      + `outline:1.5px solid ${b.c};background:${b.c}22`;
    layer.append(e);
  }
  sh.append(layer);
  return { k, S: S.width, z };
}
const unmark = () => { for (const e of document.querySelectorAll('.proof-marks')) e.remove(); };

const PAINT = '.full.paged .sheet svg:not(svg svg) { background: #000 !important; } .full.paged .sheet svg:not(svg svg) * { visibility: hidden !important; }';

/**
 * Lays out talk `id`'s notes from `figs` on each device and judges every sheet. Writes the sheets' pictures to `<out>pages/`. Returns { device: { sheets, ms, error? } }.
 * `mine`: custom decks to put in the library first. `pick(total)` names the 1-based sheets to photograph (default: all); `light` (scripts/notes-pages.mjs) skips the hole check, the marked
 * copies and the sheet pictures (the rules' facts are still read, so `pending` charts show) and writes the talk's print as `<out>pdf/<talk>-<device>.pdf` instead.
 */
export async function renderTalk({ base, id, figs, out, mine = /** @type {unknown[]} */ ([]), say = console.log, ink = 12, only = Object.keys(DEVICES),
  pick = /** @type {((total: number) => number[]) | null} */ (null), light = false }) {
  mkdirSync(`${out}pages`, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const res = {};
  try {
    for (const dev of only) {
      const t0 = Date.now();
      const ctx = await browser.newContext({ ...DEVICES[dev], serviceWorkers: 'block' });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 300)));
      await page.addInitScript(([key, list]) => { if (list.length) localStorage.setItem(key, JSON.stringify(list)); }, [KEY, mine]);
      try {
        await page.goto(`${base}__proof/blank.html`);
        await page.evaluate(writeNotes, [id, figs]);
        await page.waitForFunction(() => window.__notesErr || document.querySelectorAll('.full.paged:not([aria-hidden]) .sheet').length > 0, null, { timeout: Number(process.env.PROOF_SHEETS_MS || 600000), polling: 500 });
        const err = await page.evaluate(() => window.__notesErr);
        if (err) throw new Error(`the notes could not be made: ${err}`);
        await page.evaluate(() => document.fonts.ready);
        // (an iPhone shows the sheets scaled to its screen; they print at their size, so they are judged at it)
        await page.evaluate(() => document.getElementById('full')?.style.setProperty('--sheet-fit', '1'));
        await page.waitForTimeout(300);
        const sheets = await page.evaluate(probeSheets, [CPM, ink]);
        const els = await page.$$('.full.paged .sheet');
        const want = pick ? new Set(pick(els.length)) : null, pages = [];
        if (light) {
          // (the real file: Chromium's print of the page, as Print notes makes it (the @page the notes add); scripts/notes-pages.mjs cuts its pages into pictures)
          mkdirSync(`${out}pdf`, { recursive: true });
          const pdf = `${out}pdf/${id}-${dev}.pdf`;
          await page.emulateMedia({ media: 'print' });
                    await page.pdf({ path: pdf, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 }, preferCSSPageSize: true });
          res[dev] = { sheets, total: els.length, pdf, ms: Date.now() - t0, errors: errs };
          say(`${id} ${dev}: ${els.length} sheets, pdf written in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
          continue;
        }
        for (let i = 0; i < els.length; i++) {
          if (want && !want.has(i + 1)) continue;
          const tag = `${id}-${dev}-${String(i + 1).padStart(2, '0')}`;
          await els[i].screenshot({ path: `${out}pages/${tag}.jpg`, type: 'jpeg', quality: 82 });
          pages.push({ n: i + 1, file: `${out}pages/${tag}.jpg` });
        }
        // rule 2: the holes, on a render with every figure and chart painted solid
        const { HOLE_W_MM, HOLE_H_MM, PAPER_WHITE } = await page.evaluate(() => /** @type {Promise<typeof import('./checks.ts')>} */ (import(/** @type {string} */ ('/scripts/notes-proof/checks.ts')))
          .then((m) => ({ HOLE_W_MM: m.HOLE_W_MM, HOLE_H_MM: m.HOLE_H_MM, PAPER_WHITE: m.PAPER_WHITE })));
        const style = await page.addStyleTag({ content: PAINT });
        await page.waitForTimeout(150);
        for (let i = 0; i < els.length; i++) {
          const png = (await els[i].screenshot({ type: 'png' })).toString('base64'), s = sheets[i];
          s.holes = await page.evaluate(holesOf, [png, s.area, s.held, s.wMm, CPM, HOLE_W_MM, HOLE_H_MM, PAPER_WHITE]);
          // (on the talk's last sheet a blank that reaches the foot beside the column the talk ends in is the columns left unbalanced: named apart)
          if (i === els.length - 1) for (const h of s.holes) if (h.y0 + h.h >= s.area.y1 - 1) h.balance = true;
          // (a blank inside the opening's cover band (the title, the summary, the outline) is the cover's own design: named apart)
          for (const h of s.holes) {
            const cx = h.x0 + h.w / 2, cy = h.y0 + h.h / 2, c = s.cover;
            if (c && cx > c.x0 && cx < c.x1 && cy > c.y0 && cy < c.y1) h.cover = true;
          }
        }
        await style.evaluate((e) => e.remove());
        // (the sheets with faults again, with each fault boxed: red words too near a figure, orange a name on a stroke, blue a hole, purple a faulty figure or initial)
        for (let i = 0; i < els.length; i++) {
          const s = sheets[i], boxes = [
            ...s.wordsNear.map((f) => ({ ...f.word_at, c: '#e00000' })), ...s.onInk.filter((f) => f.at).map((f) => ({ ...f.at, c: '#ff8c00' })), ...s.clash.map((f) => ({ ...f.at, c: '#ff8c00' })),
            ...s.holes.map((h) => ({ x0: h.x0, y0: h.y0, x1: h.x0 + h.w, y1: h.y0 + h.h, c: '#0060ff' })),
            ...s.figFaults.map((f) => ({ ...f.at, c: '#9b00d0' })), ...s.pending.map((f) => ({ ...f.at, c: '#9b00d0' })),
            ...s.margin.map((f) => ({ ...f.at, c: '#e00000' })), ...s.heads.map((f) => ({ ...f.at, c: '#00a050' })), ...s.clipped.map((f) => ({ ...f.at, c: '#e00000' })), ...s.initials.filter((x) => x.faults.length).map((x) => ({ ...x.at, c: '#9b00d0' }))];
          if (!boxes.length) continue;
          await page.evaluate(mark, [i, boxes]);
          await els[i].screenshot({ path: `${out}pages/${id}-${dev}-${String(i + 1).padStart(2, '0')}-marked.jpg`, type: 'jpeg', quality: 82 });
          await page.evaluate(unmark);
        }
        res[dev] = { sheets, ms: Date.now() - t0, errors: errs };
        say(`${id} ${dev}: ${sheets.length} sheets in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      } catch (e) {
        res[dev] = { sheets: [], ms: Date.now() - t0, error: String(/** @type {Error} */ (e)?.message ?? e).slice(0, 400), errors: errs };
        say(`${id} ${dev}: FAILED ${res[dev].error}`);
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); }
  return res;
}
