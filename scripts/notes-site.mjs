#!/usr/bin/env node
// @ts-check
// Writes dist/notes/, a plain page of links to the PDFs in printed/ (scripts/notes-pdf.mjs), where ?notes leads: an old or slow computer loads only text.
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';
import { ROOT, talkGroups } from './notes-talks.mjs';

/** A zip that only stores (a PDF is compressed already). @param {{ name: string, data: Buffer }[]} files */
export function zipOf(files) {
  const parts = /** @type {Buffer[]} */ ([]), central = /** @type {Buffer[]} */ ([]);
  let at = 0;
  for (const { name, data } of files) {
    const n = Buffer.from(name, 'utf8'), head = Buffer.alloc(30), dir = Buffer.alloc(46), crc = crc32(data);
    // (version 20, names in UTF-8, stored, dated 1 Jan 1980)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(0x21, 12);
    head.writeUInt32LE(crc, 14); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(n.length, 26);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(20, 4); dir.writeUInt16LE(20, 6); dir.writeUInt16LE(0x0800, 8); dir.writeUInt16LE(0x21, 14);
    dir.writeUInt32LE(crc, 16); dir.writeUInt32LE(data.length, 20); dir.writeUInt32LE(data.length, 24); dir.writeUInt16LE(n.length, 28); dir.writeUInt32LE(at, 42);
    parts.push(head, n, data); central.push(dir, n);
    at += 30 + n.length + data.length;
  }
  const dirs = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dirs.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dirs, end]);
}

