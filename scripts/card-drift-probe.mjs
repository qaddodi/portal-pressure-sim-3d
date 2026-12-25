#!/usr/bin/env node
// What the page sets on every words card, so the node card model (scripts/text/measure.ts, scripts/text/words-model.ts) can be judged against it (review 16 Dec, lane 23 CARD-01, step 0:
// "run the model beside the DOM and log the gap"). Opens every talk in the no-GPU layout page at one screen size, goes to each stop, waits for the cards to land and settle, and writes
// one JSON line per stop: the words card's box, its padding, gap and fit knobs, and for each block in it (title, line, caveat, cite, rows) its height, width, type and the line each word
// fell on; the data card's height and planned room. Nothing is judged here: tests/words-model-drift.test.ts and `node scripts/card-drift.mjs` read the file.
//   node scripts/card-drift-probe.mjs <iphone|iphone-short|ipad-portrait|mac|...> [deck,deck] [--out file.jsonl]
// A headless run (the owner's OK of 13 Dec stands: "Don't ask me to run something just do it if you have to"); layout only, no GPU, no pictures.
import { createRequire } from 'node:module';
import { appendFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { DEVICES } from '../src/ui/debug/devices.ts';
import { UI } from '../src/ui/strings.generated.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), size = args[0] ?? 'iphone';
const only = args[1] && !args[1].startsWith('--') ? args[1].split(',') : null;
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : `card-drift-${size}.jsonl`;
// --cases: only the slides that open on a card of their own (a re-walk for the slide beat that follows it)
const casesOnly = args.includes('--cases');
const port = args.includes('--port') ? Number(args[args.indexOf('--port') + 1]) : 0;
// (a short phone: the 440x736 the audits use, iPhone Pro Max in Safari with its bars)
const EXTRA = { 'iphone-short': { id: 'iphone-short', w: 440, h: 736, touch: true } };
const d = EXTRA[size] ?? DEVICES.find((x) => x.id === size);
if (!d) throw new Error(`unknown size ${size}`);
const ids = only ?? UI.decks.map((x) => x.id);
const { chromium } = createRequire(import.meta.url)('playwright');
let base = process.env.PROBE_BASE, server = null;
if (!base) {
  const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
  server = await createServer({ root: ROOT, logLevel: 'error', server: { port, host: '127.0.0.1' } });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
}
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-webgl', '--disable-webgl2'] });
writeFileSync(out, '');

/** In the page: everything the model needs to be judged, for the landed words and data cards. */
const READ = () => {
  const TEXT_SEL = '.pz-h, .pz-line, .pz-caveat, .pz-cite, .dp-eqnote, .pz-side-p, .pz-side-who, .pz-causes, .pz-case-p, .pz-ph .pz-line, .pz-outline li, .pz-check-q, .pz-study-ask p';
  const px = (v) => parseFloat(v) || 0;
  const words = [];
  const lineTops = (el) => {
    // each word's line: the top of its first client rect (and of its last), grouped (a line's words share a top within 2 px)
    const out = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    const r = document.createRange();
    while ((n = walker.nextNode())) {
      // (a reading's hidden sizer holds its widest text for the box's width, and its leaving and other values stand stacked in the same box: none is a word of the line)
      if (n.parentElement?.closest('.dk-roll-sizer, .dk-roll-out, .dk-roll-alts')) continue;
      const s = n.textContent ?? '';
      const re = /\S+/g;
      let m;
      while ((m = re.exec(s))) {
        r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const rs = r.getClientRects();
        if (!rs.length) continue;
        out.push({ w: m[0], t: Math.round(rs[0].top), tl: Math.round(rs[rs.length - 1].top), n: rs.length, x0: rs[0].left, x1: rs[rs.length - 1].right });
      }
    }
    return out;
  };
  // each text node as the browser types it: its face, and the unbreakable box it sits in (a nowrap span or an inline-block: a pill, a chip), with that box's own room
  const runsOf = (el) => {
    const out = [], ids = new Map(), walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    const idOf = (e) => { if (!e) return null; if (!ids.has(e)) ids.set(e, ids.size + 1); return ids.get(e); };
    while ((n = walker.nextNode())) {
      const t = n.parentElement;
      if (!t || !n.textContent) continue;
      // (a reading's roll stacks its layers in one cell: the sizer (its widest text, or each text it can show), the value going out and the value coming in; the box is the widest)
      const altAt = () => [...(/** @type {Element} */ (t.closest('.dk-roll-alts'))).children].indexOf(/** @type {Element} */ (t.closest('.dk-roll-alts > span')));
      const roll = t.closest('.dk-roll'), layer = !roll ? null : t.closest('.dk-roll-sizer')
        ? (t.closest('.dk-roll-alts') ? `alt${altAt()}` : 'sizer') : t.closest('.dk-roll-out') ? 'out' : 'cur';
      const cs = getComputedStyle(t);
      let nw = null, box = null;
      for (let e = /** @type {HTMLElement | null} */ (t); e && e !== el; e = e.parentElement) {
        const s = getComputedStyle(e);
        // (the outermost inline box: a reading's pill, whose padding is the room round the roll inside it)
        if (/inline-(block|grid|flex)/.test(s.display)) box = e;
        if (s.whiteSpace === 'nowrap' || s.textWrapMode === 'nowrap') nw = e;
      }
      const bs = box ? getComputedStyle(box) : null;
      out.push({ t: n.textContent, fw: Number(cs.fontWeight), fs: px(cs.fontSize), ff: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), ls: px(cs.letterSpacing), tnum: /tabular/.test(cs.fontVariantNumeric),
        nw: idOf(nw), box: idOf(box), boxW: box ? box.getBoundingClientRect().width : null,
        boxPad: bs ? px(bs.paddingLeft) + px(bs.paddingRight) + px(bs.borderLeftWidth) + px(bs.borderRightWidth) : 0, boxMr: bs ? px(bs.marginRight) + px(bs.marginLeft) : 0, boxMin: bs ? px(bs.minWidth) : 0, roll: idOf(roll), layer });
    }
    return out;
  };
  const block = (el) => {
    const cs = getComputedStyle(el), b = el.getBoundingClientRect();
    const ws = lineTops(el);
    // (a word broken at its hyphen stands on two lines: its last rect's line counts too)
    const tops = [...new Set(ws.flatMap((x) => [x.t, x.tl]))].sort((a, b) => a - b);
    const lines = [];
    // (a line's words share a top to within half a line: a reading rolling in stands a few px off its line while its glide runs)
    const half = (parseFloat(cs.lineHeight) || px(cs.fontSize) * 1.4) / 2;
    for (const t of tops) if (!lines.length || t - lines[lines.length - 1] > half) lines.push(t);
    const lineOf = (t) => lines.findIndex((l, i) => t >= l - half && (i === lines.length - 1 || t < lines[i + 1] - half));
    return {
      cls: el.className && typeof el.className === 'string' ? el.className : el.tagName.toLowerCase(), tag: el.tagName.toLowerCase(),
      top: b.top, h: b.height, w: b.width, cw: el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight),
      mt: px(cs.marginTop), mb: px(cs.marginBottom), pt: px(cs.paddingTop), pb: px(cs.paddingBottom),
      fs: px(cs.fontSize), lh: cs.lineHeight, fw: cs.fontWeight, ff: cs.fontFamily, ls: cs.letterSpacing, wrap: cs.textWrap || cs.textWrapMode || '', zoom: cs.zoom,
      text: (el.textContent ?? '').slice(0, 2000), nLines: lines.length,
      // (the zoom the card's fit laid over it: the product of every CSS zoom up to the card, so a height can be read back at full type)
      ez: (() => { let z = 1; for (let e = el; e && !e.classList?.contains('dk-card'); e = e.parentElement) z *= parseFloat(getComputedStyle(e).zoom) || 1; return z; })(),
      oh: el.offsetHeight,
      breaks: ws.map((x) => lineOf(x.t)), words: ws.map((x) => x.w), xs: ws.map((x) => [+(x.x0 - b.left).toFixed(2), +(x.x1 - b.left).toFixed(2)]), runs: runsOf(el),
    };
  };
  for (const c of document.querySelectorAll('.dk-card[data-card][data-phase="in"]')) {
    const pos = c.closest('.dk-pos'), inner = c.querySelector('.dk-in') ?? c, cs = getComputedStyle(inner), ccs = getComputedStyle(c), b = c.getBoundingClientRect();
    const kids = [...inner.children].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0);
    words.push({
      id: c.getAttribute('data-card'), slot: pos?.getAttribute('data-slot') ?? null, rectH: Number(pos?.getAttribute('data-rect-h') ?? NaN), h: b.height, w: b.width,
      inH: inner.getBoundingClientRect().height, inScroll: inner.scrollHeight, inClient: inner.clientHeight,
      pad: [px(cs.paddingTop), px(cs.paddingRight), px(cs.paddingBottom), px(cs.paddingLeft)], cpad: [px(ccs.paddingTop), px(ccs.paddingRight), px(ccs.paddingBottom), px(ccs.paddingLeft)],
      gap: cs.rowGap, display: cs.display, zoom: cs.zoom,
      vars: Object.fromEntries(['--pz-fit', '--pz-tk', '--pz-dk', '--pz-wfit', '--pz-room'].map((k) => [k, (ccs.getPropertyValue(k) || cs.getPropertyValue(k) || '').trim()])),
      overflow: c.getAttribute('data-overflow'),
      blocks: kids.map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { cls: typeof e.className === 'string' ? e.className : e.tagName.toLowerCase(), top: r.top, h: r.height, mt: px(s.marginTop), mb: px(s.marginBottom) }; }),
      // (every paragraph of words in the card, each button's own too: the model is judged on these)
      texts: pos?.getAttribute('data-slot') === 'words' ? [...inner.querySelectorAll(TEXT_SEL)].filter((e) => !e.parentElement?.closest(TEXT_SEL)).map((e) => ({ ...block(e), off: e.getAttribute('data-var') === 'off' })) : [],
    });
  }
  return { vp: [innerWidth, innerHeight], cards: words };
};

