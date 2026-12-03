// Help: the menu behind Settings › Help (and the "?" of a keyboard), and the Guide: the 2D app's single scrolling page (what it is, the keys, while presenting, reading the
// figure, thresholds and the disclaimer), from the generated 2D words, in the dialog shell like About the model (owner, 27 Nov: the Guide becomes a dialog).
import { UI } from '../strings.generated.ts';
import { useShell, openGuide } from './store.ts';
import { Dialog, DialogPage } from '../surface/Dialog.tsx';
import type { CancelBy } from '../surface/dialog-fit.ts';
import { I } from './icons.tsx';
import { MenuGroup, MenuItem } from './Menu.tsx';
import { Menu } from '../surface/Menu.tsx';
import { runFeature, type FeatureId } from './features.ts';
import { keyLabel } from './platform.ts';
import { canPresenterView } from '../deck/presenter-link.ts';
import { AUTHOR } from './words.ts';
import { openTutorial } from './tutorial-link.ts';
import { HOLD_MS, DOUBLE_TAP_MS } from '../surface/gesture.ts';

const AUTHOR_URL = 'https://qaddodi.github.io/#tools';   // 2D src/version.js
const HELP_ICON: Record<string, string> = { Guide: 'book', 'Keyboard shortcuts': 'keyboard', Touch: 'touch', 'About the model': 'info', References: 'refs', Privacy: 'lock' };
const HELP_FEATURE: Record<string, FeatureId> = { 'About the model': 'guide-about', References: 'guide-references', Privacy: 'guide-privacy' };

export { openGuide };

const sec = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
/**
 * Help > Touch (controls audit, 2 Dec 2026): what a finger does, in one list. The times are the gesture table's (surface/gesture.ts), so the words and the recognisers cannot drift apart;
 * the rest is what scene/gesture/controller.ts, the Play bar, the context menu (docs/approved/context-menu.md) and the slider row (docs/approved/sliders.md) do. tests/help-touch.test.ts.
 */
export const TOUCH_GESTURES: readonly { how: string; what: string }[] = [
  { how: 'Tap', what: 'Opens what is under your finger: a vessel, an organ, the belly\u2019s fluid or a label.' },
  { how: 'Drag', what: 'Turns the figure. It stays where you leave it; Fit brings it home.' },
  { how: 'Two fingers', what: 'Pinch to zoom, and move the figure with the same two fingers.' },
  { how: `Double tap (within ${sec(DOUBLE_TAP_MS)})`, what: 'Zooms in on that point.' },
  { how: 'Double tap, hold, slide', what: 'Zooms with one finger: slide down to zoom in, up to zoom out.' },
  { how: `Hold still (${sec(HOLD_MS)}), then drag`, what: 'Turns and tilts the camera instead of panning.' },
  { how: 'Hold Play', what: 'Opens the speed menu.' },
  { how: 'Hold a vessel or an organ, then lift', what: 'Opens its card on a phone; on an iPad, the list of what you can do with it.' },
  { how: 'Tap a slider\u2019s number', what: 'Gives \u2212 and + for one step at a time; they fold back after a few seconds.' },
  { how: 'Swipe sideways on a slide', what: 'Goes on (left) or back (right) while you present.' },
  { how: 'Hold on the figure while presenting', what: 'Shows the laser pointer on an iPad.' },
];

