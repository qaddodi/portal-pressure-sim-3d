// The iPhone's page of the talk remote (?remote#<code>; docs/approved/lecture-remote.md, his pick of layout B): the big screen's picture with hold to point on it, the line to say,
// the next title, the slide list, black screen, Back and Next. A plain page: no engine and no GL. The Mac sends the words and the picture; this draws them.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Pressed } from 'react';
import { createRoot } from 'react-dom/client';
import { create } from 'zustand';
import './remote-phone.css';
import { installLayoutClass } from '../../layout/layout-class.ts';
import { clock } from '../../../clock/frame.ts';
import { fontsReady } from '../../../boot/fonts.ts';
import { applyLook, resolveLook, LOOKS } from '../../../looks/looks.ts';
import { useSettings } from '../../../state/settings.ts';
import { Button } from '../../surface/Button.tsx';
import { Fade, useLast } from '../../fade.tsx';
import { Row } from '../../surface/Row.tsx';
import { readBox } from '../../layout-snap.ts';
import { capturePointer } from '../../../shared/gesture.ts';
import { keepAwake } from '../kit/wake-lock.js';
import { Where } from './remote-clock.tsx';
import { Sheet } from './remote-sheet.tsx';
import { jumpGroups } from '../presenter-views.ts';
import { codeOf, joiner, picturePoint, containBox, noticeOf, ACT_WORDS, type Act, type TalkState, type SlideName, type MacMsg, type PhoneMsg } from './remote-wire.ts';
import { createPress } from './remote-press.ts';
import { createInk, type Ink } from './remote-ink.ts';
import { liveView } from './remote-live-view.ts';
import { phoneLink, type LinkState, type PhoneLink } from './remote-phone-link.ts';


interface Shown {
  state: LinkState; talk: TalkState | null; at: number; ended: boolean;
  list: { name: string; items: SlideName[] } | null;
  /** the picture on show and the one it fades in over; `under`: it came in under the moving picture, which fades off it */
  pics: { id: number; src: string; under?: boolean }[];
  /** each slide's last picture, by its place in the list */
  thumbs: Readonly<Record<number, string>>;
}
const useShown = create<Shown>(() => ({ state: 'connecting', talk: null, at: 0, ended: false, list: null, pics: [], thumbs: {} }));

let pictureId = 0;
const join = joiner(), joinLive = joiner();
/** A picture once it is decoded, so it never paints in bands. */
async function decoded(data: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = `data:image/jpeg;base64,${data}`;
  await img.decode().catch(() => undefined);
  return img;
}
/** The last moving picture of a slide: the slide list's picture of it when the talk left before a sharp one came. */
let filmed: { at: number; src: string } | null = null;
function keepFilmed(): void {
  const f = filmed;
  filmed = null;
  if (f) useShown.setState((s) => (s.thumbs[f.at] ? {} : { thumbs: { ...s.thumbs, [f.at]: f.src } }));
}
export function take(m: MacMsg, say: (m: PhoneMsg) => void): void {
  if (m.t === 'talk') { if (m.s.i !== filmed?.at) keepFilmed(); useShown.setState({ talk: m.s, at: clock.now(), ended: false }); }
  else if (m.t === 'list') useShown.setState((s) => ({ list: { name: m.name, items: m.items }, ...(s.list?.name === m.name ? {} : { thumbs: {} }) }));
  else if (m.t === 'end') useShown.setState({ ended: true });
  else if (m.t === 'live') {
    const data = joinLive(m);
    if (!data) return;
    const id = ++pictureId;
    if (m.at !== undefined) filmed = { at: m.at, src: `data:image/jpeg;base64,${data}` };
    void decoded(data).then((img) => { if (id === pictureId) liveView.show(img); say({ t: 'seen', id: m.id }); });
  } else if (m.t === 'pic') {
    const data = join(m);
    if (!data) return;
    const id = ++pictureId, at = m.at;
    void decoded(data).then(({ src }) => {
      if (at !== undefined) useShown.setState((s) => ({ thumbs: { ...s.thumbs, [at]: src } }));
      if ((useShown.getState().pics.at(-1)?.id ?? 0) > id) return;
      const under = liveView.on;
      useShown.setState((s) => ({ pics: [...s.pics.slice(-1), { id, src, under }] }));
      // (a newer moving picture is already on its way: it stays)
      if (id === pictureId) liveView.hide();
    });
  }
}

/** The big screen's picture. A held finger points (the computer's spotlight goes where it is), a tap makes the card there bigger or puts it back,
 *  a drag turns the figure, two fingers zoom and slide it. */
