#!/usr/bin/env node
// The daily picture check (owner, 5 Dec 2026: one headless run a day, about 60 fixed pictures that flag what changed). Run by ONE scheduled cloud task a day, never on Actions,
// never in a push thread; any other headless run still needs the owner's OK.
//
//   node scripts/daily-check.mjs run [--url <app>] [--root <dir>] [--only <scene,...>] [--devices iphone,ipad,mac] [--looks light,dark] [--date YYYY-MM-DD]
//   node scripts/daily-check.mjs approve <date>      the owner said a run looks right: its pictures become the ones later runs are compared with
//   node scripts/daily-check.mjs compare <date>      compare a saved run again (no browser)
//
// The states are src/debug/daily-states.ts (ten scenes x three sizes x Light and Dark). Each size is one page load of the live preview with the look board's address
// (`?capture&look=<look>&preset=healthy&chevrons=0`: the model paused, the chevrons off; Dark is the same page with its look changed in place),
// then `window.__look.stage(scene)` (src/debug/daily-stage.ts) walks the scenes in place and
// the whole screen is taken (the figure and every card, menu and sheet over it). The comparison is the look board's (scripts/look-diff.mjs compareFolders, src/debug/look-diff.ts:
// a pixel moved by more than 12 levels counts; a picture with more than DAILY_PERCENT (1%) of its pixels moved is "changed").
//
// <root> is /mnt/project-files/captures/daily when that folder's parent exists, else look/daily (ignored by git):
//   <root>/<date>/<state>.png         the run's pictures (date in Eastern time)
//   <root>/<date>/diff/<state>.png    where each moved (red)
//   <root>/<date>/index.html          the contact sheet: approved | this run | difference, the changed ones first; the pictures are inside it (small PNGs), so it opens on its own
//   <root>/<date>/run.json            the commit and build time served, when it ran (UTC and Eastern), each state's notes, and the comparison
//   <root>/<date>/SUMMARY.md          what to post: the changed pictures, with the commit and time in Eastern
//   <root>/approved/                  the set the owner approved last, with approved.json (which run, which commit)
// A changed picture is a question for the owner, never a failure: the script exits 0 whenever the run itself worked.
// Known cloud-render artefacts (owner, 5 Dec: not on his devices): the frosted sheets (Chart, the Dark menu) let the figure's labels through, and an empty white panel stands under a
// talk's words card. They are the same every night, so they are never "changed"; never report them as findings.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { compareFolders } from './look-diff.mjs';
import { decodePng, encodePng } from './png-lite.mjs';
import { verdict } from '../src/debug/look-diff.ts';

/** Above this share of moved pixels a picture is "changed" (a question for the owner). The look board's 0.05% is for the figure's canvas alone with the model at one moment; a whole screen of
 *  the running app moves 0.3 to 0.8% between two page loads of ONE build (measured 5 Dec, build 1196b50d: the live numbers on the labels, the model's clock, a label a pixel over), so below 1% is
 *  noise until the captures hold the model at one fixed moment. A card, a sheet, a colour or a layout change moves more than this. */
export const DAILY_PERCENT = 1;
const moved = (d) => !!d && (!d.size || d.percent > DAILY_PERCENT);
import { DAILY_SCENES, DAILY_DEVICES, DAILY_LOOKS, dailyId, sceneOf } from '../src/debug/daily-states.ts';

export const PREVIEW_URL = 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/';
const here = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2), cmd = args[0] ?? 'run';
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = opt('root', existsSync('/mnt/project-files/captures') ? '/mnt/project-files/captures/daily' : `${here}look/daily`);
const APPROVED = `${ROOT}/approved`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[/** @type {'&' | '<' | '>' | '"'} */ (c)]);

/** A time in Eastern, as the owner reads it: "Sat 5 Dec 2026, 6:04 AM ET". */
export const eastern = (d) => `${d.toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} ET`;
/** The run's folder name: the date in Eastern. */
export const easternDate = (d) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

function buildInfo(url) {
  try {
    const t = execFileSync('curl', ['-sfL', '--max-time', '20', new URL('build-info.txt', url).href], { encoding: 'utf8' });
    return Object.fromEntries(t.split('\n').map((l) => /^(\w+) (.*)$/.exec(l.trim())).filter(Boolean).map((m) => [/** @type {RegExpExecArray} */ (m)[1], /** @type {RegExpExecArray} */ (m)[2]]));
  } catch { return {}; }
}

