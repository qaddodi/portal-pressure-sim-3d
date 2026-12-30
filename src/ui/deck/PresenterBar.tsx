import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { clock } from '../../clock/frame.ts';
import { useUi, atEnd } from '../ui-store.ts';
import { isFirst } from './presenter-machine.ts';
import { W } from './words.ts';
import { SettingsMenu } from '../settings/SettingsMenu.tsx';
import { barOf, pillExtra, figureGrow } from '../layout/plan.ts';
import { useMark } from '../shell/marks.ts';
import { layoutOf, isSideways } from '../layout/card-rules.ts';
import { Icon } from '../shell/icons.tsx';
import { ICON_PATHS } from '../shell/icon-paths.ts';
import { barControls } from '../shell/features.ts';
import { useLayout } from '../layout/layout-class.ts';
import { opener } from '../surface/kinds.ts';
import { stopTalk } from '../shell/talk.ts';
import { advance } from '../cards/advance.ts';
import { RecordStop, useRecordingNow } from '../capture/RecordIndicator.tsx';
import { useLabels } from '../../scene/labels/store.ts';
import { setKeyGlass, slideKey, pillReach, pillWidth, glassBehindKey, glassCloses, phoneCell, phoneIcon, ARM_MS, CLOSE_MS, GLASS_MS, type Reach } from '../../scene/labels/key-dock.ts';
import { Control } from '../surface/Button.tsx';
import { useRemote } from './remote/remote-store.ts';
import { homeOf } from './home-of.ts';
import { FigureKeys } from './FigureKeys.tsx';

// the family's chev-left / chev-right (its `.ib` rules size and stroke them); the control's icon in the bar table says which
const Chevron = ({ icon }: { icon: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON_PATHS[icon]} /></svg>
);

/** The pill: Back, where you are, Next (and the settings). Lower right of a wide screen; inside the foot of the words' card on a phone or an upright iPad,
 *  and bare in its top line with "Teaching card on top". */
