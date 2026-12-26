// The content check (25 Dec reviews): faults of the teaching words that no test caught, run like the lint. It fails only on findings the branch added (old ones stand).
//   node scripts/content-check.mjs          the new findings against the fork point     node scripts/content-check.mjs --all     every finding, by class
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { forkPoint, changedMap } from './fork-counts.mjs';

export const CLASSES = {
  section: 'A printed section name that is no slide\'s label, or a slide in no section',
  repeat: 'A closing question the room already answered in the same talk',
  patient: 'Two talks share a patient (age, sex and cause)',
  drops: 'The printed block no longer names something the slide\'s card names, or a percentage it states',
  minutes: 'Fewer seconds a slide than the talk\'s minutes can carry',
  vitals: 'Words that call the patient tachycardic, hypotensive or in shock where the slide\'s readings do not',
};
/** Listed and never failed: the section names are the owner's choice still to make. */
export const REPORT_ONLY = new Set(['section']);
/** What a sentence says of this patient, and the reading that would make it true (rows of tests/fixtures/*-numbers*.json). */
export const VITALS = /** @type {[string, RegExp, (r: Record<string, number>) => boolean][]} */ ([
  ['tachycardic', /\b(?:he|she) is (?:now )?tachycardic\b/i, (r) => r.hr >= 100],
  ['in shock', /\bfor shock\b|\b(?:he|she) is (?:now )?in shock\b/i, (r) => r.sbp < 90 || r.map < 65],
  ['hypotensive', /\b(?:he|she) is (?:now )?hypotensive\b/i, (r) => r.sbp < 90 || r.map < 65],
]);
/** Under this many seconds a slide, a talk cannot be given in the minutes it claims (the median talk is 60). */
export const MIN_SECONDS = 40;
/** Signatures two talks share on purpose (one patient carried across talks): `<signature>`: why. */
export const SAME_PATIENT = {};

/** The causes a case is told by; the first that matches is the patient's. */
const CAUSES = /** @type {[string, RegExp][]} */ ([['alcohol', /alcohol-associated|drinks|drinking/i], ['mash', /\bMASH\b|\bMASLD\b/], ['hcv', /hepatitis C|\bHCV\b/i], ['hbv', /hepatitis B|\bHBV\b/i],
  ['pbc', /\bPBC\b|biliary cholangitis/i], ['schisto', /schistosom|by the Nile|Nile Delta|Lake Victoria|Senegal River/i], ['budd', /Budd|polycythemia|myeloproliferative/i],
  ['cardiac', /tricuspid|cardiomyopathy|pulmonary hypertension/i], ['pvt', /portal vein thrombosis|factor V Leiden/i]]);
/** The clinical things a card names, each with the ways print may say it. */
export const NOUNS = {
  carvedilol: /carvedilol/i, propranolol: /propranolol/i, 'beta-blocker': /beta[- ]?blocker|\bNSBB|carvedilol|propranolol|nadolol/i, albumin: /albumin/i,
  terlipressin: /terlipressin/i, octreotide: /octreotide|somatostatin/i, antibiotic: /antibiotic|ceftriaxone|norfloxacin|ciprofloxacin|cefotaxime/i,
  rifaximin: /rifaximin/i, lactulose: /lactulose/i, diuretic: /diuretic|spironolactone|furosemide/i, TIPS: /\bTIPS\b|intrahepatic portosystemic/i,
  banding: /\bband(ing|ed|s)?\b|\bEVL\b|ligation/i, paracentesis: /paracentes|\bLVP\b|\btap(s|ped)?\b/i, splenectomy: /splenectomy/i, embolization: /emboli[sz]/i,
  cyanoacrylate: /cyanoacrylate|glue/i, anticoagulation: /anticoag|heparin/i, ascites: /ascites|ascitic/i, varices: /varic|varix/i, encephalopathy: /encephalopathy/i,
  peritonitis: /peritonitis|\bSBP\b/i, hepatorenal: /hepatorenal|\bHRS\b/i, 'kidney injury': /\bAKI\b|kidney injury|renal impairment/i,
  thrombosis: /thromb|\bclot/i, hydrothorax: /hydrothorax/i, carcinoma: /carcinoma|\bHCC\b/i, transplant: /transplant/i,
};