async function capture(dir, url, only, devices, looks) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const notes = {};
  const scenes = DAILY_SCENES.filter((x) => !only || only.includes(x.id));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  try {
    // (one page load per size: Light and Dark are the same page with its look changed in place (look-app.ts apply), so the Lobule, which takes minutes to make on a software GPU, is made once a size)
    for (const dev of DAILY_DEVICES.filter((d) => devices.includes(d.id))) {
      const ctx = await b.newContext({
        viewport: { width: dev.w, height: dev.h }, deviceScaleFactor: dev.dpr, isMobile: dev.touch, hasTouch: dev.touch,
        ...(dev.touch ? { userAgent: dev.phone
          ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
          : 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : {}),
      });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
      // (opened again, on the look being taken, when the page went away under a scene: an update's reload, say)
      const open = async (look) => {
        await p.goto(`${url}?capture&look=${look}&preset=healthy&chevrons=0`, { waitUntil: 'load', timeout: 180000 });
        await p.waitForFunction(() => !!window.__look, null, { timeout: 180000 });
        await p.evaluate(() => window.__look.ready);
      };
      const t0 = Date.now();
      try { await open(looks[0]); console.log(`${dev.id}: ready in ${Math.round((Date.now() - t0) / 1000)} s`); } catch (e) {
        for (const look of looks) for (const s of scenes) notes[dailyId(s.id, look, dev.id)] = { ok: false, note: `the page did not open: ${String(e).split('\n')[0].slice(0, 200)}` };
        await ctx.close(); continue;
      }
      for (const [li, look] of looks.entries()) {
        if (li > 0) { try { await p.evaluate((l) => window.__look.apply({ look: l }), look); } catch { await open(look).catch(() => undefined); } }
        for (const s of scenes) {
          const id = dailyId(s.id, look, dev.id), t1 = Date.now();
          let r;
          const stage = () => p.evaluate((sc) => window.__look.stage(sc), s.id);
          try { r = await stage(); } catch (e) {
            console.log(`${id}: the page went away (${String(e).split('\n')[0].slice(0, 120)}); opening it again`);
            try { await open(look); r = await stage(); r.note = [r.note, 'taken after the page was opened again'].filter(Boolean).join('; '); }
            catch (e2) { r = { ok: false, moving: '', note: String(e2).split('\n')[0].slice(0, 200) }; }
          }
          try { await p.screenshot({ path: `${dir}/${id}.png` }); } catch (e) { r = { ...r, ok: false, note: [r.note, `no picture: ${String(e).split('\n')[0].slice(0, 160)}`].filter(Boolean).join('; ') }; }
          notes[id] = { ...r, secs: Math.round((Date.now() - t1) / 100) / 10, errors: errs.splice(0) };
          console.log(`${id}: ${r.ok ? 'ok' : 'NOT STILL'} ${notes[id].secs} s${r.note ? ` (${r.note})` : ''}${r.moving ? ` [moving: ${r.moving}]` : ''}`);
        }
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  return notes;
}

function compare(date) {
  const dir = `${ROOT}/${date}`;
  const run = existsSync(`${dir}/run.json`) ? JSON.parse(readFileSync(`${dir}/run.json`, 'utf8')) : { date };
  const approved = existsSync(`${APPROVED}/approved.json`) ? JSON.parse(readFileSync(`${APPROVED}/approved.json`, 'utf8')) : null;
  const rows = approved ? compareFolders(dir, APPROVED, `${dir}/diff`) : readdirSync(dir).filter((f) => f.endsWith('.png')).sort().map((file) => ({ file, diff: null }));
  const changed = rows.filter((r) => moved(r.diff)).map((r) => r.file.replace(/\.png$/, ''));
  const fresh = rows.filter((r) => !r.diff).map((r) => r.file.replace(/\.png$/, ''));
  run.comparison = { against: approved, changed, new: fresh, same: rows.length - changed.length - fresh.length, of: rows.length,
    percent: Object.fromEntries(rows.filter((r) => r.diff).map((r) => [r.file.replace(/\.png$/, ''), 
      /** @type {NonNullable<typeof r.diff>} */ (r.diff).size ? Math.round(/** @type {NonNullable<typeof r.diff>} */ (r.diff).percent * 100) / 100 : 'size'])) };
  writeFileSync(`${dir}/run.json`, JSON.stringify(run, null, 1));
  writeFileSync(`${dir}/index.html`, sheet(run, rows));
  writeFileSync(`${dir}/SUMMARY.md`, summary(run, dir));
  return run;
}

const titleOf = (state) => { const [scene, look, dev] = state.split('.'); return `${sceneOf(scene)?.title ?? scene} · ${look === 'dark' ? 'Dark' : 'Light'} · ${DAILY_DEVICES.find((d) => d.id === dev)?.label ?? dev}`; };

/** A picture as a data: URL, shrunk by a whole factor to at most THUMB_W pixels wide (box average, node only): about 100 to 400 kB a picture. */
const THUMB_W = 720;
export function thumb(path) {
  const img = decodePng(readFileSync(path)), k = Math.max(1, Math.ceil(img.w / THUMB_W)), w = Math.floor(img.w / k), h = Math.floor(img.h / k);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const i = ((y * k + dy) * img.w + x * k + dx) * 4; r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; }
    const o = (y * w + x) * 4, n = k * k; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return `data:image/png;base64,${Buffer.from(encodePng(w, h, out)).toString('base64')}`;
}

function sheet(run, rows) {
  const rank = (r) => (moved(r.diff) ? 0 : !r.diff ? 1 : 2);
  const sorted = [...rows].sort((x, y) => rank(x) - rank(y) || x.file.localeCompare(y.file));
  // (the pictures are IN the page, as small PNGs: a contact sheet opened on its own, from the Library or a download, has no folder beside it to read them from, 5 Dec)
  const cell = (path, label) => (existsSync(path) ? `<figure><img src="${thumb(path)}" alt=""><figcaption>${label}</figcaption></figure>` : '');
  const body = sorted.map((r) => {
    const id = r.file.replace(/\.png$/, ''), n = run.notes?.[id];
    const flag = n && !n.ok ? ` <em>${esc(n.note || `not still: ${n.moving}`)}</em>` : '';
    return `<section${moved(r.diff) ? ' class="moved"' : ''}><h3>${esc(titleOf(id))} <span>${esc(id)} · ${esc(verdict(r.diff))}</span>${flag}</h3><div>`
      + `${r.diff ? cell(`${APPROVED}/${r.file}`, 'approved') : ''}${cell(`${ROOT}/${run.date}/${r.file}`, 'this run')}`
      + `${r.diff?.size && !r.diff.same ? cell(`${ROOT}/${run.date}/diff/${r.file}`, 'difference') : ''}</div></section>`;
  }).join('\n');
  const c = run.comparison;
  return `<!doctype html><meta charset="utf-8"><title>Daily pictures ${esc(run.date)}</title><style>body{font:14px system-ui;margin:16px;background:#f2f1ee;color:#1b1b1d}`
    + 'section>div{display:flex;gap:8px;align-items:flex-start}figure{margin:0;flex:1;min-width:0;max-width:720px}img{width:100%;display:block;background:#ddd}h3 span{font-weight:400;opacity:.7}'
    + 'h3 em{color:#a05a00;font-weight:400}.moved h3{color:#c8282e}figcaption{font-size:11px;opacity:.7}</style>'
    + `<h1>Daily pictures, ${esc(run.date)}</h1><p>Build ${esc(run.build?.commit ?? '?')} (built ${esc(run.build?.built ?? '?')}), taken ${esc(run.eastern ?? '')}. `
    + `${c.against ? `Compared with the set approved on ${esc(c.against.date)} (build ${esc(c.against.commit)}): ${c.changed.length} changed, ${c.new.length} new, ${c.same} the same, of ${c.of}.` : `No approved set yet: this run is the baseline to approve (${c.of} pictures).`}</p>\n${body}`;
}

function summary(run, dir) {
  const c = run.comparison, lines = [`# Daily pictures, ${run.date}`, '', `Build ${run.build?.commit ?? '?'}, taken ${run.eastern ?? ''}.`, ''];
  for (const r of run.retakes ?? []) lines.push(`Taken again ${r.at} on build ${r.build}: ${r.states.join(', ')}.`, '');
  if (run.build?.changedTo) lines.push(`A new build (${run.build.changedTo}) was deployed during the run: pictures taken after it may be of that build or of a page that lost its parts. Treat changes with care.`, '');
  if (!c.against) lines.push(`No approved set yet. All ${c.of} pictures are the baseline to approve: \`node scripts/daily-check.mjs approve ${run.date}\`.`);
  else if (!c.changed.length && !c.new.length) lines.push(`Nothing changed in the ${c.of} pictures taken, since the set approved on ${c.against.date} (build ${c.against.commit}).`);
  else {
    lines.push(`${c.changed.length} of ${c.of} changed since the set approved on ${c.against.date} (build ${c.against.commit}):`, '');
    for (const id of c.changed) lines.push(`- ${titleOf(id)}: ${c.percent[id] === 'size' ? 'size differs' : `${c.percent[id]}% of pixels`} (${dir}/${id}.png, difference ${dir}/diff/${id}.png)`);
    for (const id of c.new) lines.push(`- ${titleOf(id)}: new, no approved picture yet (${dir}/${id}.png)`);
  }
  // (a state with no picture is never "nothing changed": it is said first, with why)
  const missing = Object.keys(run.notes ?? {}).filter((id) => !existsSync(`${dir}/${id}.png`));
  if (missing.length) lines.splice(4, 0, `${missing.length} of ${Object.keys(run.notes).length} pictures could not be taken (listed below); they are not compared.`, '');
  const bad = Object.entries(run.notes ?? {}).filter(([, n]) => !n.ok);
  if (bad.length) { lines.push('', 'Not taken cleanly (the picture is what the page showed):'); for (const [id, n] of bad) lines.push(`- ${titleOf(id)}: ${n.note || `still moving: ${n.moving}`}`); }
  return `${lines.join('\n')}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (cmd === 'approve') {
    const date = args[1]; if (!date || !existsSync(`${ROOT}/${date}`)) { console.error(`no run ${date} under ${ROOT}`); process.exit(1); }
    const run = JSON.parse(readFileSync(`${ROOT}/${date}/run.json`, 'utf8'));
    rmSync(APPROVED, { recursive: true, force: true }); mkdirSync(APPROVED, { recursive: true });
    for (const f of readdirSync(`${ROOT}/${date}`).filter((x) => x.endsWith('.png'))) copyFileSync(`${ROOT}/${date}/${f}`, `${APPROVED}/${f}`);
    writeFileSync(`${APPROVED}/approved.json`, JSON.stringify({ date, commit: run.build?.commit ?? '?', approvedAt: new Date().toISOString() }, null, 1));
    console.log(`approved: ${date} (build ${run.build?.commit}) is now the set later runs are compared with`);
  } else if (cmd === 'compare') {
    const run = compare(args[1]); console.log(readFileSync(`${ROOT}/${run.date}/SUMMARY.md`, 'utf8'));
  } else {
    const url = opt('url', PREVIEW_URL), now = new Date(), date = opt('date', easternDate(now)), dir = `${ROOT}/${date}`;
    const only = opt('only', '') ? opt('only').split(',') : null, devices = opt('devices', DAILY_DEVICES.map((d) => d.id).join(',')).split(','), looks = opt('looks', DAILY_LOOKS.join(',')).split(',');
    mkdirSync(dir, { recursive: true });
    const build = buildInfo(url);
    console.log(`daily pictures: ${url} build ${build.commit ?? '?'} into ${dir}`);
    const notes = await capture(dir, url, only, devices, looks);
    const done = new Date(), after = buildInfo(url);
    // (a deploy that lands during the run swaps the page's files: the pictures after it may be of the new build, or of a page whose parts failed to load)
    if (after.commit && build.commit && after.commit !== build.commit) build.changedTo = after.commit;
    const fresh = { date, url, build, startedAt: now.toISOString(), endedAt: done.toISOString(), eastern: eastern(now), minutes: Math.round((/** @type {number} */ (/** @type {unknown} */ (
      done)) - /** @type {number} */ (/** @type {unknown} */ (now))) / 6000) / 10, notes };
    // (a retake of some states (--only) into a day's folder keeps the rest of that day's run, and says what was taken again, on which build)
    const was = only && existsSync(`${dir}/run.json`) ? JSON.parse(readFileSync(`${dir}/run.json`, 'utf8')) : null;
    const record = was ? { ...was, notes: { ...was.notes, ...notes }, retakes: [...(was.retakes ?? []), { at: eastern(now), build: build.commit, states: Object.keys(notes) }] } : fresh;
    writeFileSync(`${dir}/run.json`, JSON.stringify(record, null, 1));
    compare(date);
    console.log(readFileSync(`${dir}/SUMMARY.md`, 'utf8'));
  }
}
