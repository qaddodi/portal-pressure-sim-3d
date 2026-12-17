// The two materials' stencil settings of the vessel bit (the one use of three in cel-ink.ts, kept apart so the workers' graph carries none).
import { AlwaysStencilFunc, EqualStencilFunc, KeepStencilOp, ReplaceStencilOp, type Material } from 'three';
import { VESSEL_STENCIL } from './cel-ink.ts';

/** A vessel surface writes the vessel bit wherever it is drawn. */
export function markVesselStencil<M extends Material>(m: M): M {
  m.stencilWrite = true; m.stencilRef = VESSEL_STENCIL; m.stencilFuncMask = VESSEL_STENCIL; m.stencilWriteMask = VESSEL_STENCIL;
  m.stencilFunc = AlwaysStencilFunc; m.stencilFail = KeepStencilOp; m.stencilZFail = KeepStencilOp; m.stencilZPass = ReplaceStencilOp;
  return m;
}
/** The crossing shadow draws only where the vessel bit is set, and writes nothing. */
export function shadowStencil<M extends Material>(m: M): M {
  m.stencilWrite = true; m.stencilRef = VESSEL_STENCIL; m.stencilFuncMask = VESSEL_STENCIL; m.stencilWriteMask = 0;
  m.stencilFunc = EqualStencilFunc; m.stencilFail = KeepStencilOp; m.stencilZFail = KeepStencilOp; m.stencilZPass = KeepStencilOp;
  return m;
}
