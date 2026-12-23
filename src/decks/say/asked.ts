// The questions a speaker asks the room aloud: two or three a talk (owner, 1 Dec 2026, print notes Q2 A: "I propose two or three per talk and you approve the list"). At about 45 seconds a
// slide nobody stops for a question on every slide, so the picked ones stand out: "Ask" on the run sheet, "Ask the room" in the full notes and the Presenter view. Every other slide's
// question is still printed, with its answer, under "Questions you may get" at the end of the full notes, for after the talk (src/ui/deck/notes-model.ts).
// A pick is the slide's id (the first part of a slide cut into cards). Proposed 1 Dec for his approval: a question that makes the room reason about the talk's own mechanism, at an
// early, a middle and a late point, over a fact to recall. tests/notes-asked.test.ts holds every talk to two or three picks, each on a slide with a question.
export const ASKED: Record<string, readonly string[]> = {
  // core twelve
  circulation: ['series', 'wall', 'flowres'],
  hvpg: ['free', 'presin', 'heart'],
  stiffness: ['fibrosis', 'ssm', 'heart'],
  varices: ['lapse', 'burst', 'nograd'],
  carvedilol: ['first', 'low', 'stop'],
  'variceal-bleed': ['tear', 'minutes', 'relation'],
  'next-bleed': ['after', 'both', 'relation'],
  'tips-candidacy': ['price', 'meld', 'he'],
  'tips-complete': ['indications', 'gradient', 'he'],
  ascites: ['balance', 'hf', 'refractory'],
  encephalopathy: ['firstpass', 'trigger', 'relation'],
  recompensation: ['cure', 'recomp', 'relation'],
  // more talks
  albumin: ['tap', 'trials', 'terli-alb'],
  'budd-chiari': ['cause', 'stent', 'shunt'],
  'cause-treated': ['before', 'year2-lobule', 'relation'],
  'choose-treatment': ['a2-fluid', 'a4-grid', 'relation'],
  circuit: ['meal', 'parallel', 'relation'],
  day: ['fasting', 'fluid', 'strain'],
  doppler: ['meal', 'a2', 'relation'],
  endoscopy: ['classes', 'phg', 'flat'],
  'gastric-varices': ['bleed', 'brto', 'svt'],
  hyperdynamic: ['rest', 'volume', 'over'],
  kidney: ['pressure', 'tense', 'carv'],
  'landmark-trials': ['predesci-arms', 'transfusion-arms', 'covered-arms'],
  lobule: ['schisto', 'cirr-stain', 'relation'],
  masld: ['under', 'bmi', 'regress-lobule'],
  'meso-rex': ['child', 'gradients', 'flows'],
  ncph: ['patient', 'wedge', 'stiff'],
  outflow: ['sos', 'pulse', 'web'],
  pregnancy: ['inflow', 'scope', 'summary'],
  prehepatic: ['cath', 'liver', 'gradients'],
  'same-gradient': ['up', 'flow', 'cost'],
  sites: ['pvt', 'presin', 'cardiac'],
  'ten-years': ['y2-hvpg', 'bleed', 'tips-recomp'],
  tipping: ['injury', 'infection', 'antibiotic'],
  'tips-doppler': ['before', 'narrow', 'warn'],
  treatment: ['target', 'vs', 'relation'],
  'two-inflows': ['clot', 'artery', 'summary'],
  'two-lesions': ['clot', 'varices', 'unsqueeze'],
  'where-resistance': ['a2', 'a5', 'ladders'],
  // talks written in 3D (src/decks/nw)
  'first-tap': ['cirrhosis', 'veins', 'infection'],
  'bleed-72h': ['door', 'volume', 'ptips'],
  spleen: ['inflow', 'platelets', 'pse-outcomes'],
  history: ['garcia-tsao', 'feu', 'gines-1988'],
};