export function PresenterBar() {
  const stops = useUi((s) => s.stops);
  const pos = useUi((s) => s.pos);
  const vp = useUi((s) => s.vp);
  const move = useUi((s) => s.move);
  const jump = useUi((s) => s.jump);
  // (in an aside the pill is the way back: Back, the count and a slide made for the question all return to the slide it was asked on, ui-store.ts `aside`)
  const aside = useUi((s) => s.aside), home = aside ? homeOf(aside.from.pos.stop) : '', back = `Back to ${home}`;
  const first = !aside && isFirst(pos), end = useUi((s) => !s.aside && atEnd(s));
  // (an iPhone runs the talk: the buttons fade off the big screen and the glass draws back to the colour key, deck-ui.css)
  const remote = useRemote((s) => s.on);
  const place = barOf(vp), barEl = useRef<HTMLDivElement>(null);
  useMark(barEl, '.deck-ui', 'bar-head', place.edge === 'head');
  const sideways = isSideways(vp.w, vp.h);
  const stacked = layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab';
  const phone = layoutOf(vp.w, vp.h) === 'stack';
  // (while a recording runs the Stop button stands in the pill as one more even cell, before the gear: the pill grows leftwards by that cell on every screen, the same number the key dock
  //  and the labels read, plan.ts pillExtra; review 3 Dec P-14: a phone's pill kept its five-cell width while the key moved 44 px, and a wide pill's gear cell held two buttons)
  const more = pillExtra(vp, useRecordingNow()), recording = more > 0;
  // (figure mode, V: Back, the count and Next step aside for the keys' names, and the glass reaches further left for them where there is room; docs/approved/figure-mode.md)
  const figure = useUi((s) => s.figure), boxes = useUi((s) => s.boxes), away = figure ? true : undefined;
  // (subscribed, not read once in render: a split-view resize or a turned phone that changes the layout class re-renders the pill with its controls; audit 10 Dec, 3.3)
  const layout = useLayout();
  // (the lens key stands in the pill (scene/labels/key-dock.ts): the pill's one glass grows to the left to take it in, or upward on a sideways phone, easing as the key
  //  fades in and back as it leaves (Mohammad, 2 Dec: "the pill should expand to include the lens legend"). --key-l and --key-t are how far the glass reaches past the buttons.)
  const keyed = useLabels((s) => s.key !== null), box = useLabels((s) => s.keyBox);
  const want = pillReach(vp, keyed ? box : null, more);
  const grow = figure ? figureGrow(vp, [boxes.words, boxes.data], keyed && box ? box.w : 0, more) : 0;
  useLayoutEffect(() => { useUi.getState().setFigureGrow(grow); }, [grow]);
  // (one glide: the glass eases to the reach of the key that is drawn while the keys cross-fade, and the key layer clips each key to that glass, so nothing stands outside it at any frame
  //  and no glass is left empty: the new reach is the target from wherever the glass is now, so a slide that comes mid-glide turns it round with no jump. key-dock.ts glassBehindKey)
  // (the glass starts to reach a key in the frame the key starts to fade: one arming step after the key is drawn, key-dock.ts ARM_MS; a newer target takes over from wherever it is)
  // (a glass that opens goes slowly at first, so the key's fade leads it; one that draws back goes fast and sooner, so
  //  it leads the key's fade: the browser takes the curve and the time of the state it is going to)
  const [glide, setGlide] = useState<{ reach: Reach; closing: boolean }>({ reach: want, closing: false }), shown = useRef<Reach>(want);
  const reach = glide.reach;
  useEffect(() => {
    if (shown.current.l === want.l && shown.current.t === want.t) return;
    const put = () => { const closing = glassCloses(vp, shown.current, want); shown.current = want; setGlide({ reach: want, closing }); };
    const id = clock.after(put, ARM_MS, 'key-glass');
    return () => clock.cancel(id);
  }, [want.l, want.t]);
  const behind = glassBehindKey(vp, reach, more + grow);
  // (written on the key layer before it is painted, so the clip starts gliding in the frame the glass does; deck-ui.css `@property --kg-w`, scene/labels/key-dock.ts setKeyGlass)
  const ease = glide.closing ? 'var(--ease-arrive)' : 'var(--ease-move)', ms = `${glide.closing ? CLOSE_MS : GLASS_MS}ms`;
  useLayoutEffect(() => {
    setKeyGlass({ '--glide-ease': ease, '--glide-ms': ms, '--kg-w': `${behind.w}px`, '--kg-h': `${behind.h}px` });
  }, [behind.w, behind.h, ease, ms]);
  // (the key travels with the glass when figure mode widens it or gives the width back)
  const grown = useRef(grow);
  useLayoutEffect(() => {
    if (grown.current === grow) return;
    grown.current = grow;
    return slideKey(GLASS_MS);
  }, [grow]);
  // (the bar leaves with the talk: the key's clip closes with it)
  useLayoutEffect(() => () => { setKeyGlass({ '--kg-w': '0px', '--kg-h': '0px' }); useUi.getState().setFigureGrow(0); }, []);
  const face = { '--key-l': `${reach.l + grow}px`, '--key-t': `${reach.t}px`, '--cell': `${phoneCell(vp)}px`, '--icon': `${phoneIcon(vp)}px`, '--glide-ease': ease, '--glide-ms': ms } as CSSProperties;
  // (the row lies over Back, the count and Next, and the further glass: from the pill's left reach to the gear, which stands one cell from End talk, and the recorder's Stop one more)
  const narrow = stacked || sideways, cellW = narrow ? phoneCell(vp) : (place.rect.w - 2 + more) / (recording ? 6 : 5);
  const from = (phone ? place.rect.x + place.rect.w - pillWidth(vp, more) : place.rect.x - more) - grow;
  const rowAt = { left: from, top: place.rect.y, width: pillWidth(vp, more) + grow - (recording ? 3 : 2) * cellW, height: place.rect.h };
  // the pill markup: `.pz-bar` with `.pzb-pill` on a wide screen, `.phone` stacked; `.ib` buttons, the count `.pzb-n` > `.pzb-nt`
  return (
    <>
      {/* (data-keyed: the lens key stands in this pill, beside its buttons or above them on a sideways phone) */}
      <div ref={barEl} className={`dk-bar pz-bar ${stacked || sideways ? 'phone' : 'pzb-pill'}`} data-edge={place.edge} role="toolbar" aria-label="Presenter"
        data-remote={remote ? '' : undefined} data-figure={figure ? '' : undefined}
        data-keyed={keyed && place.edge !== 'head' ? (sideways ? 'top' : 'side') : undefined} style={phone
        // an iPhone's pill is anchored by its lower right corner (its width is its buttons', never a guessed one), inside the words card
        ? { ...face, right: vp.w - (place.rect.x + place.rect.w), top: place.rect.y, left: 'auto', bottom: 'auto', height: place.rect.h, width: pillWidth(vp, more) }
        : { ...face, left: place.rect.x - more, top: place.rect.y, width: pillWidth(vp, more), height: place.rect.h, right: 'auto', bottom: 'auto' }}>
        {barControls('pill', layout).map((c) => {
          // (the table says what stands in the pill and in which order: Back, the count, Next, the gear, End talk. A wide screen adds the key to a tooltip, a phone has none to press)
          switch (c.id) {
            case 'prev': return <Control key={c.id} type="button" className="ib" inert={away} aria-label={aside ? back : c.word} title={aside ? back : c.tip!}
              disabled={first} onClick={() => move('back')}><Chevron icon={c.icon!} /></Control>;
            case 'slides':
              if (aside) {
                return (
                  <Control key={c.id} type="button" className="pzb-n" inert={away} title={back} aria-label={back} onClick={() => useUi.getState().endAside()}>
                    <span className="pzb-nt">{home[0]!.toUpperCase() + home.slice(1)}</span>
                  </Control>
                );
              }
              // presenter-scales.js: the count is a button that opens the slide list (G); a slide with two beats (a case, then its slide) shows them as strokes under the number
              return (
                <Control key={c.id} type="button" className="pzb-n" {...opener('slides', jump)} inert={away} title={c.tip!} onClick={() => useUi.getState().setJump()}
                  aria-label={`Slide ${pos.stop + 1} of ${stops.length}. Open the ${c.word.toLowerCase()}`}>
                  <span className="pzb-nt">{pos.stop + 1} / {stops.length}</span>
                </Control>
              );
            case 'next':
              return (
                <Control key={c.id} type="button" className="ib pzb-next" inert={away} data-done={end ? 'true' : undefined} aria-label={aside?.made ? back : end ? W.finishTalk : c.word}
                  title={aside?.made ? back : end ? 'Finish (→)' : c.tip!} onClick={() => advance()}>
                  <span className="pzb-ic pzb-ic-next"><Chevron icon={c.icon!} /></span>
                  <span className="pzb-ic pzb-ic-done" aria-hidden="true"><Chevron icon="check" />{stacked || sideways ? null : <span className="pzb-fin">Finish</span>}</span>
                </Control>
              );
            case 'settings': return [<RecordStop key="stop" />, <SettingsMenu key={c.id} stop={false} />];
            // the pill ends with End talk, Esc too: the way-out arrow, never the X, which only closes a surface (the UI audit's W5), nor the recorder's stop beside it.
            // An icon in its 44 px box on every screen: words would widen the pill, which the figure's free room and a phone's corner (tap-cells.test.ts) are measured around.
            // Its name is the one word everywhere; a screen with Esc says so in the tooltip
            case 'end-talk':
              return (
                <Control key={c.id} type="button" className="ib pzb-exit" aria-label={c.word} title={stacked || sideways ? c.word : c.tip!} onClick={() => stopTalk()}>
                  <Icon n={c.icon!} />
                </Control>
              );
            default: return null;
          }
        })}
      </div>
      <FigureKeys on={figure} row={grow > 0} at={rowAt} />
    </>
  );
}
