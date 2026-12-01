// One blend for every shader that writes PREMULTIPLIED colour (colour already multiplied by its alpha).
// Such a shader is only right with the factors One / OneMinusSrcAlpha. three's default blend for a `transparent` material is SrcAlpha / OneMinusSrcAlpha, which multiplies the colour by
// alpha a second time: a part at opacity 0.5 reached the screen at a quarter of its colour, and a part that was not `transparent` drew its colour times opacity with no blending at all, so
// a part that faded in rose from BLACK instead of from nothing (Mohammad, 1 Dec: "when something is fading from nothing it shouldn't fade from black, it should fade from alpha = 0").
// With these factors alpha 0 leaves the picture exactly as it was, whatever `transparent` says (that flag then only sorts the draw), and alpha 1 is the plain opaque write.
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor } from 'three';

/** Material parameters for a shader that outputs premultiplied colour: spread into a material's parameters. */
export const PREMULT_OVER = {
  blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;
