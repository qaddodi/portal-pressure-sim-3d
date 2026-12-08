// Colour that varies over an organ's surface, per vertex. No organ carries any now: the scarred liver's colour is ONE colour (its septa, light and tone are per pixel, liver-texture.ts), the stomach's pool of
// blood is per pixel (pool-level.ts), and the embolized spleen's dead wedges are per pixel too (infarct.ts; through 8 Dec they were colour on the spleen's mesh vertices, which is why their edge was ragged).
//
// An organ whose colour is one value never routes it through per-vertex data: through 6 Dec the liver carried its one colour in an `ink` attribute as well, and on Mohammad's Mac (talk "Lowering pressure" 2)
// the attribute read zero on the GPU while the shader took it at full weight: the fill became gradient minus colour, a black liver with grey nodule light (tests/organ-vertex-paint.test.ts).
/** The organs that carry per-vertex colour: none. A new one is listed here only if its colour truly varies between its vertices and no per-pixel route can draw it. */
export const PAINTED: ReadonlySet<string> = new Set<string>();
