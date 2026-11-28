// Copied from the 2D app at b3058ef3 (charts.js, plot-look.js, util.js: the chart's constants). Kept here since 28 Nov 2026: edit this file directly.
export const ARTERIAL = new Set(['AO', 'HA']);
export const NO_DASH = [], DASH_HEALTHY = [4, 5], DASH_SNAP = [1.5, 4], DASH_LEAD = [2, 3], DASH_PRED = [6, 4];
export const CAND_KX = [0, 1, -1, 0, 1, -1, 1, -1, 0, 1, -1, 0, 1, -1];
export const CAND_DY = [-18, -10, -10, -32, -24, -24, 0, 0, 18, 10, 10, 32, 24, 24];
export const LIVER_AT = [0.5, 0.3, 0.7, 0.15, 0.85];
export const C30 = Math.cos(Math.PI / 6);
export const STRIP = ['CONF', 'SIN_R', 'RHV', 'IVCS', 'RA'], STRIP_NAME = { CONF: 'Portal v.', SIN_R: 'Sinusoid', RHV: 'RHV', IVCS: 'IVC', RA: 'RA' };
export const PLOT_MIN = 130;   // (two pill rows of 24, the LIVER caption, and the stations' own spread)
export const BAND_PLOT_MIN = 72, BAND_ROW = 22;
export const AT_SHOWN = { CONF: 'pv', IVCS: 'ivc', RHV: 'fhvp' };
export const NOTE = 'Pressure from gut to heart. The steepest drop marks the site of highest resistance. The spans along the bottom show the HVPG (WHVP − FHVP) and the PPG (portal vein − IVC pressure).';
export const LEGEND = ["Now","Healthy","Snapshot A","Your prediction"];   // now, healthy, snapshot A, your prediction (the last two show with a compared moment and a prediction)
export const PLOT_R = 10;
export const plotR = (w, h) => Math.max(0, Math.min(PLOT_R, w / 4, h / 4));
export const axisTop = (max, min = 10) => Math.max(min, Math.ceil((max + 2) / 5) * 5);
