// The GLSL syntax check every shader test uses. The parser is a dependency, imported here statically: a machine without it fails the run loudly, where each test used to import it
// inside a try and skip itself when that failed (19 Dec review L-6: eight shader tests passed with nothing checked).
import { parser } from '@shaderfrog/glsl-parser/index.js';

/** Parses `s` as written; throws on a syntax error. */
export const parseRaw = (s: string): unknown => parser.parse(s, { quiet: true });
/** Parses `s` with its `#include` lines taken out (the app's chunks are put in by three's own include step). */
export const parseGlsl = (s: string): unknown => parser.parse(s.replace(/^#include.*$/gm, ''), { quiet: true });
