// A copied original stylesheet (src/ui/styles) preceded by the 3D app's own changes to it (src/ui/base-overrides.css, loaded right after), so a test
// that asserts what an original rule says on the page reads the pair, in the order the browser applies them.
import { readFileSync } from 'node:fs';
export const mergedCss = (name: string): string => readFileSync(new URL('../src/ui/base-overrides.css', import.meta.url), 'utf8') + '\n' + readFileSync(new URL(`../src/ui/styles/${name}`, import.meta.url), 'utf8');
