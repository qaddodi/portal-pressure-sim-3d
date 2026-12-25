// The join card of a Mac's talk: the code an iPhone's camera reads to run it (docs/approved/lecture-remote.md), shown only when asked for. It also starts the Mac's side (remote-host.ts).
import { useEffect, useState } from 'react';
import { useUi } from '../../ui-store.ts';
import { Fade, useLast } from '../../fade.tsx';
import { Button } from '../../surface/Button.tsx';
import { canPresenterView } from '../presenter-link.ts';
import { useRemote, remoteAsk } from './remote-store.ts';
import { codePath } from './remote-code.ts';
import './remote-join.css';

export function RemoteJoin() {
  const url = useRemote((s) => s.url), back = useRemote((s) => s.back), asked = useRemote((s) => s.asked), linked = useRemote((s) => s.linked);
  // (a phone that only came back after a reload does not hide the code or its button: another can take its place)
  const on = useRemote((s) => s.on && !s.back);
  const stop = useUi((s) => s.pos.stop), beat = useUi((s) => s.pos.beat), away = useUi((s) => s.black || s.jump);
  const [code, setCode] = useState<{ d: string; n: number; url: string } | null>(null);
  // (the audit's and the capture's own runs open no line and show no code)
  const [wanted] = useState(() => canPresenterView() && !/[?&](layout|capture)\b/.test(location.search));
  useEffect(() => {
    if (wanted) void import('./remote-host.ts').then((m) => m.hostRemote(), (e) => console.warn('[remote] not loaded', e));
  }, [wanted]);
  // (the code goes away as the talk moves on, and as a phone comes in or leaves)
  useEffect(() => () => remoteAsk(false), [stop, beat, away, on]);
  useEffect(() => {
    if (!url) return;
    let dead = false;
    void codePath(url).then((c) => { if (!dead) setCode({ ...c, url }); }, (e) => console.warn('[remote] no code', e));
    return () => { dead = true; };
  }, [url]);
  const shown = useLast(code);
  if (!wanted) return null;
  const ready = !!url && !!code && code.url === url, up = asked && !on && !away;
  // (data-capture-skip: no picture of the screen ever carries the code)
  return (<>
    <Fade as="div" on={stop === 0 && !asked && !on && !away} className="remote-offer" data-capture-skip="">
      <Button kind="secondary" onClick={() => remoteAsk(true)}>Run from iPhone or iPad</Button>
    </Fade>
    <Fade as="aside" on={up} className="remote-join" data-glass="" data-capture-skip="" aria-label="Run this talk from your iPhone or iPad">
      {ready && shown && (
        <svg className="remote-join-code" viewBox={`0 0 ${shown.n} ${shown.n}`} role="img" aria-label="Code for the iPhone's camera" shapeRendering="crispEdges">
          <path d={shown.d} />
        </svg>
      )}
      <p>
        <b>Run this talk from your iPhone or iPad</b><span>{ready ? 'Point the camera here.' : 'Getting the code…'}</span>
        {linked && !back ? <span>To use a different one, reload this page.</span> : null}
      </p>
      <Button kind="text" onClick={() => remoteAsk(false)}>Hide code</Button>
    </Fade>
  </>);
}