function Picture({ link, black, moved, pen, draw, slide, act }: {
  link: PhoneLink; black: boolean; moved(): void; pen: boolean; draw(): void; slide: string; act: Act | '';
}) {
  const shownAct = useLast(act || null);
  const pics = useShown((s) => s.pics);
  const frame = useRef<HTMLDivElement>(null), ring = useRef<HTMLElement>(null), sheet = useRef<HTMLCanvasElement>(null), film = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(pen), ink = useRef<Ink | null>(null);
  drawing.current = pen;
  useEffect(() => { ink.current = createInk(sheet.current!, () => readBox(frame.current!)); }, []);
  useEffect(() => { liveView.bind(film.current); return () => liveView.bind(null); }, []);
  // (the strokes belong to the slide they were drawn on, as the computer's do)
  useEffect(() => { ink.current?.clear(); }, [slide]);
  const press = useMemo(() => {
    const on = (x: number, y: number) => {
      const outer = readBox(frame.current!), img = frame.current!.querySelector<HTMLImageElement>('img:last-of-type');
      const box = containBox(outer, img ? img.naturalWidth / img.naturalHeight : 0);
      return { outer, box, at: picturePoint(box, x, y) };
    };
    return createPress({
      point: (x, y, n) => {
        if (!frame.current || !ring.current) return;
        const { outer, box, at } = on(x, y);
        link.fast({ t: 'pt', ...at, n });
        ring.current.style.transform = `translate(${box.left - outer.left + at.x * box.width}px, ${box.top - outer.top + at.y * box.height}px)`;
        ring.current.style.opacity = '1';
      },
      lift: (n) => { link.send({ t: 'lift', n }); if (ring.current) ring.current.style.opacity = '0'; },
      tap: (x, y) => { if (frame.current) link.send({ t: 'tap', ...on(x, y).at }); },
      turn: (dx, dy) => {
        if (!frame.current) return;
        const wide = readBox(frame.current).width;
        link.fast({ t: 'turn', x: dx / wide, y: dy / wide, k: 1 }); moved();
      },
      two: (x, y, dx, dy, k) => {
        if (!frame.current) return;
        const { box, at } = on(x, y);
        link.fast({ t: 'two', ...at, dx: dx / box.width, dy: dy / box.width, k }); moved();
      },
      pen: () => drawing.current,
      stylus: () => { drawing.current = true; draw(); },
      ink: (x, y, start) => {
        if (!frame.current) return;
        const { outer, at } = on(x, y);
        link.send({ t: 'ink', ...at, s: start });
        ink.current?.point(x - outer.left, y - outer.top, start);
      },
    }, clock);
  }, [link, moved, draw]);
  // (iPadOS takes some Pencil strokes for handwriting unless the touch is claimed: Apple forum 662874)
  useEffect(() => {
    const el = frame.current!, claim = (e: Event) => e.preventDefault();
    el.addEventListener('touchmove', claim, { passive: false });
    return () => el.removeEventListener('touchmove', claim);
  }, []);
  useEffect(() => press.cancel, [press]);
  useEffect(() => { if (black) press.cancel(); }, [black, press]);
  const down = (e: Pressed<HTMLDivElement>) => {
    if (black || !pics.length) return;
    if (press.down(e)) capturePointer(e.currentTarget, e.pointerId);
  };
  return (
    <figure className="rm-picture">
      <div ref={frame} className="rm-frame" onPointerDown={down} onPointerMove={(e) => press.move(e)} onPointerUp={(e) => press.up(e)}
        onPointerCancel={press.cancel} onContextMenu={(e) => e.preventDefault()}>
        {pics.map((p) => <img key={p.id} src={p.src} alt="The big screen" draggable={false} data-under={p.under ? '' : undefined} />)}
        <canvas ref={film} className="rm-live" aria-hidden="true" />
        <Fade on={black} as="p" className="rm-black">The room sees a black screen</Fade>
        <canvas ref={sheet} className="rm-ink" aria-hidden="true" />
        <i ref={ring} className="rm-ring" aria-hidden="true" />
      </div>
      <figcaption>
        <span>{pen ? 'Draw on the picture' : 'Hold to point · tap to enlarge · drag to turn · two fingers move'}</span>
        <Fade on={!!act && !black} as="span">
          <Button kind="secondary" className="rm-act" onClick={() => { if (shownAct) link.send({ t: 'act', a: shownAct }); }}>{shownAct ? ACT_WORDS[shownAct] : ''}</Button>
        </Fade>
      </figcaption>
    </figure>
  );
}

function Slides({ open, here, close, go }: { open: boolean; here: number; close(): void; go(i: number): void }) {
  const list = useShown((s) => s.list), thumbs = useShown((s) => s.thumbs);
  const groups = jumpGroups((list?.items ?? []).map((x) => ({ kicker: x.kicker })));
  return (
    <Sheet open={open} label="Slides" title={list?.name ?? 'Slides'} close={close}>
      {groups.map((g) => (
        <section key={g.items[0]}>
          {g.k ? <h3>{g.k}</h3> : null}
          {g.items.map((i) => (
            <Row key={i} className="rm-slide" lead={<span className="rm-thumb"><span className="rm-num">{i + 1}</span><i>{thumbs[i] ? <img src={thumbs[i]} alt="" /> : null}</i></span>}
              name={list!.items[i]!.title} end={{ kind: 'check', on: i === here }} onClick={() => { go(i); close(); }} />
          ))}
        </section>
      ))}
    </Sheet>
  );
}

