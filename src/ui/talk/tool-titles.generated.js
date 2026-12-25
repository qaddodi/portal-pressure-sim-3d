// @ts-check
import { EDGES } from '../../engine/hales/portal/topology.js';
import { inSentence } from '../../shared/vessel-name.ts';
export const VESSEL = /** @type {Record<string, string>} */ ({
  PV_TRUNK: 'main portal vein', PVH_R: 'right portal vein', PVH_L: 'left portal vein', SV_CONF: 'splenic vein', SV_MID: 'splenic vein', V_SPL: 'splenic vein, at the hilum',
  SMV_CONF: 'superior mesenteric vein', RHV_IVC: 'right hepatic vein', MHV_IVC: 'middle hepatic vein', LHV_IVC: 'left hepatic vein', IVCS_RA: 'inferior vena cava',
  A_HEP: 'hepatic artery', TIPS: 'the TIPS', C3: 'paraumbilical vein' });
/** @typedef {{ vessel?: string, organ?: string, range?: string, title?: string }} ToolAsk */
export const TITLE = /** @type {Record<string, (t: ToolAsk) => string>} */ ({
  doppler: (t) => `Doppler, ${VESSEL[t.vessel || 'PV_TRUNK'] || inSentence(EDGES.find((e) => e.id === t.vessel)?.label || 'portal vein')}`,
  scope: () => 'Endoscopy, the lower esophagus',
  fibroscan: (t) => (t.organ === 'spleen' ? 'Spleen stiffness, FibroScan' : 'Liver stiffness, FibroScan'),
  trace: (t) => (t.range === 'beats' ? 'Pressure, beat by beat' : 'Pressure over the talk'),
  abdomen: () => 'The abdomen',
  flowtime: () => 'Portal pressure and flow over time',
  evgraph: (t) => t.title || 'What the stent changes',
  vitals: () => 'Vital signs',
  hvpg: () => 'HVPG, catheter tracing',
});

export const SHORT_TITLE = { 'Pressure, portal vein to heart': 'Portal vein to heart', 'Endoscopy, the lower esophagus': 'Endoscopy',
    'Liver stiffness, FibroScan': 'FibroScan', 'HVPG, catheter tracing': 'HVPG tracing', 'Pressure, beat by beat': 'Beat by beat', 'Portal pressure and flow over time': 'Pressure and flow', 'Doppler, main portal vein': 'Doppler, portal vein',
    'Doppler, superior mesenteric vein': 'Doppler, SMV', 'Doppler, splenic vein, at the hilum': 'Doppler, splenic hilum', 'Doppler, right portal vein': 'Doppler, right PV', 'Doppler, left portal vein': 'Doppler, left PV',
    'Doppler, right hepatic vein': 'Doppler, right HV', 'Doppler, middle hepatic vein': 'Doppler, middle HV', 'Doppler, left hepatic vein': 'Doppler, left HV', 'Doppler, inferior vena cava': 'Doppler, IVC',
    'Doppler, paraumbilical vein': 'Doppler, umbilical v.', 'Two years on one chart': 'Two years', 'The course on one chart': 'The course', 'Pressure over the talk': 'Pressure so far',
    'Pressures over the year': 'The year' };