/** 2D main.js helpRows(): Guide, Keyboard shortcuts, About the model, References, Privacy, then the author's credit. The rows of the Help menu and of the Help page inside Settings. */
export function HelpRows() {
  return (
    <>
      <MenuGroup title="Help">
        {UI.helpPages.flatMap((p) => [
          <MenuItem key={p.label} icon={HELP_ICON[p.label] ?? 'info'} label={p.label} kb={p.kb ? keyLabel(p.kb) : null} onClick={() => {
            if (p.label === 'Guide') openGuide(); else if (p.label === 'Keyboard shortcuts') openGuide('keys');
            else { useShell.getState().close(); runFeature(HELP_FEATURE[p.label], p.label); }
          }} />,
          // the tutorial PDF sits right under the Guide (docs/tutorial.md; owner 1 Dec: linked beside the beta guides, which stay)
          // Touch sits right under the keys: what a finger does, as the keys' page says what a keyboard does
          ...(p.label === 'Keyboard shortcuts' ? [<MenuItem key="Touch" icon={HELP_ICON.Touch} label="Touch" onClick={() => openGuide('touch')} />] : []),
          ...(p.label === 'Guide' ? [<MenuItem key="Tutorial" icon="learn" label="Tutorial" onClick={() => { useShell.getState().close(); openTutorial(); }} />] : []),
        ])}
      </MenuGroup>
      <MenuGroup>
        <a className="menu-credit" href={AUTHOR_URL} target="_blank" rel="noopener" onClick={() => useShell.getState().close()}>
          <span>Created by <b>{AUTHOR}</b></span><span className="mc-link">More teaching tools <I n="chev-right" /></span>
        </a>
      </MenuGroup>
    </>
  );
}

/** The Help menu: opened from the main menu's footer. */
export function HelpMenu() {
  return (
    <Menu id="help" label="Help" title="Help" cls="app-menu" width="m" from="settings" align="end">
      <HelpRows />
    </Menu>
  );
}

const GROUPS = [...new Set(UI.shortcuts.map((s) => s.group))];
const ENTRY_NOTE = 'Keyboard';

/** The Guide: a page dialog like About (surface/Dialog.tsx), opened at a section by `helpSection` (Keyboard shortcuts, While presenting). Its id in the shell store stays `guide`. */
export function Guide() {
  const open = useShell((s) => s.sheet === 'guide');
  const section = useShell((s) => s.helpSection);
  const g = UI.guide;
  // (P opens the Presenter view only on a Mac: presenter-link.ts canPresenterView)
  const keys = (group: string) => UI.shortcuts.filter((s) => s.group === group && !(group === 'While presenting' && s.keys === 'P' && !canPresenterView()));
  // (a press outside is recorded, so the tail of that press on the Guide's own opener does not open it again: store.ts closeByPress)
  const cancel = (by: CancelBy) => { if (by === 'press') useShell.getState().closeByPress(); else useShell.getState().close(); };
  return (
    <Dialog id="guide" size="l" open={open} label="Guide" onCancel={cancel} className="modal">
      <DialogPage open={open} title="Guide" section={open ? section : null} onClose={() => cancel('x')} bodyClass="sh-guide">
        <p className="sh-lede">{g.lede}</p>
        <div className="sh-entries">{g.entries.map((e) => <div key={e.title}><b>{e.title}</b><span>{e.text}</span></div>)}</div>
        <h3 className="sh-h3" data-sec="keys">{ENTRY_NOTE}</h3>
        {GROUPS.filter((x) => x !== 'While presenting').map((group) => (
          <section key={group}>
            <h4 className="sh-keygroup">{group}</h4>
            <div className="sh-keys">{keys(group).map((s) => <div key={s.keys}><span>{s.what}</span><kbd>{keyLabel(s.keys)}</kbd></div>)}</div>
          </section>
        ))}
        <h3 className="sh-h3" data-sec="touch">Touch</h3>
        <div className="sh-keys sh-touch">{TOUCH_GESTURES.map((t) => <div key={t.how}><span>{t.what}</span><kbd>{t.how}</kbd></div>)}</div>
        <h3 className="sh-h3" data-sec="present">While presenting</h3>
        <p>{g.presentIntro}</p>
        <div className="sh-keys">{keys('While presenting').map((s) => <div key={s.keys}><span>{s.what}</span><kbd>{keyLabel(s.keys)}</kbd></div>)}</div>
        <h3 className="sh-h3">Reading the figure</h3>
        <ul>{g.reading.map((r) => <li key={r.slice(0, 24)}>{r}</li>)}</ul>
        <h3 className="sh-h3">Thresholds &amp; references</h3>
        <p>{g.thresholds}</p>
        <p className="sh-disclaimer">{g.disclaimer}</p>
      </DialogPage>
    </Dialog>
  );
}
