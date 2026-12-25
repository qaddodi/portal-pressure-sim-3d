// Which of Settings' three tabs is on show. It opens on Look; a row elsewhere may ask for another (the Show menu's foot row asks for Figure).
import { create } from 'zustand';
import { useShell } from '../shell/store.ts';
import type { TabId } from './rows.ts';

export const useSettingsTab = create<{ tab: TabId }>(() => ({ tab: 'look' }));
export const setSettingsTab = (tab: TabId): void => useSettingsTab.setState({ tab });
let wanted: TabId | null = null;
export function openSettingsAt(tab: TabId): void { wanted = tab; useShell.getState().open('settings'); }
// (set as the sheet opens, before it renders: the last tab stays while the sheet leaves, so nothing flips on the way out)
useShell.subscribe((s, prev) => { if (s.sheet === 'settings' && prev.sheet !== 'settings') { setSettingsTab(wanted ?? 'look'); wanted = null; } });
