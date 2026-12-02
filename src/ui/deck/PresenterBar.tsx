import { useMemo, type CSSProperties } from 'react';
import { useUi, atEnd } from '../ui-store.ts';
import { isFirst, isLast } from './presenter-machine.ts';
import { SettingsMenu } from '../settings/SettingsMenu.tsx';
import { barOf } from '../layout/plan.ts';
import { layoutOf, isSideways } from '../layout/rules2d.ts';
import { Icon } from '../shell/icons.tsx';
import { stopTalk } from '../shell/talk.ts';
import { finishTalk } from '../cards/finish.ts';
import { RECORD_STOP_W, useRecordingNow } from '../capture/RecordIndicator.tsx';
import { useLabels } from '../../scene/labels/store.ts';
import { pillReach } from '../../scene/labels/key-dock.ts';

// the 2D app's chev-left / chev-right (its `.ib` rules size and stroke them)
const Chevron = ({ dir }: { dir: 'l' | 'r' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={dir === 'l' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
);

/** The 2D app's pill: Back, where you are, Next (and the settings). Lower right of a wide screen; inside the foot of the words' card on a phone or an upright iPad.
 */
export function PresenterBar() {
  const stops = useUi((s) => s.stops);
  const pos = useUi((s) => s.pos);
  const vp = useUi((s) => s.vp);
  const move = useUi((s) => s.move);
  const jump = useUi((s) => s.jump);
  const first = isFirst(pos), end = useMemo(() => isLast(stops, pos), [stops, pos]);
  const place = barOf(vp);
  const sideways = isSideways(vp.w, vp.h);
  const stacked = layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab';
  const phone = layoutOf(vp.w, vp.h) === 'stack';
  // (while a recording runs the Stop button stands beside the gear: a pill with a fixed width grows leftwards by one button, a phone's grows by itself)
  const more = useRecordingNow() && !phone ? RECORD_STOP_W : 0;
  // (the lens key stands in the pill (scene/labels/key-dock.ts): the pill's one glass grows to the left to take it in, or upward on a sideways phone, easing as the key
  //  fades in and back as it leaves (Mohammad, 2 Dec: "the pill should expand to include the lens legend"). --key-l and --key-t are how far the glass reaches past the buttons.)
  const keyed = useLabels((s) => s.key !== null), box = useLabels((s) => s.keyBox);
  const reach = pillReach(vp, keyed ? box : null, more);
  const face = { '--key-l': `${reach.l}px`, '--key-t': `${reach.t}px` } as CSSProperties;
  // the 2D app's own pill markup: `.pz-bar` with `.pzb-pill` on a wide screen, `.phone` stacked; `.ib` buttons, the count `.pzb-n` > `.pzb-nt`
  return (
    <>
      {/* (data-keyed: the lens key stands in this pill, beside its buttons or above them on a sideways phone) */}
      <div className={`dk-bar pz-bar ${stacked || sideways ? 'phone' : 'pzb-pill'}`} data-edge={place.edge} role="toolbar" aria-label="Presenter"
        data-keyed={keyed ? (sideways ? 'top' : 'side') : undefined} style={phone
        // an iPhone's pill is anchored by its lower right corner (its width is its buttons', never a guessed one), inside the words card
        ? { ...face, right: vp.w - (place.rect.x + place.rect.w), top: place.rect.y, left: 'auto', bottom: 'auto', height: place.rect.h, width: 'auto' }
        : { ...face, left: place.rect.x - more, top: place.rect.y, width: place.rect.w + more, height: place.rect.h, right: 'auto', bottom: 'auto' }}>
        {<button type="button" className="ib" aria-label="Previous slide" title="Previous (←)" disabled={first} onClick={() => move('back')}><Chevron dir="l" /></button>}
        {(
          // 2D presenter-scales.js: the count is a button that opens the slide list (G); a slide with two beats (a case, then its slide) shows them as strokes under the number
          <button type="button" className="pzb-n" data-opens="slides" aria-label={`Slide ${pos.stop + 1} of ${stops.length}. Open the slide list`} title="Slide list (G)" aria-expanded={jump} onClick={() => useUi.getState().setJump()}>
            <span className="pzb-nt">{pos.stop + 1} / {stops.length}</span>
          </button>
        )}
        {<button type="button" className="ib pzb-next" aria-label="Next slide" title={end ? 'Finish (→)' : 'Next (→)'} onClick={() => (atEnd(useUi.getState()) ? finishTalk() : move('next'))}><Chevron dir="r" /></button>}
        <SettingsMenu />
        {/* the pill ends with End talk, Esc too: the way-out arrow, never the X, which only closes a surface (the UI audit's W5), nor the recorder's stop beside it. An icon in its 44 px box on every
            screen: words would widen the pill, which the figure's free room and a phone's corner (tap-cells.test.ts) are measured around (2D: "Exit the presentation") */}
        <button type="button" className="ib pzb-exit" aria-label={stacked || sideways ? 'End talk (Exit the presentation)' : 'End talk (Stop presenting)'}
          title={stacked || sideways ? 'End talk' : 'End talk (Esc)'} onClick={() => stopTalk()}><Icon n="exit" /></button>
      </div>
    </>
  );
}
