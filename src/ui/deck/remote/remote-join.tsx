// The join card of a Mac's talk: the code an iPhone's camera reads to run it (docs/approved/lecture-remote.md), shown only when asked for. It also starts the Mac's side (remote-host.ts).
import { useEffect, useLayoutEffect, useState } from 'react';
import { useUi } from '../../ui-store.ts';
import { Fade, useLast } from '../../fade.tsx';
import { Button } from '../../surface/Button.tsx';
import { canPresenterView } from '../presenter-link.ts';
import { useRemote, remoteAsk, remoteRemove } from './remote-store.ts';
import { codePath } from './remote-code.ts';
import './remote-join.css';

export function RemoteJoin() {
  const url = useRemote((s) => s.url), on = useRemote((s) => s.on), asked = useRemote((s) => s.asked), holder = useRemote((s) => s.holder), removed = useRemote((s) => s.removed);
  const stop = useUi((s) => s.pos.stop), beat = useUi((s) => s.pos.beat), away = useUi((s) => s.black || s.jump);
  const [code, setCode] = useState<{ d: string; n: number; url: string } | null>(null);
  // (the audit's and the capture's own runs open no line and show no code)
  const [wanted] = useState(() => canPresenterView() && !/[?&](layout|capture)\b/.test(location.search));
  useEffect(() => {
    if (wanted) void import('./remote-host.ts').then((m) => m.hostRemote(), (e) => console.warn('[remote] not loaded', e));
  }, [wanted]);
  // (the card goes away as the talk moves on, and as a phone comes in; a removed one leaves it up, with the new code)
  useEffect(() => () => remoteAsk(false), [stop, beat, away]);
  useLayoutEffect(() => { if (on) remoteAsk(false); }, [on]);
  useEffect(() => {
    if (!url) return;
    let dead = false;
    void codePath(url).then((c) => { if (!dead) setCode({ ...c, url }); }, (e) => console.warn('[remote] no code', e));
    return () => { dead = true; };
  }, [url]);
  const shown = useLast(code), seated = useLast(holder);
  if (!wanted) return null;
  const ready = !!url && !!code && code.url === url, up = asked && !away, kind = seated?.pad ? 'iPad' : 'iPhone';
  const remove = <Button kind="secondary" className="remote-remove" onClick={remoteRemove}>Remove phone</Button>;
  // (data-capture-skip: no picture of the screen ever carries the code)
  return (<>
    <Fade as="div" on={stop === 0 && !asked && !on && !away} className="remote-offer" data-capture-skip="">
      <Button kind="secondary" onClick={() => remoteAsk(true)}>Run from iPhone or iPad</Button>
    </Fade>
    <Fade as="aside" on={up && on} className="remote-join" data-glass="" data-capture-skip="" aria-label="The phone that is running this talk">
      <p><b>An {kind} is running this talk</b><span>It joined at {seated?.at}.</span></p>
      {remove}
      <Button kind="text" onClick={() => remoteAsk(false)}>Hide</Button>
    </Fade>
    <Fade as="aside" on={up && !on} className="remote-join" data-glass="" data-capture-skip="" aria-label="Run this talk from your iPhone or iPad">
      {ready && shown && (
        <svg className="remote-join-code" viewBox={`0 0 ${shown.n} ${shown.n}`} role="img" aria-label="Code for the iPhone's camera" shapeRendering="crispEdges">
          <path d={shown.d} />
        </svg>
      )}
      <p>
        <b>{removed ? 'Phone removed' : 'Run this talk from your iPhone or iPad'}</b>
        <span>{!ready ? 'Getting the code…' : removed ? 'Point a camera at this new code. The old one no longer works.' : 'Point the camera here.'}</span>
      </p>
      {/* (a phone that has the talk but is not on the line: it can rescan, or be removed so another can) */}
      <Fade on={!!holder} as="div" axis="y" className="remote-held">
        <p><span>The {kind} that joined at {seated?.at} still has the talk.</span></p>
        {remove}
      </Fade>
      <Button kind="text" onClick={() => remoteAsk(false)}>Hide code</Button>
    </Fade>
  </>);
}
