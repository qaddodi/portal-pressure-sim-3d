// The iPhone's page of the talk remote (?remote#<code>; docs/approved/lecture-remote.md, his pick of layout B): the big screen's picture with hold to point on it, the line to say,
// the next title, the slide list, black screen, Back and Next. A plain page: no engine and no GL. The Mac sends the words and the picture; this draws them.
import { useEffect, useRef, useState, type PointerEvent as Pressed } from 'react';
import { createRoot } from 'react-dom/client';
import { create } from 'zustand';
import '../../styles/index.css';
import '../../shell/global.css';
import './remote-phone.css';
import { clock, type TimerId } from '../../../clock/frame.ts';
import { fontsReady } from '../../../boot/fonts.ts';
import { applyLook, resolveLook, LOOKS } from '../../../looks/looks.ts';
import { useSettings } from '../../../state/settings.ts';
import { Button, Control } from '../../surface/Button.tsx';
import { Fade } from '../../fade.tsx';
import { Row } from '../../surface/Row.tsx';
import { readBox } from '../../layout-snap.ts';
import { capturePointer } from '../../../shared/gesture.ts';
import { keepAwake } from '../kit/wake-lock.js';
import { paceOf, mmss } from '../talk-clock.ts';
import { jumpGroups } from '../presenter-views.ts';
import { codeOf, joiner, picturePoint, type TalkState, type SlideName, type MacMsg } from './remote-wire.ts';
import { phoneLink, type LinkState, type PhoneLink } from './remote-phone-link.ts';

/** A still finger lights the spotlight after this; a finger that moves this far lights it at once. */
const HOLD_MS = 150, SLIDE_PX = 8, REPEAT_MS = 500;

interface Shown {
  state: LinkState; talk: TalkState | null; at: number; ended: boolean;
  list: { name: string; items: SlideName[] } | null;
  /** the picture on show and the one it fades in over */
  pics: { id: number; src: string }[];
}
const useShown = create<Shown>(() => ({ state: 'connecting', talk: null, at: 0, ended: false, list: null, pics: [] }));

let pictureId = 0;
const join = joiner();
export function take(m: MacMsg): void {
  if (m.t === 'talk') useShown.setState({ talk: m.s, at: clock.now(), ended: false });
  else if (m.t === 'list') useShown.setState({ list: { name: m.name, items: m.items } });
  else if (m.t === 'end') useShown.setState({ ended: true });
  else if (m.t === 'pic') {
    const data = join(m);
    if (!data) return;
    const id = ++pictureId, src = `data:image/jpeg;base64,${data}`;
    // (shown once it is decoded, so it never paints in bands)
    const ready = new Image();
    ready.src = src;
    void ready.decode().catch(() => undefined).then(() => useShown.setState((s) => ((s.pics.at(-1)?.id ?? 0) > id ? {} : { pics: [...s.pics.slice(-1), { id, src }] })));
  }
}

/** The big screen's picture. A finger held on it points: the Mac's spotlight goes where the finger is. */
function Picture({ link, black }: { link: PhoneLink; black: boolean }) {
  const pics = useShown((s) => s.pics);
  const frame = useRef<HTMLDivElement>(null), ring = useRef<HTMLElement>(null);
  const press = useRef({ id: -1, n: 0, on: false, x: 0, y: 0, x0: 0, y0: 0, wait: null as TimerId | null, repeat: null as TimerId | null });
  const place = () => {
    const p = press.current, el = frame.current;
    if (!el) return;
    const box = readBox(el), at = picturePoint(box, p.x, p.y);
    link.fast({ t: 'pt', ...at, n: p.n });
    if (ring.current) ring.current.style.transform = `translate(${at.x * box.width}px, ${at.y * box.height}px)`;
  };
  const start = () => {
    const p = press.current;
    if (p.on || p.id < 0) return;
    clock.cancel(p.wait);
    p.on = true; p.n += 1;
    place();
    // (a finger held still sends nothing of itself, and the Mac lets go of a silent point)
    p.repeat = clock.every(place, REPEAT_MS, 'remote-point');
    if (ring.current) ring.current.style.opacity = '1';
  };
  const stop = () => {
    const p = press.current;
    clock.cancel(p.wait); clock.cancel(p.repeat);
    if (p.on) link.send({ t: 'lift', n: p.n });
    p.on = false; p.id = -1;
    if (ring.current) ring.current.style.opacity = '0';
  };
  useEffect(() => stop, []);
  useEffect(() => { if (black) stop(); }, [black]);
  const down = (e: Pressed<HTMLDivElement>) => {
    const p = press.current;
    if (black || p.id >= 0 || !pics.length) return;
    capturePointer(e.currentTarget, e.pointerId);
    p.id = e.pointerId; p.x = p.x0 = e.clientX; p.y = p.y0 = e.clientY;
    p.wait = clock.afterReal(start, HOLD_MS, 'remote-point');
  };
  const move = (e: Pressed) => {
    const p = press.current;
    if (e.pointerId !== p.id) return;
    p.x = e.clientX; p.y = e.clientY;
    if (p.on) place();
    else if (Math.hypot(p.x - p.x0, p.y - p.y0) > SLIDE_PX) start();
  };
  const up = (e: Pressed) => { if (e.pointerId === press.current.id) stop(); };
  return (
    <figure className="rm-picture">
      <div ref={frame} className="rm-frame" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
        {pics.map((p) => <img key={p.id} src={p.src} alt="The big screen" draggable={false} />)}
        <Fade on={black} as="p" className="rm-black">The room sees a black screen</Fade>
        <i ref={ring} className="rm-ring" aria-hidden="true" />
      </div>
      <figcaption>Hold to point</figcaption>
    </figure>
  );
}

