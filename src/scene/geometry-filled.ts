// Whether a geometry has been filled. A part that builds its geometry the first time it is shown starts with an empty `new BufferGeometry()`;
// the warm-up then gives that geometry an EMPTY position attribute (materials/warm.ts primeForCompile), so the program it compiles is the one the
// filled geometry draws with. So "has a position attribute" never means "is built": the Voronoi cells (lobule/field.ts) asked that, the primed
// attribute answered yes, and the cells were never built (Mohammad, 8 Dec: "Still can't see unfocused ones in voronoi"). Ask this instead.
// (A module of its own: the field's tile worker imports lobule/field.ts and must not load the warm-up.)
import type { BufferGeometry } from 'three';

/** True once the geometry holds at least one vertex. */
export function geometryFilled(g: BufferGeometry): boolean { return (g.getAttribute('position')?.count ?? 0) > 0; }
