// The Tests dock (ui/tests/TestsLayer.tsx: the sheet or side card, its tabs and the live readouts, about 46 files and 357 KB of source with the trials' tables) is a chunk of its own
// (audit 10 Dec: it was in the boot entry, though the dock starts closed and draws nothing until a pane is opened). Kept apart from the component so the shell asks for it
// without importing it; ui/tests/TestsSlot.tsx mounts it.
import type { ComponentType } from 'react';
import { lazyPart } from '../../boot/lazy-part.ts';

export interface TestsLayerProps { away: boolean }
export const testsPart = lazyPart<ComponentType<TestsLayerProps>>(() => import('./TestsLayer.tsx').then((m) => m.TestsLayer));
export const loadTests = (): Promise<boolean> => testsPart.load();
