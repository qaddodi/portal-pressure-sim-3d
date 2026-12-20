// The files from before the cut (tests/held-files.json): the source-reading tests that judge only this app's own writing skip them, as they once skipped `.copied.`.
import { readFileSync } from 'node:fs';
const HELD = new Set<string>(JSON.parse(readFileSync(new URL('./held-files.json', import.meta.url), 'utf8')).files);
/** Whether `path` (from the repo root, or from src/) is one of them. */
export const held = (path: string): boolean => HELD.has(path.replace(/\\/g, '/')) || HELD.has(`src/${path.replace(/\\/g, '/')}`);
