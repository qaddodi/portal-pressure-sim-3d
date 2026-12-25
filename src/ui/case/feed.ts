// The case store as a live feed (ui/live/live.ts): a surface reading the case's day, stop or phase writes its slots when the store does, not through React.
import type { Feed } from '../live/live.ts';
import { useCase } from './store.ts';

export const caseFeed: Feed = (cb) => useCase.subscribe(() => cb());
