// Where a slide a link still names now lives ("talk/slide" → the slide that teaches it now). Links have carried slide ids since 4 Dec, so a talk's cut or move is listed here
// and tests/links-v1.test.ts fails for an id that is neither in its talk nor in this table. A split part ("<id>-2") follows its slide.
export const MOVED_SLIDE_LINKS: Readonly<Record<string, string>> = {
  // 11 Dec 2026, talks merged and cut
  'albumin/answer': 'albumin/trials', 'albumin/attire': 'albumin/trials', 'albumin/macht': 'albumin/trials',
  'ascites/overrun': 'ascites/balance',
  'budd-chiari/stent-lumen': 'budd-chiari/stent', 'budd-chiari/alf': 'budd-chiari/ladder',
  'carvedilol/rise-path': 'carvedilol/rise',
  'encephalopathy/embolize-flows': 'encephalopathy/embolize',
  'endoscopy/across': 'endoscopy/air', 'endoscopy/relation': 'endoscopy/air',
  'gastric-varices/bato': 'gastric-varices/variants', 'gastric-varices/parto': 'gastric-varices/variants', 'gastric-varices/carto': 'gastric-varices/variants',
  'next-bleed/gastric': 'gastric-varices/gastric',
  'prehepatic/anticoag-lumen': 'prehepatic/anticoag', 'prehepatic/path-pvtdur': 'prehepatic/anticoag', 'prehepatic/pvt-anticoag-lumen': 'prehepatic/pvt-anticoag',
  'recompensation/path-recomp': 'recompensation/recomp', 'recompensation/traps': 'recompensation/recomp',
  'stiffness/aasld': 'stiffness/path',
  'tipping/injury-card': 'tipping/injury', 'tipping/nocsph': 'tipping/infection', 'tipping/mouth': 'tipping/summary',
  'tips-complete/pre': 'tips-candidacy/pre', 'tips-complete/rescue': 'tips-candidacy/rescue', 'tips-complete/ascites': 'tips-candidacy/ascites',
  'tips-complete/price': 'tips-candidacy/price', 'tips-complete/liver': 'tips-candidacy/reserve', 'tips-complete/heart': 'tips-candidacy/heart', 'tips-complete/brain': 'tips-candidacy/he',
  'treatment/step-prop': 'treatment/prop', 'treatment/step-carv': 'treatment/carv', 'treatment/step-terli': 'treatment/terli',
  'treatment/step-oct': 'treatment/oct', 'treatment/step-vs': 'treatment/vs',
  // 23 Dec 2026, "All 21 talks"
  'ascites/path-hold': 'carvedilol/ascites-2', 'ascites/where-fig': 'ascites/where',
  'carvedilol/low': 'carvedilol/mapbleed',
  'cause-treated/path-stopcarv': 'carvedilol/stop', 'cause-treated/high2-plane': 'cause-treated/high2', 'cause-treated/relation': 'cause-treated/allpatients',
  'choose-treatment/a4-grid': 'prehepatic/path-pvtgrid', 'choose-treatment/menu': 'treatment/summary',
  'encephalopathy/menu': 'treatment/summary', 'encephalopathy/relation': 'tips-complete/diameter',
  'hvpg/bc': 'sites/post', 'hvpg/heart': 'sites/cardiac', 'hvpg/ppg': 'sites/pvt', 'hvpg/wedge-valid': 'hvpg/wedge-low',
  'kidney/carv': 'carvedilol/ascites-2', 'kidney/pressure': 'kidney/tense',
  'masld/start': 'cause-treated/masld', 'masld/regress': 'cause-treated/masld', 'masld/regress-lobule': 'cause-treated/masld',
  'ncph/eus': 'hvpg/eus', 'ncph/eus-ladder': 'hvpg/eus-ladder', 'ncph/wedge-direct': 'hvpg/eus', 'ncph/wedge-valid': 'hvpg/wedge-low',
  'ncph/wedge-leak': 'hvpg/wedge-leak', 'ncph/wedge-rewedge': 'hvpg/wedge-rewedge', 'ncph/wedge-revalid': 'hvpg/wedge-rewedge',
  'ten-years/bands-liver': 'ten-years/diuretics-liver', 'ten-years/path-ladder-end': 'ten-years/summary',
  'ten-years/path-secprop': 'next-bleed/secprop', 'ten-years/relation': 'varices/relation',
  'tips-complete/tube': 'tips-doppler/tube', 'tips-complete/waist': 'tips-doppler/waist', 'tips-complete/waist-2': 'tips-doppler/waist-2',
  'tips-complete/dips': 'budd-chiari/shunt', 'tips-complete/gastric': 'gastric-varices/gastric',
  'treatment/flowres': 'circuit/flowres',
  'two-inflows/path-pvtgrid': 'two-inflows/clot',
  'variceal-bleed/late': 'tips-candidacy/late', 'variceal-bleed/path2': 'variceal-bleed/rebleed',
  // 25 Dec 2026, "Merge into one"
  'ten-years/course': 'ten-years/summary',
};

/** A link's talk and slide as they are now: a slide that moved goes to where it is taught, and everything else is left as it was. */
export function movedLink<T extends { id: string; slideId?: string }>(to: T): T {
  if (!to.slideId) return to;
  const key = `${to.id}/${to.slideId}`;
  const found = MOVED_SLIDE_LINKS[key] ?? MOVED_SLIDE_LINKS[key.replace(/-\d+$/, '')];
  if (!found) return to;
  const [id, slideId] = found.split('/') as [string, string];
  return { ...to, id, slideId };
}
