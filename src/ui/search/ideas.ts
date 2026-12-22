// What a trainee says and what the slides say (docs/approved/search.md, plain words). One line is one idea: "said => written", or two-way with no arrow.
// Words only, never a number or a claim: they help find a slide and are never shown.
const TABLE = `
confusion, confused, forgetful, sleepy, mental status, asterixis, brain fog => encephalopathy, hepatic encephalopathy, ammonia
swollen belly, swollen abdomen, abdominal fluid => ascites
belly, tummy => abdomen
diuretic, diuretics, spironolactone, furosemide
draining, drain, tap, tapping => paracentesis
lvp => large volume paracentesis
vomiting, vomits blood, hematemesis => variceal bleeding, bleed
bleeding, bleed, hemorrhage
veins in the throat, veins in the gullet, veins in the esophagus, gullet, food pipe => esophageal varices, esophagus
swollen veins, enlarged veins, veins pop up => varices, collaterals
scope, egd, endoscopy
rubber band, banding, band ligation, evl
anticoagulation, anticoagulant
clot, thrombosis, thrombus, blocked
blocked hepatic veins, liver vein thrombosis, liver vein clot, hepatic vein thrombosis => budd chiari, outflow
pvt => portal vein thrombosis
beta blocker, beta blockers, nsbb, bb => carvedilol, propranolol, nonselective beta blocker
stop, discontinue, come off, withdraw
start, begin, initiate
quit drinking, stops drinking, stopped drinking, sobriety, abstinence, sober => alcohol, abstinence
hep c, hepatitis c, hcv, svr, cured => cause treated, antiviral, hepatitis c
hep b, hbv => hepatitis b, antiviral
fatty liver, nafld, nash, masld, mash
obese, obesity, overweight, bmi, weight loss
scarred liver, scarring => cirrhosis, fibrosis
stiffness, fibroscan, elastography, lsm, vcte => liver stiffness
falsely high, false positive, overestimate => confound, raise stiffness
pressure across the liver, portal gradient => portal pressure gradient, hvpg, ppg
csph => clinically significant portal hypertension
pressure reading, wedge, catheter study => hvpg, wedged hepatic venous pressure
shunt through the liver, stent through the liver, little tube => tips
ppx, prophylaxis, prevent, prevention
f u, follow up, surveillance, recheck
ci, contraindication, contraindicated, who should not get, not safe
dose, dosing, how much
harm, harmful, danger, dangerous, risk, side effect
pregnant, pregnancy, baby, childbirth, delivery
kid, kids, child, children, pediatric, year old
old, elderly, older => age
kidney failure, kidneys failing, renal failure, hrs, aki => hrs aki, kidney, renal
hrs => hepatorenal
terli => terlipressin
low sodium, hyponatremia
infected fluid, infection of the fluid, peritonitis, sbp
tuberculosis, tb, tuberculous
bilharzia => schistosomiasis
big spleen, large spleen, enlarged spleen => splenomegaly
low platelets, thrombocytopenia
yellow, jaundice, bilirubin
transfusion, transfuse, give blood => transfusion, hemoglobin, red cells
ultrasound, doppler, duplex
backwards, reversed, wrong way => hepatofugal, reversed flow
narrowed, narrowing, stenosis, dysfunction, blocked stent
eating, meal, food, after dinner => meal
exercise, exertion
transplant, lt, liver transplantation
die, death, mortality, survival, prognosis
algorithm, stepwise, step by step, pathway, order of treatment => algorithm, ladder, order
lifestyle, diet, salt => sodium
stomach varices, gastric varices, fundal varices
heart failure, chf, right heart => cardiac
swelling, edema
protein, saag, gradient of albumin => saag, protein
`;
/** Lay phrases whose own words would mislead ("water" in "water pill"): read as the word they mean before anything is matched. */
export const REWORD: readonly (readonly [RegExp, string])[] = [
  [/\b(throwing|throws|threw|throw) up\b/gi, 'vomiting'], [/\bwater pills?\b/gi, 'diuretic'], [/\bblood thinners?\b/gi, 'anticoagulant'],
  [/\b(belly fluid|fluid in (the|my|his|her) (belly|abdomen|tummy)|belly full of (water|fluid))\b/gi, 'ascites'],
  [/\bcamera test\b/gi, 'endoscopy'], [/\bsnail fever\b/gi, 'schistosomiasis'],
];
export interface Idea { from: string[]; to: string[] }
export const IDEAS: readonly Idea[] = TABLE.trim().split('\n').map((line) => {
  const [left, right] = line.split('=>');
  const list = (s: string): string[] => s.split(',').map((p) => p.trim()).filter(Boolean);
  return { from: list(left!), to: list(right ?? left!) };
});
