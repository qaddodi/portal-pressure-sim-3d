// What each organ looks like by name (its tones, outline and layer) and which organs are the gut: plain data, apart from the organ layer (layer.ts, which draws with it and re-exports it), so the bake
// (organs/prepare.ts) reads these without reaching the layer's whole import graph (tests/organs-digest.test.ts: the camera fit is not an input of the organs).
import type { OrganTonesBase } from '../../looks/organ-tones.ts';
import { type ToneKey } from '../palette.ts';

type Og = keyof OrganTonesBase['tones'];
/** Each organ's tone, outline width (px) and alpha, and layer (the gut at --gut-a). `atrium`: its own fainter shade and rim.
 *  `noRim`: no rim light in the see-through fill (the liver, the stomach and the duodenum in the stomach's tones: too shiny). */
type OrganStyle = { tone: ToneKey; og: Og; px: number; inkA: number; layer: 'organ' | 'gut' | 'kidney'; atrium?: true; noRim?: true };
export const ORGAN_STYLE: Record<string, OrganStyle> = {
  heart: { tone: 'heart', og: 'heart', px: 1.1, inkA: 0.62, layer: 'organ' }, 'heart-ra': { tone: 'heart', og: 'ra', px: 1.1, inkA: 0.35, layer: 'organ', atrium: true },
  liver: { tone: 'liver', og: 'liver', px: 1.1, inkA: 0.62, layer: 'organ', noRim: true }, spleen: { tone: 'spleen', og: 'spleen', px: 1.1, inkA: 0.62, layer: 'organ' },
  /** the caudate lobe (caudate.ts): the mock's egg on the liver's back, in the liver's tones WITH the rim light, so it reads through the liver (round 15); shown only on a slide about it */
  caudate: { tone: 'liver', og: 'liver', px: 1.1, inkA: 0.62, layer: 'organ' },
  stomach: { tone: 'stomach', og: 'stomach', px: 1.1, inkA: 0.62, layer: 'organ', noRim: true },
  /** the duodenum: the gut's tube from the stomach's cut, in the gut's tones and layer, wearing the stomach's look by the cut (organ-art.ts `tos`) */
  duodenum: { tone: 'gut', og: 'gut', px: 1.1, inkA: 0.62, layer: 'gut' },
  'kidney-l': { tone: 'kidney', og: 'kidney', px: 1.4, inkA: 0.95, layer: 'kidney' },
  bowel: { tone: 'gut', og: 'gut', px: 1.1, inkA: 0.62, layer: 'gut' }, colon: { tone: 'gut', og: 'gut', px: 1.1, inkA: 0.62, layer: 'gut' },
};

/** The gut's tubes and the stomach: one surface (OrganLayer oneGutBox; prepare.ts bakes them as one part). */
export const GUT_GROUP: ReadonlySet<string> = new Set(['stomach', 'duodenum', 'bowel', 'colon']);
