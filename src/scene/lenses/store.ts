// Which lens the figure wears, for the menu, the legend and the top bar to read. Set through sceneApi.setLens (it also tells the scene).
import { create } from 'zustand';
import { DEFAULT_LENS, type LensId } from './model.ts';

export const useLens = create<{ lens: LensId }>(() => ({ lens: DEFAULT_LENS }));
/** The store's only writer: the scene's `setLens` (scene/api.ts), which also tells the figure. */
export const setLensId = (lens: LensId): void => useLens.setState({ lens });
