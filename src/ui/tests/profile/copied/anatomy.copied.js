// Copied from the 2D app at b3058ef3 (anatomy.js: PROFILE_PATHS and SHORT). Kept here since 28 Nov 2026: edit this file directly.
import { hvpgSev, ppgSev } from '../../../../engine/hales/portal/pressure-cuts.js';
export const PROFILE_PATHS = [
  { id: 'main', label: 'Intestine → liver → heart', nodes: ['INT', 'CONF', 'RPV', 'SIN_R', 'CV_R', 'RHV', 'IVCS', 'RA'],
    names: { INT: 'Intestine', CONF: 'Portal vein', RPV: 'Portal venule', SIN_R: 'Sinusoid', CV_R: 'Central vein', RHV: 'Hepatic vein', IVCS: 'IVC', RA: 'RA' },
    liver: ['RPV', 'CV_R'],
    // Gradients drawn as spans under the line, with the same values and cut-offs as the readout
    // tiles: HVPG = WHVP − FHVP (wedged − free hepatic vein) and PPG = portal vein − IVC.
    dims: [{ k: 'HVPG', hi: 'SIN_R', lo: 'RHV', hiM: 'whvp', loM: 'fhvp', m: 'hvpg', sev: hvpgSev, hide: 'trueHVPG' },
      { k: 'PPG', hi: 'CONF', lo: 'IVCS', m: 'ppg', sev: ppgSev }] },
];
export const SHORT = {
  AO: 'Aorta', HA: 'Hepatic artery', INT: 'Bowel', COL: 'Colon', SPL: 'Spleen', STO: 'Stomach', SMV: 'SMV', IMV: 'IMV', SV: 'Splenic vein',
  LGV: 'Left gastric vein', CONF: 'Portal vein', PVH: 'Hilar portal vein', RPV: 'Right portal vein', LPV: 'Left portal vein', VAR: 'Varices', GV: 'Fundal varices',
  SIN_R: 'Right sinusoids', SIN_L: 'Left sinusoids', CV_R: 'Right central vein', CV_L: 'Left central vein', W_R: 'Right wedge', W_M: 'Middle wedge', W_L: 'Left wedge',
  RHV: 'Right hepatic vein', MHV: 'Middle hepatic vein', LHV: 'Left hepatic vein', IVCI: 'Lower IVC', IVCS: 'IVC', RA: 'Right atrium', SVC: 'SVC', AZY: 'Azygos', UPPV: 'Upper body',
  LOWV: 'Lower body', ILI: 'Iliac vein', EPI: 'Umbilicus', KID_L: 'Left kidney', KID_R: 'Right kidney', LRV: 'Left renal vein', RRV: 'Right renal vein',
};
