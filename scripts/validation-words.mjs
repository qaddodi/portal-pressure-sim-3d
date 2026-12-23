// The plain names the validation page gives the engine ledger's rows. Numbers and verdicts pass through untouched; anything the tables
// below do not know stops the build, so a new ledger row cannot reach the page unnamed (scripts/gen-validation.mjs).

const need = (table, key, what) => {
  if (!(key in table)) throw new Error(`validation words: no name for ${what} "${key}" (add it in scripts/validation-words.mjs)`);
  return table[key];
};

export const PATIENT = {
  healthy: 'Healthy adult', 'cirr-comp': 'Compensated cirrhosis', csph: 'Cirrhosis with CSPH', 'cirr-decomp': 'Decompensated cirrhosis',
  'budd-chiari': 'Budd-Chiari syndrome', psvd: 'Porto-sinusoidal vascular disorder', 'pvt-acute': 'Acute portal vein thrombosis',
  sos: 'Sinusoidal obstruction syndrome', 'ivc-web': 'IVC web', rhf: 'Right heart failure', constrictive: 'Constrictive pericarditis',
};

/** reading id -> [name, unit] */
export const READING = {
  hvpg: ['HVPG', 'mmHg'], whvp: ['Wedged hepatic venous pressure', 'mmHg'], fhvp: ['Free hepatic venous pressure', 'mmHg'],
  fhvpGap: ['Free hepatic vein above right atrium', 'mmHg'], ppg: ['Portal vein to IVC gradient', 'mmHg'],
  portoatrial: ['Portal vein to right atrium gradient', 'mmHg'], ppgEus: ['EUS-guided portal gradient', 'mmHg'],
  pvMinusWhvp: ['Portal vein above wedged pressure', 'mmHg'], lsm: ['Liver stiffness', 'kPa'], pv: ['Portal vein pressure', 'mmHg'],
  pvFlow: ['Portal vein flow', 'L/min'], hepaticFlow: ['Sinusoidal blood flow', 'L/min'], co: ['Cardiac output', 'L/min'],
  hr: ['Heart rate', '/min'], map: ['Mean arterial pressure', 'mmHg'], ra: ['Right atrial pressure', 'mmHg'],
  ivc: ['IVC pressure at the hepatic veins', 'mmHg'], ivcLower: ['Infrahepatic IVC pressure', 'mmHg'],
  pvIvcLower: ['Portal vein to lower IVC gradient', 'mmHg'], azy: ['Azygos flow', 'mL/min'], ascites: ['Ascites volume', 'L'],
  plasmaMl: ['Plasma volume', 'mL'], bv: ['Blood volume', 'L'], tevc: ['Vascular compliance', 'mL/mmHg/kg'], una: ['Urine sodium', 'mmol/day'],
  hepLymph: ['Liver lymph flow', 'mL/min'], splLymph: ['Gut lymph flow', 'mL/min'], peritTakeback: ['Peritoneal reabsorption', 'mL/day'],
  ascAlbRatio: ['Ascites to serum albumin ratio', ''], iap: ['Abdominal pressure', 'mmHg'], saag: ['SAAG', 'g/dL'],
  ascTP: ['Ascitic total protein', 'g/dL'], varixRatio: ['Variceal wall stress, share of tear stress', ''], pvar: ['Variceal pressure', 'mmHg'],
  svr: ['Systemic vascular resistance', 'dyn·s/cm⁵'], sv: ['Stroke volume', 'mL'], pvClot: ['Portal vein clot left, share', ''],
  hvClot: ['Hepatic vein clot left, share', ''], 'R:SIN_RR': ['Right lobe sinusoidal resistance', ''], 'R:SIN_LL': ['Left lobe sinusoidal resistance', ''],
  'R:POST_R_RHV': ['Right hepatic vein resistance', ''], 'R:A_SMA': ['Mesenteric arterial resistance', ''],
};

