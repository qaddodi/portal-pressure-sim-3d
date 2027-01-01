// Which instruments have a tab now: every one but the graft's, which waits for a graft or for its switch in Settings (ui/graft/shown.ts).
// A graft pane asked for outright (the audit, a link) keeps its tab while it stands.
import { graftShown, useGraftShown } from '../graft/shown.ts';
import { TABS, type PaneId } from './panes.ts';
import { useTests } from './store.ts';

const WITHOUT = TABS.filter((id) => id !== 'graft');
const standing = (s: { pane: PaneId; second: PaneId | null }): boolean => s.pane === 'graft' || s.second === 'graft';
export const paneShown = (id: PaneId): boolean => id !== 'graft' || graftShown();
export const tabsNow = (): PaneId[] => (graftShown() || standing(useTests.getState()) ? TABS : WITHOUT);
export function useTabs(): PaneId[] { const on = useGraftShown(), here = useTests(standing); return on || here ? TABS : WITHOUT; }