const queue = [...ids];
const worker = async () => {
  for (let id; (id = queue.shift());) {
    const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: 1, hasTouch: !!d.touch, isMobile: false });
    const p = await ctx.newPage();
    await p.addInitScript(() => { /** @type {Promise<typeof import('../src/ui/ui-store.ts')>} */ (import(/** @type {string} */ ('/src/ui/ui-store.ts'))).then((m) => { window.__ui = m.useUi; }); });
    p.on('pageerror', (e) => console.error(id, 'page error', String(e.message).slice(0, 160)));
    try {
      await p.goto(`${base}/?layout&script=${id}&slide=1`, { waitUntil: 'commit', timeout: 90000 });
      await p.waitForFunction(() => window.__ui && window.__ui.getState().stops.length > 0 && document.querySelectorAll('.dk-card[data-phase="in"]').length > 0, null, { timeout: 180000, polling: 500 });
      await p.evaluate(() => document.fonts.ready);
      const n = await p.evaluate(async () => (await /** @type {Promise<typeof import('../src/ui/ui-store.ts')>} */ (import(/** @type {string} */ ('/src/ui/ui-store.ts')))).useUi.getState(
        ).stops.length);
      // (a slide that opens on a card of its own has two first views: the card (beat 0) and the slide's words and data (beat 1); each is a stop's record, `beat` says which)
      const caseAt = await p.evaluate(async () => {
        const { caseOf } = await /** @type {Promise<typeof import('../src/decks/schema.ts')>} */ (import(/** @type {string} */ ('/src/decks/schema.ts'))),
          st = (await /** @type {Promise<typeof import('../src/ui/ui-store.ts')>} */ (import(/** @type {string} */ ('/src/ui/ui-store.ts')))).useUi.getState().stops;
        return st.map((x) => x.kind === 'slide' && x.beats > 1 && !!caseOf(x.slide));
      });
      const record = async (k, again) => {
        const r = await p.evaluate(async ([k, again, READS]) => {
          const m = await /** @type {Promise<typeof import('../src/ui/ui-store.ts')>} */ (import(/** @type {string} */ ('/src/ui/ui-store.ts'))), s = m.useUi.getState();
          // (a second go to the stop already shown is a jump that is not forward: it lands on the slide itself, past its case card)
          s.go(k);
          if (again) m.useUi.getState().go(k);
          const sleep = (ms) => new Promise((f) => setTimeout(f, ms));
          let last = '', still = 0;
          for (let t = 0; t < 140 && still < 5; t++) {
            await sleep(150);
            const cards = [...document.querySelectorAll('.dk-card[data-card]')];
            const sig = JSON.stringify([m.useUi.getState().pos, cards.map((c) => [c.getAttribute('data-phase'), Math.round(c.getBoundingClientRect().height)])]);
            const landed = cards.length > 0 && cards.every((c) => c.getAttribute('data-phase') === 'in');
            still = landed && sig === last ? still + 1 : 0; last = sig;
          }
          const st = m.useUi.getState(), stop = st.stops[k];
          const read = new Function(`return (${READS})()`)();
          return { stop: k, beat: st.pos.beat, slide: stop?.kind === 'slide' ? stop.slide.id : stop?.kind ?? null, landed: still >= 5, ...read };
        }, [k, again, READ.toString()]);
        appendFileSync(out, JSON.stringify({ size, deck: id, ...r }) + '\n');
      };
      for (let k = 0; k < n; k++) {
        if (casesOnly && !caseAt[k]) continue;
        await record(k, false);
        if (caseAt[k]) await record(k, true);
      }
      console.error(`${size} ${id}: ${n} stops`);
    } catch (/** @type {any} */ e) { console.error(`${size} ${id}: failed ${String(e.message).slice(0, 200)}`); appendFileSync(out, JSON.stringify({ size, deck: id, failed: String(e.message).slice(0,
      200) }) + '\n'); }
    await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 5000))]);
  }
};
await Promise.all(Array.from({ length: Number(process.env.PROBE_JOBS ?? 2) }, worker));
await browser.close(); if (server) await server.close();