const esc = (/** @type {string} */ s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const mb = (/** @type {number} */ bytes) => `${(bytes / 1048576).toFixed(bytes < 10 * 1048576 ? 1 : 0)} MB`;

/** The page; a talk with `bytes` has a PDF, `old` one from before the talk changed.
 *  @param {{ label: string, talks: { title: string, file: string, bytes?: number, old?: boolean }[] }[]} groups @param {{ file: string, words: string, bytes: number }[]} zips */
export function pageOf(groups, zips) {
  const row = (/** @type {{ title: string, file: string, bytes?: number, old?: boolean }} */ t) => (t.bytes
    ? `<li><input type="checkbox" aria-label="Pick ${esc(t.title)}" value="${esc(t.file)}"><a href="${esc(t.file)}" download>${esc(t.title)}</a><span>${mb(t.bytes)}</span>`
      + `${t.old ? '<em>This talk has changed since this copy was printed. A new one is being made.</em>' : ''}</li>`
    : `<li class="none"><b>${esc(t.title)}</b><span>Not printed yet</span></li>`);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Lecture notes</title>
<style>
body { margin: 0; background: #F1EBE0; color: #1B1710; font: 17px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
main { max-width: 40em; margin: 0 auto; padding: 32px 20px 96px; }
h1 { font-size: 28px; line-height: 1.2; margin: 0 0 8px; }
h2 { font-size: 15px; font-weight: 600; margin: 32px 0 4px; color: #5A5347; }
p { margin: 0 0 16px; }
a { color: inherit; text-decoration: underline; }
ul { list-style: none; margin: 0; padding: 0; }
li { display: flex; flex-wrap: wrap; align-items: baseline; padding: 12px 0; border-top: 1px solid #D9D0BF; }
li a, li b { flex: 1 1 0; min-width: 0; font-weight: 400; }
li span { margin-left: 12px; color: #5A5347; font-size: 15px; white-space: nowrap; }
li em { flex: 0 0 100%; font-style: normal; font-size: 15px; color: #5A5347; }
li.none b { color: #5A5347; }
input { display: none; margin: 0 12px 0 0; width: 18px; height: 18px; vertical-align: -3px; }
.js input { display: block; align-self: center; }
button { display: none; position: fixed; right: 20px; bottom: 20px; font: inherit; padding: 12px 20px; border: 0; border-radius: 8px; background: #1B1710; color: #F1EBE0; cursor: pointer; }
@media (prefers-color-scheme: dark) { body { background: #1A1917; color: #EEEBE5; } h2, li span, li em, li.none b { color: #A69E95; } li { border-color: #35322D; } button { background: #EEEBE5; color: #1A1917; } }
</style>
</head>
<body>
<main>
<h1>Lecture notes</h1>
<p>The printed notes with their figures, as PDF files. This page does not load the simulator.</p>
${zips.map((z) => `<p><a href="${esc(z.file)}" download>${esc(z.words)}</a> (zip, ${mb(z.bytes)})</p>`).join('\n')}
${groups.map((g) => `<h2>${esc(g.label)}</h2>\n<ul>\n${g.talks.map(row).join('\n')}\n</ul>`).join('\n')}
<p style="margin-top: 32px"><a href="../?notes=list">Make one PDF of your own choice, or without figures</a>. This runs the simulator's code, so it needs a newer computer.</p>
</main>
<button type="button">Download picked</button>
<script>
(function () {
  var boxes = document.querySelectorAll('input'), go = document.querySelector('button');
  document.documentElement.className = 'js';
  function picked() { var out = [], i; for (i = 0; i < boxes.length; i++) if (boxes[i].checked) out.push(boxes[i].value); return out; }
  function show() { var n = picked().length; go.style.display = n ? 'block' : 'none'; go.textContent = 'Download ' + n + (n === 1 ? ' talk' : ' talks'); }
  for (var i = 0; i < boxes.length; i++) boxes[i].onchange = show;
  function get(file) { var a = document.createElement('a'); a.href = file; a.setAttribute('download', ''); document.body.appendChild(a); a.click(); document.body.removeChild(a); }
  go.onclick = function () { var files = picked(), k; for (k = 0; k < files.length; k++) setTimeout(get, k * 600, files[k]); };
  show();
})();
</script>
</body>
</html>
`;
}

/** Writes `<dist>/notes/` from the PDFs in `from`. Answers how many talks have a PDF. @param {string} from @param {string} dist @param {Awaited<ReturnType<typeof talkGroups>>} groups */
export function writeSite(from, dist, groups) {
  const dir = join(dist, 'notes');
  mkdirSync(dir, { recursive: true });
  /** @type {Map<string, { name: string, data: Buffer }>} */ const have = new Map();
  const rows = groups.map((g) => ({
    label: g.label,
    talks: g.talks.map((t) => {
      try {
        const made = JSON.parse(readFileSync(join(from, `${t.id}.json`), 'utf8')), pdf = join(from, `${t.id}.pdf`);
        copyFileSync(pdf, join(dir, t.file));
        have.set(t.id, { name: t.file, data: readFileSync(pdf) });
        return { title: t.title, file: t.file, bytes: statSync(pdf).size, old: made.key !== t.key };
      } catch { return { title: t.title, file: t.file }; }
    }),
  }));
  const zips = /** @type {{ file: string, words: string, bytes: number }[]} */ ([]);
  const zip = (/** @type {string} */ file, /** @type {string} */ words, /** @type {string[]} */ ids) => {
    // (a zip that is missing a talk would not be what its words say)
    if (!ids.length || !ids.every((id) => have.has(id))) return;
    const data = zipOf(ids.map((id) => /** @type {{ name: string, data: Buffer }} */ (have.get(id))));
    writeFileSync(join(dir, file), data);
    zips.push({ file, words, bytes: data.length });
  };
  zip('lecture-notes-core.zip', 'Download the core talks', groups.find((g) => g.topic === 'core')?.talks.map((t) => t.id) ?? []);
  zip('lecture-notes-all.zip', 'Download every talk', groups.flatMap((g) => g.talks).map((t) => t.id));
  writeFileSync(join(dir, 'index.html'), pageOf(rows, zips));
  return have.size;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2] ?? join(ROOT, 'dist'), groups = await talkGroups();
  const n = writeSite(process.argv[3] ?? join(ROOT, 'printed'), dist, groups);
  console.log(`notes page: ${n} of ${groups.flatMap((g) => g.talks).length} talks printed`);
}