/** The talk's clock and where it stands against its planned length, ticking here from what the Mac last said. */
function Where({ talk, at }: { talk: TalkState; at: number }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = clock.every(() => tick((n) => n + 1), 500, 'remote-clock'); return () => clock.cancel(t); }, []);
  const ms = talk.ms + (clock.now() - at), pace = paceOf(ms, talk.i, talk.n, talk.minutes);
  return (
    <header className="rm-top">
      <p role="status">{talk.i + 1} of {talk.n}{pace ? <> · <span className={/behind/.test(pace) ? 'rm-late' : ''}>{pace}</span></> : null}</p>
      <output role="timer" aria-live="off">{mmss(ms)}</output>
    </header>
  );
}

function Slides({ open, here, close, go }: { open: boolean; here: number; close(): void; go(i: number): void }) {
  const list = useShown((s) => s.list);
  const groups = jumpGroups((list?.items ?? []).map((x) => ({ kicker: x.kicker })));
  return (
    <Fade on={open} as="div" className="rm-over">
      <Control className="rm-scrim" aria-label="Close the slide list" onClick={close} />
      <nav className="rm-sheet" data-open={open ? '' : undefined} aria-label="Slides">
        <header><h2>{list?.name ?? 'Slides'}</h2><Button kind="text" onClick={close}>Done</Button></header>
        <div className="rm-list">
          {groups.map((g) => (
            <section key={g.items[0]}>
              {g.k ? <h3>{g.k}</h3> : null}
              {g.items.map((i) => (
                <Row key={i} className="rm-slide" lead={<span className="rm-num">{i + 1}</span>} name={list!.items[i]!.title} end={{ kind: 'check', on: i === here }}
                  onClick={() => { go(i); close(); }} />
              ))}
            </section>
          ))}
        </div>
      </nav>
    </Fade>
  );
}

const NOTICE: Record<'connecting' | 'failed' | 'busy' | 'old' | 'code' | 'ended', [string, string]> = {
  connecting: ['Connecting to your Mac…', 'Keep the talk open on the Mac.'],
  failed: ['Couldn\u2019t reach your Mac', 'Put both on the same Wi-Fi, or connect the Mac to your iPhone\u2019s hotspot, then try again.'],
  busy: ['Another phone is running this talk', 'This one takes over when that one goes quiet.'],
  old: ['The two pages are different versions', 'Reload the Mac, then point the camera at its code again.'],
  code: ['This link has no code', 'Point the camera at the code on the Mac\u2019s title slide.'],
  ended: ['The talk has ended', 'Start a talk on the Mac and it shows here.'],
};

export function Remote({ link }: { link: PhoneLink | null }) {
  const { state, talk, at, ended } = useShown();
  const [listed, setListed] = useState(false);
  const notice = !link ? 'code' : state === 'old' || state === 'busy' ? state : !talk ? (state === 'failed' ? 'failed' : 'connecting') : ended ? 'ended' : null;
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
      <Fade on={lost} as="p" axis="y" className="rm-lost">Reconnecting…</Fade>
      <Picture link={link} black={talk.black} />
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
  document.title = 'Talk remote';
  // (a dark page in the hand in a dim room: the chosen look when it is a dark one, else Dark)
  const look = resolveLook(useSettings.getState().look, window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyLook(LOOKS[look].scheme === 'dark' ? look : 'dark');
  const code = codeOf(location.hash);
  const link = code ? phoneLink(code, (state) => { useShown.setState({ state }); keepAwake(state === 'on'); }, take) : null;
  const root = document.getElementById('root')!;
  void fontsReady().catch(() => undefined).then(() => {
    createRoot(root).render(<Remote link={link} />);
    (window as Window & { ppsBootLift?: () => void }).ppsBootLift?.();
    root.removeAttribute('inert');
  });
}