const baseId = (id) => id.replace(/-\d+$/, '');
/** `{reading}` and `{fact:...}` braces are numbers, not words. */
const words = (s) => String(s ?? '').replace(/\{[^}]*\}/g, ' ');

/** The findings of `decks`; `h` is what a talk's words are judged with: sameAsk, sameQuestion, sectionOf, textbookDeck and hasPrint(deck, slide). Pure. */
export function judge(decks, h) {
  const out = [], add = (cls, deck, key, text) => out.push({ cls, deck, key: `${cls}|${deck}|${key}`, text });
  const patients = new Map();
  for (const d of decks) {
    if (d.sections) {
      const labels = new Set(d.slides.map((s) => s.kicker));
      for (const [name] of d.sections) if (!labels.has(name)) add('section', d.id, name, `section "${name}" is no slide's label`);
      for (const s of d.slides) if (s.kicker !== 'Summary' && !h.sectionOf(d, s)) add('section', d.id, `slide ${baseId(s.id)}`, `slide ${baseId(s.id)} is in no section`);
    }
    for (const c of d.checks) {
      const at = d.slides.find((s) => (s.ask && h.sameAsk(s.ask, c)) || [s.interact?.prompt, s.question].some((q) => q && h.sameQuestion(q, c[0])));
      if (at) add('repeat', d.id, c[0].slice(0, 80), `closing question "${words(c[0]).slice(0, 90)}" was asked on slide ${baseId(at.id)}`);
    }
    for (const s of d.slides) {
      const v = s.vignette ?? '', m = /\b(\d\d)-year-old (man|woman)\b/.exec(v);
      const cause = m && CAUSES.find(([, re]) => re.test(v))?.[0];
      if (cause) { const sig = `${m[1]} ${m[2]} ${cause}`; if (!patients.has(sig)) patients.set(sig, new Set()); patients.get(sig).add(d.id); }
    }
    const printed = h.textbookDeck(d);
    d.slides.forEach((s, i) => {
      // (a summary table's words are its rows, which are not in these fields)
      if (s.visual || !h.hasPrint(d.id, s.id)) return;
      const p = printed.slides[i], block = [p.title, p.line, p.notes, p.vignette, p.caveat, p.question, p.caseQ].map(words).join(' ');
      for (const [noun, re] of Object.entries(NOUNS)) if (re.test(words(s.line)) && !re.test(block)) add('drops', d.id, `${baseId(s.id)} ${noun}`, `slide ${baseId(s.id)}: the card names ${noun}, the printed block does not`);
      // (a typed percentage: the card said 15% and the print 16%, audit 25 Dec)
      for (const pct of words(s.line).match(/\b\d+(\.\d+)?%/g) ?? []) if (!block.includes(pct)) add('drops', d.id, `${baseId(s.id)} ${pct}`, `slide ${baseId(s.id)}: the card says ${pct}, the printed block does not`);
    });
    d.slides.forEach((s, i) => {
      const said = words([s.vignette, s.question, s.caseQ, s.line].join(' ')), r = h.readings(d.id, i, s.id);
      if (!r) return;
      for (const [word, re, holds] of VITALS) if (re.test(said) && !holds(r)) add('vitals', d.id, `${baseId(s.id)} ${word}`, `slide ${baseId(s.id)}: says ${word}; heart rate ${Math.round(r.hr)}, blood pressure ${Math.round(r.sbp)}, mean ${Math.round(r.map)}`);
    });
    const per = d.slides.length ? (d.minutes * 60) / d.slides.length : 0;
    if (d.minutes > 0 && per < MIN_SECONDS) add('minutes', d.id, 'minutes', `${d.minutes} minutes over ${d.slides.length} slides is ${Math.round(per)} s a slide`);
  }
  for (const [sig, ids] of patients) {
    if (SAME_PATIENT[sig]) continue;
    const all = [...ids].sort();
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) add('patient', all[i], `${sig}|${all[j]}`, `${sig}: also in ${all[j]}`);
  }
  return out;
}