const NOTICE: Record<'connecting' | 'failed' | 'busy' | 'old' | 'code' | 'ended', [string, string]> = {
  connecting: ['Connecting to your computer…', 'Keep the talk open on the computer.'],
  failed: ['Couldn\u2019t reach your computer', 'This Wi-Fi may be keeping the two apart. Turn on Personal Hotspot on your iPhone, join it from the computer, then try again.'],
  busy: ['Another phone is running this talk', 'To use this one instead, reload the page on the computer, show its code and point the camera at it.'],
  old: ['The two pages are different versions', 'Reload the page on the computer, then point the camera at its code again.'],
  code: ['This link has no code', 'On the computer\u2019s title slide, choose Run from iPhone or iPad, then point the camera at the code.'],
  ended: ['The talk has ended', 'Start a talk on the computer and it shows here.'],
};

export function Remote({ link }: { link: PhoneLink | null }) {
  const { state, talk, at, ended } = useShown();
  const [listed, setListed] = useState(false);
  /** The slide on which he turned the figure: the computer puts it back itself when the talk moves. */
  const [turned, setTurned] = useState('');
  const here = talk ? `${talk.i}.${talk.beat}` : '';
  const moved = useCallback(() => setTurned(here), [here]);
  const [pen, setPen] = useState(false), [wiped, setWiped] = useState(0);
  const draw = useCallback(() => setPen(true), []);
  const notice = noticeOf(!!link, state, !!talk, ended);
  if (notice || !link || !talk) {
    const [title, body] = NOTICE[notice ?? 'connecting'];
    return (
      <main className="rm rm-notice" key={notice}>
        <h1>{title}</h1>
        <p>{body}</p>
        {notice === 'failed' && link ? <Button kind="secondary" onClick={() => link.retry()}>Try again</Button> : null}
      </main>
    );
  }
  const lost = state !== 'on', last = talk.i === talk.n - 1 && talk.beat >= talk.beats - 1, more = talk.beats - 1 - talk.beat;
  return (
    <main className="rm" data-lost={lost ? '' : undefined}>
      <Where talk={talk} at={at} />
      <Fade on={lost} as="p" axis="y" className="rm-lost">{state === 'failed' ? 'Lost the computer. Check its Wi-Fi.' : 'Reconnecting…'}</Fade>
      <Picture link={link} black={talk.black} moved={moved} pen={pen} draw={draw} slide={`${here}.${wiped}`} act={talk.act || ''} />
      <div className="rm-words" key={`${talk.i}:${talk.beat}`}>
        <p className="rm-say">{talk.say || talk.title}</p>
        {talk.ask ? <p className="rm-ask"><b>Ask</b> {talk.ask}</p> : null}
      </div>
      <p className="rm-next">
        <span>{talk.next ? <>Next <em>{talk.next}</em></> : 'Last slide'}</span>
        {more > 0 ? <span className="rm-more">{more === 1 ? '1 more press on this slide' : `${more} more presses on this slide`}</span> : null}
      </p>
      <div className="rm-actions">
        <Button kind="text" onClick={() => setListed(true)}>Slides</Button>
        <Fade on={pen || turned === here} as="span">
          {pen ? <Button kind="text" onClick={() => { link.send({ t: 'wipe' }); setWiped((n) => n + 1); }}>Erase</Button>
            : <Button kind="text" onClick={() => { link.send({ t: 'fit' }); setTurned(''); }}>Reset view</Button>}
        </Fade>
        <Button kind="text" aria-pressed={pen} onClick={() => setPen((v) => !v)}>{pen ? 'Done' : 'Draw'}</Button>
        <Button kind="text" onClick={() => link.send({ t: 'black' })}>{talk.black ? 'Show screen' : 'Black screen'}</Button>
      </div>
      <div className="rm-foot">
        <Button kind="secondary" className="rm-back" disabled={talk.i === 0 && talk.beat === 0} onClick={() => link.send({ t: 'prev' })}>Back</Button>
        <Button kind="primary" className="rm-go" onClick={() => link.send({ t: 'next' })}>{last ? 'Finish' : 'Next'}</Button>
      </div>
      <Slides open={listed} here={talk.i} close={() => setListed(false)} go={(i) => link.send({ t: 'go', i })} />
    </main>
  );
}

export function run(): void {
  document.documentElement.removeAttribute('data-boot');
  installLayoutClass();
  document.title = 'Talk remote';
  // (a dark page in the hand in a dim room: the chosen look when it is a dark one, else Dark)
  const look = resolveLook(useSettings.getState().look, window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyLook(LOOKS[look].scheme === 'dark' ? look : 'dark');
  const code = codeOf(location.hash);
  const link: PhoneLink | null = code ? phoneLink(code, (state) => { useShown.setState({ state }); keepAwake(state === 'on'); }, (m) => take(m, (said) => link?.send(said))) : null;
  const root = document.getElementById('root')!;
  void fontsReady().catch(() => undefined).then(() => {
    createRoot(root).render(<Remote link={link} />);
    (window as Window & { ppsBootLift?: () => void }).ppsBootLift?.();
    root.removeAttribute('inert');
  });
}