export const AREA = {
  states: 'Resting values', drugs: 'Drugs', ascites: 'Ascites and paracentesis', tips: 'TIPS', volume: 'Fluid loads', presinusoidal: 'Presinusoidal disease',
  vascular: 'Budd-Chiari and clot', surgical: 'Surgical shunts', renal: 'Kidney', hazard: 'Bleeding risk', bleeding: 'Bleeding',
};

const DRUG = { propranolol: 'propranolol', carvedilol: 'carvedilol', terlipressin: 'terlipressin', octreotide: 'octreotide' };
const DAYS = { 3: '3 days', 7: '1 week', 14: '2 weeks', 30: '1 month', 50: '50 days', 62: '2 months', 77.7: '11 weeks', 90: '3 months', 120: '4 months',
  180: '6 months', 365: '1 year' };
const MINUTES = { 1: '1 min', 5: '5 min', 22.5: '22 min', 30: '30 min', 45: '45 min', 60: '1 hour', 90: '90 min', 120: '2 hours', 540: '9 hours' };

function setWords(patch) {
  const out = [];
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'drugs') out.push(...Object.keys(v).map((d) => need(DRUG, d, 'drug')));
    else if (k === 'tips') out.push(`${v.d} mm TIPS`);
    else if (k === 'thrombus') out.push(`${Math.round(v.PV_TRUNK * 100)}% portal vein clot`);
    else if (k === 'anticoag') out.push('anticoagulation');
    else if (k === 'dsrs') out.push('distal splenorenal shunt');
    else if (k === 'mesocaval') out.push('mesocaval shunt');
    else if (k === 'portocaval') out.push(patch.portocavalSide ? 'side-to-side portacaval shunt' : 'portacaval shunt');
    else if (k === 'portocavalSide') continue;
    else if (k === 'diuretics') out.push(v ? 'diuretics restarted' : 'diuretics stopped');
    else throw new Error(`validation words: no name for the setting "${k}" (add it in scripts/validation-words.mjs)`);
  }
  return out.join(', ');
}

function infuseWords({ fluid, units, volumeMl, followMinutes }) {
  const what = fluid === 'albumin20' ? '20% albumin' : fluid === 'albumin' ? '5% albumin' : 'saline';
  if (volumeMl) return `${volumeMl} mL of ${what}`;
  const dose = fluid === 'albumin20' ? `${40 * units} g of ${what}` : `${20 * units} g of ${what}`;
  return followMinutes ? `${dose}, at 1 hour` : dose;
}

const STEP = {
  ascitesL: (v) => (v ? `${v} L of ascites` : 'no ascites'),
  tap: (v) => `${v.L === 'all' ? 'total' : `${v.L} L`} paracentesis${v.albumin ? ' with albumin' : ''}`,
  set: setWords,
  interval: (v) => (v.salineMl ? `${v.salineMl} mL of saline over ${v.minutes >= 120 ? `${v.minutes / 60} hours` : `${v.minutes} min`}`
    : `at ${need(MINUTES, v.minutes, 'time in minutes')}`),
  days: (v) => `${need(DAYS, v, 'time in days')} later`,
  propranololIV: () => 'IV propranolol',
  infuse: infuseWords,
  bleed: (v) => `${v / 1000} L blood loss`,
  transfuse: (v) => `${v} units of red cells`,
};
export const stepWords = (step) => { const [k, v] = Object.entries(step)[0]; return need(STEP, k, 'step')(v); };
const phrase = (steps) => steps.map(stepWords).join(', ');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** What was done: the patient's history both arms share, then what the study changed. */
function setting(row) {
  const s = row.setting, b = row.baseline, patient = need(PATIENT, s[0].preset, 'patient');
  if (!b || b[0].preset !== s[0].preset) return { patient, how: phrase(s.slice(1)), against: b ? need(PATIENT, b[0].preset, 'patient') : null };
  let n = 1;
  while (n < s.length && n < b.length && same(s[n], b[n])) n++;
  const history = phrase(s.slice(1, n));
  let how = phrase(s.slice(n));
  if (row.compare) how += `, against ${phrase(row.compare.slice(n))}`;
  if (row.mixture) how = `propranolol in ${row.mixture.settingN}, carvedilol in ${row.mixture.otherN}, ${phrase(s.slice(n + 1))}`;
  return { patient: history ? `${patient}, ${history}` : patient, how, against: null };
}