/** The recorded readings of a slide: the `rw` talks' rows follow the outline's, the `hp` talks' rows carry the slide's id. */
export function readingsAt(root) {
  const read = (f) => { const p = join(root, 'tests/fixtures', f); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')).decks : {}; };
  const rw = { ...read('rw-numbers.json'), ...read('rw-numbers-3d.json') }, hp = { ...read('decks-hp-numbers.json'), ...read('decks-hp-numbers-3d.json') };
  return (deck, i, id) => (hp[deck] ? hp[deck].find((r) => r.id === id)?.fp ?? null : rw[deck]?.[i + 1] ?? null);
}

/** Every built-in talk of the checkout at `root`, judged with that checkout's own modules. */
export async function findingsAt(root) {
  const load = (p) => import(pathToFileURL(join(root, p)).href);
  const reg = await load('src/decks/registry.ts');
  const ids = [...new Set([...reg.deckOrder(), ...reg.lazyDecks().map((d) => d.id)])];
  const decks = [];
  for (const id of ids) { const d = await reg.loadBuiltin(id); if (d) decks.push(d); }
  const [same, notes, textbook, learner] = await Promise.all(['src/ui/deck/same-question.ts', 'src/ui/deck/notes-model.ts', 'src/decks/say/textbook.ts', 'src/decks/say/learner.ts'].map(load));
  return judge(decks, { ...same, sectionOf: notes.sectionOf, textbookDeck: textbook.textbookDeck, hasPrint: learner.patientFirst, readings: readingsAt(root) });
}

/** The findings at the fork point: its sources unpacked beside this checkout's installed packages. */
async function findingsBefore(root, fork) {
  const dir = mkdtempSync(join(tmpdir(), 'pps-content-'));
  try {
    const tar = execFileSync('git', ['archive', fork, 'src', 'scripts', 'tests/fixtures', 'package.json'], { cwd: root, maxBuffer: 1 << 29 });
    execFileSync('tar', ['-x', '-C', dir], { input: tar });
    if (existsSync(join(root, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
    return await findingsAt(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

function print(found) {
  for (const [cls, what] of Object.entries(CLASSES)) {
    const rows = found.filter((f) => f.cls === cls);
    if (!rows.length) continue;
    console.log(`\n${what} (${rows.length})`);
    for (const r of rows) console.log(`  ${r.deck.padEnd(18)} ${r.text}`);
  }
}

async function main(args) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  if (args.includes('--all')) { const found = await findingsAt(root); print(found); console.log(`\ncontent check: ${found.length} finding(s)`); return 0; }
  const fp = forkPoint(root);
  if (!fp.fork) { if (fp.skipped) return 0; console.error(`content check: ${fp.problem}`); return 1; }
  const changed = changedMap(root, fp, ['src/decks', 'src/ui/deck', 'src/clinical', 'tests/fixtures', 'scripts/content-check.mjs']);
  if (!changed) { console.error('content check: git diff failed'); return 1; }
  if (!changed.size) { console.log('content check: no teaching words changed'); return 0; }
  const [now, before] = [await findingsAt(root), await findingsBefore(root, fp.fork)];
  const old = new Set(before.map((f) => f.key)), fresh = now.filter((f) => !old.has(f.key) && !REPORT_ONLY.has(f.cls));
  print(fresh);
  console.log(fresh.length ? `\ncontent check: ${fresh.length} new finding(s)` : `content check: nothing new (${now.length} old finding(s) stand, --all lists them)`);
  return fresh.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
