// The iPhone's page of the talk remote (?remote#<code>; docs/approved/lecture-remote.md, his pick of layout B): the big screen's picture with hold to point on it, the line to say,
// the next title, the slide list, black screen, Back and Next. A plain page: no engine and no GL. The Mac sends the words and the picture; this draws them.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Pressed } from 'react';
import { createRoot } from 'react-dom/client';
import './remote-phone.css';
import { installLayoutClass } from '../../layout/layout-class.ts';
import { clock } from '../../../clock/frame.ts';
import { fontsReady } from '../../../boot/fonts.ts';
import { applyLook, resolveLook, LOOKS } from '../../../looks/looks.ts';
import { useSettings } from '../../../state/settings.ts';
import { Button } from '../../surface/Button.tsx';
import { Fade, useLast } from '../../fade.tsx';
import { readBox } from '../../layout-snap.ts';
import { capturePointer } from '../../../shared/gesture.ts';
import { keepAwake } from '../kit/wake-lock.js';
import { Where } from './remote-clock.tsx';
import { Find } from './remote-find-sheet.tsx';
import { Answers, Knobs } from './remote-knobs-view.tsx';
import { homeOf } from '../home-of.ts';
import { useShown, heardLine, take } from './remote-shown.ts';
import { codeOf, picturePoint, containBox, noticeOf, ACT_WORDS, type Act, type AsideState,  } from './remote-wire.ts';
import { createPress } from './remote-press.ts';
import { createInk, type Ink } from './remote-ink.ts';
import { liveView } from './remote-live-view.ts';
import { station } from './remote-peer.ts';
import { phoneLink, type PhoneLink } from './remote-phone-link.ts';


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

const NOTICE: Record<'connecting' | 'failed' | 'busy' | 'old' | 'removed' | 'code' | 'ended', [string, string]> = {
  connecting: ['Connecting to your computer…', 'Keep the talk open on the computer.'],
  failed: ['Couldn\u2019t reach your computer', 'This Wi-Fi may be keeping the two apart. Turn on Personal Hotspot on your iPhone, join it from the computer, then try again.'],
  busy: ['Another phone is running this talk', 'On the computer, press R and choose Remove phone, then point the camera at the new code.'],
  removed: ['This phone was removed', 'To join again, point the camera at the new code on the computer.'],
  old: ['The two pages are different versions', 'Reload the page on the computer, then point the camera at its code again.'],
  code: ['This link has no code', 'On the computer\u2019s title slide, choose Run from iPhone or iPad, then point the camera at the code.'],
  ended: ['The talk has ended', 'Start a talk on the computer and it shows here.'],
};

/** The patient before and after what was asked, for the voice: the big screen has the figure. */
function Readings({ rows }: { rows: AsideState['rows'] }) {
  return (
    <dl className="rm-readings">
      {rows.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.was === null ? null : <span className="rm-was">{r.was} → </span>}{r.now}</dd></div>)}
    </dl>
  );
}

export function Remote({ link }: { link: PhoneLink | null }) {
  const { state, talk, at, ended } = useShown();
  const [listed, setListed] = useState(false);
  /** The slide on which he turned the figure: the computer puts it back itself when the talk moves. */
  const [turned, setTurned] = useState('');
  const here = talk ? `${talk.aside ? `${talk.title}.` : ''}${talk.i}.${talk.beat}` : '';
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
  const lost = state !== 'on', { aside, end } = talk, home = `Back to ${homeOf(talk.i)}`, more = aside?.on === false ? 0 : talk.beats - 1 - talk.beat;
  // the one main button: the way back from an aside, questions at the end, the next slide otherwise
  const onGo = () => { if (end && !aside) setListed(true); else link.send({ t: aside ? 'home' : 'next' }); };
  const go = <Button kind="primary" className="rm-go" onClick={onGo}>{aside ? home : end ? 'Take questions' : 'Next'}</Button>;
  return (
    <main className="rm" data-lost={lost ? '' : undefined}>
      <Where talk={talk} at={at} />
      <Fade on={lost} as="p" axis="y" className="rm-lost">{state === 'failed' ? 'Lost the computer. Check its Wi-Fi.' : 'Reconnecting…'}</Fade>
      <Picture link={link} black={talk.black} moved={moved} pen={pen} draw={draw} slide={`${here}.${wiped}`} act={talk.act || ''} />
      <Knobs link={link} knobs={talk.knobs} c={talk.c} />
      <div className="rm-words" key={here}>
        {talk.say || !talk.knobs.some((k) => k.k === 'asks') ? <p className="rm-say">{talk.say || talk.title}</p> : null}
        {talk.ask ? <p className="rm-ask"><b>Ask</b> {talk.ask}</p> : null}
        {aside?.rows.length ? <Readings rows={aside.rows} /> : null}
        <Answers link={link} knobs={talk.knobs} c={talk.c} />
      </div>
      <p className="rm-next">
        <span>{aside ? <>Slide {talk.i + 1} is waiting <em>{aside.title}</em></> : talk.next ? <>Next <em>{talk.next}</em></> : 'Last slide'}</span>
        {more > 0 ? <span className="rm-more">{more === 1 ? '1 more press on this slide' : `${more} more presses on this slide`}</span> : null}
      </p>
      <div className="rm-actions">
        <Button kind="text" onClick={() => setListed(true)}>Find</Button>
        <Fade on={pen || turned === here} as="span">
          {pen ? <Button kind="text" onClick={() => { link.send({ t: 'wipe' }); setWiped((n) => n + 1); }}>Erase</Button>
            : <Button kind="text" onClick={() => { link.send({ t: 'fit' }); setTurned(''); }}>Reset view</Button>}
        </Fade>
        <Button kind="text" aria-pressed={pen} onClick={() => setPen((v) => !v)}>{pen ? 'Done' : 'Draw'}</Button>
        {end && !talk.black ? <Button kind="text" onClick={() => link.send({ t: 'finish' })}>End talk</Button>
          : <Button kind="text" onClick={() => link.send({ t: 'black' })}>{talk.black ? 'Show screen' : 'Black screen'}</Button>}
      </div>
      {aside ? (
        <div className="rm-foot">
          {go}
          {aside.on ? <Button kind="secondary" className="rm-back" onClick={() => link.send({ t: 'next' })}>Next</Button> : null}
        </div>
      ) : (
        <div className="rm-foot">
          <Button kind="secondary" className="rm-back" disabled={talk.i === 0 && talk.beat === 0} onClick={() => link.send({ t: 'prev' })}>Back</Button>
          {go}
        </div>
      )}
      <Find open={listed} link={link} here={aside ? -1 : talk.i} close={() => setListed(false)} />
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
  const link: PhoneLink | null = code ? phoneLink(code, (state) => { heardLine(state); keepAwake(state === 'on'); }, (m) => take(m, (said) => link?.send(said)), station) : null;
  const root = document.getElementById('root')!;
  void fontsReady().catch(() => undefined).then(() => {
    createRoot(root).render(<Remote link={link} />);
    (window as Window & { ppsBootLift?: () => void }).ppsBootLift?.();
    root.removeAttribute('inert');
  });
}