// Two rows the settings alone cannot tell apart: the dose, the method or the group, from the row's id.
const APART = [
  [/^vaso\.terli\./, '1 mg'], [/^vaso\.terli2\./, '2 mg'], [/\.echo\.kumar$/, 'measured by echo'], [/\.catheter\.kumar$/, 'measured by catheter'],
  [/\.young\.fujimoto$/, 'younger group'], [/\.older\.fujimoto$/, 'older group'], [/\.pooled$/, 'pooled across studies'],
];
const apart = (id) => APART.filter(([re]) => re.test(id)).map(([, w]) => w).join(', ');

const GUIDELINE = new Set(['aasld2024', 'baveno7', 'biggins2021', 'easl2018']);
export function study(id, sources) {
  if (id === 'first-principles') return { name: 'Physiology principle', url: null };
  if (id === 'baveno8') return { name: 'Baveno VIII', url: null };
  const s = sources.get(id);
  if (!s) return need({}, id, 'source');
  // Baveno VIII is the only guideline named on screen; an older or other society's guideline gives only its range.
  if (GUIDELINE.has(id)) return { name: 'Guideline range', url: null };
  const first = s.citation.split(/ et al|,|\./)[0].trim().replace(/ [A-Z]{1,3}$/, '');
  return { name: `${first} ${s.year}`, url: s.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/` : null };
}

const FIT = {
  calibration: 'used to fit the model', 'validation-same-cohort': 'patients also used to fit the model',
  'validation-mismatched': 'study protocol differs', reference: 'published range', validation: 'not used to fit the model', pending: '',
};
const unitOf = (row, unit) => (row.measure === 'pct' ? '%' : row.measure === 'pctdiff' ? 'points' : unit);
const nameOf = (row, name) => (row.measure === 'value' ? name : `${name}, change`);

/** The published side: what the paper states, and the interval the ledger's verdict is judged against (engine validation/lib.mjs judge). */
export function published(row) {
  const p = row.published, s = p.spread ?? { kind: 'none' };
  const out = { mean: p.mean ?? p.median ?? null, kind: s.kind, spread: null, lo: null, hi: null, n: p.n ?? null };
  if (s.kind === 'band') {
    [out.lo, out.hi] = s.value;
    if (s.interval === 'iqr') out.kind = 'iqr';
    if (s.origin === 'internal') out.kind = 'target';
    if (s.openLow) out.openLow = true;
    if (s.openHigh) out.openHigh = true;
    return out;
  }
  out.spread = s.value ?? null;
  if (s.kind === 'ci95') [out.lo, out.hi] = s.value;
  else if ((s.kind === 'sd' && p.n) || s.kind === 'sem') {
    const h = s.kind === 'sem' ? 1.96 * s.value : (1.96 * s.value) / Math.sqrt(p.n);
    out.lo = p.mean - h; out.hi = p.mean + h;
  }
  return out;
}

/** The verdict must agree with the interval drawn; a row where it does not is a change in how the engine judges, and stops the build. */
function check(row, st, pub) {
  const m = st.model, slack = 0.011;
  if (m == null || st.basis === 'tol' || pub.lo == null && pub.hi == null) return;
  const inside = (pub.lo == null || m >= pub.lo - slack) && (pub.hi == null || m <= pub.hi + slack);
  const bad = st.status === 'ok' ? !inside : (st.status === 'low' || st.status === 'high' || st.status === 'near') && inside
    && Math.abs(m - (pub.lo ?? Infinity)) > slack && Math.abs(m - (pub.hi ?? Infinity)) > slack;
  if (bad) throw new Error(`validation words: ${row.id} reads ${m} (${st.status}) against ${pub.lo} to ${pub.hi}; the page's interval no longer matches the engine's judge`);
}

const STAGE = {
  healthy: 'Healthy adult', comp: 'Compensated cirrhosis', csph: 'Cirrhosis with CSPH', decomp: 'Decompensated cirrhosis',
  tense: 'Decompensated cirrhosis, 9 L tense ascites', pvt: 'Chronic portal vein thrombosis',
};
const CHANGE = {
  scar: 'More scarring over 6 months', ascites: '6 L more ascites', propranolol: 'Propranolol', carvedilol: 'Carvedilol', terlipressin: 'Terlipressin',
  octreotide: 'Octreotide at 1 hour', tap: 'Total paracentesis with albumin', tips: '8 mm TIPS', dsrs: 'Distal splenorenal shunt',
  banding: 'Three bands on an esophageal varix', 'clot-partial': '60% portal vein clot', 'clot-full': 'Complete portal vein clot',
  bleed: '1 L blood loss', transfusion: '2 units of red cells after a 1 L loss', meal: 'A meal', pregnancy: 'Pregnancy at 24 weeks',
};

export function buildLedger({ observations, status, sources, directions, concessions }) {
  const src = new Map(sources.map((s) => [s.id, s]));
  const read = new Map(status.observations.map((o) => [o.id, o]));
  const open = concessions.filter((c) => c.status === 'open');
  const accepted = new Set(open.filter((c) => c.kind === 'near-accepted').flatMap((c) => c.where?.rows ?? []));
  const openIds = new Set(open.map((c) => c.id));
  const rows = observations.map((row) => {
    const st = read.get(row.id);
    if (!st) throw new Error(`validation words: the ledger's status has no ${row.id} (run node validation/run.mjs in the engine)`);
    const [name, unit] = need(READING, row.quantity, 'reading'), pub = published(row);
    check(row, st, pub);
    return {
      id: row.id, area: need(AREA, row.area, 'area'), reading: nameOf(row, name), unit: unitOf(row, unit), change: row.measure !== 'value', ...setting(row),
      note: apart(row.id), model: st.model, status: st.status, fit: need(FIT, st.evidence, 'evidence group'), pub,
      study: row.components ? { name: 'Pooled published studies', url: null } : study(row.source, src),
      accepted: accepted.has(row.id) || openIds.has(row.concession),
    };
  });
  const dirStatus = new Map(status.directions.map((d) => [d.id, d]));
  const checks = directions.cells.map((c) => {
    const st = dirStatus.get(c.id), [name, unit] = need(READING, c.quantity, 'reading');
    return { id: c.id, reading: name, ...setting({ setting: c.setting, baseline: c.baseline }), expect: c.expect, delta: st.delta,
      unit: c.epsPct != null ? '%' : unit, status: st.status, study: study(c.source, src) };
  });
  const t = directions.table, misses = [];
  let total = 0, ok = 0, unjudged = 0;
  for (const ch of t.changes) for (const reading of t.readings) {
    const [name, unit] = need(READING, reading, 'reading');
    status.table[ch.id][reading].split(' | ').forEach((cell, i) => {
      if (cell === 'na') return;
      const stage = t.stages[i].id, [delta, verdict] = cell.split(' ');
      total++;
      if (verdict === 'ok') ok++;
      else if (verdict === 'unjudged') unjudged++;
      else {
        const e = ch.signs[reading], src2 = e.over?.[stage]?.src ?? e.src;
        misses.push({ id: `${ch.id}.${reading}.${stage}`, reading: name, patient: need(STAGE, stage, 'stage'), how: need(CHANGE, ch.id, 'change'),
          expect: e.s.split(/\s+/)[i], delta: Number(delta), unit, status: verdict, studies: src2.map((x) => study(x, src)) });
      }
    });
  }
  const seen = new Set();
  for (const r of rows) {
    const key = [r.reading, r.patient, r.how, r.note, r.study.name].join('|');
    if (seen.has(key)) throw new Error(`validation words: ${r.id} reads exactly like another row on the page (add what tells them apart to APART)`);
    seen.add(key);
  }
  return { rows, checks, matrix: { total, ok, unjudged, misses } };
}
