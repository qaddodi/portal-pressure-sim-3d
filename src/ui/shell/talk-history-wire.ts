// The history entries wired to the page (Shell.tsx, once): the talk's and the one that holds Back for whatever is over the page. The pure part is talk-
// history.ts (a node test drives it with a fake history);
// this file reads the stores, so it is kept apart from it.
import { talkOn } from '../../state/deck.ts';
import { useUi } from '../ui-store.ts';
import { talkHistory, cleanAddress, inFrame } from './talk-history.ts';
import { escNow, isOver, closeEscStep } from '../keys/esc-now.ts';
import { closeTopLayer, layerOpen, onLayersChange } from '../surface/layers.ts';
import { useShell } from './store.ts';
import { useTests } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { useSelection } from '../action/selection.ts';

/** The talk's one entry, wired to the page (Shell.tsx, once): kept light, so the boot does not load the talk's own code (talk.ts) for it. Returns the remover. */
export function wireTalkHistory(): () => void {
  if (typeof window === 'undefined' || typeof history === 'undefined' || inFrame(window)) return () => {};
  const over = () => isOver(escNow(), talkOn()) || layerOpen();
  const h = talkHistory(
    { history, listen: (f) => { window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f); }, href: () => location.href },
    { on: talkOn, back: () => { useUi.getState().move('back'); }, clean: cleanAddress, over, closeOver: () => { if (!closeTopLayer()) closeEscStep(); } },
  );
  h.sync();
  const offs = [
    useUi.subscribe((s, p) => { if ((s.deck === null) !== (p.deck === null)) h.sync(); }),
    // (what can be over the page: the shell's sheets and panels, the Tests and Treat cards, a selected structure's card, the layers)
    useShell.subscribe(() => h.sync()), useTests.subscribe(() => h.sync()), useTreat.subscribe(() => h.sync()), useSelection.subscribe(() => h.sync()),
    onLayersChange(() => h.sync()),
  ];
  return () => { for (const f of offs) f(); h.off(); };
}
