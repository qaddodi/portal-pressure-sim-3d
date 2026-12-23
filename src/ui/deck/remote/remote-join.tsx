// The join card on a Mac's title slide: a code the iPhone's camera reads to run the talk (docs/approved/lecture-remote.md). It also starts the Mac's side (remote-host.ts).
import { useEffect, useState } from 'react';
import { useUi } from '../../ui-store.ts';
import { Fade, useLast } from '../../fade.tsx';
import { canPresenterView } from '../presenter-link.ts';
import { useRemote } from './remote-store.ts';
import { codePath } from './remote-code.ts';
import './remote-join.css';

export function RemoteJoin() {
  const url = useRemote((s) => s.url), on = useRemote((s) => s.on);
  const first = useUi((s) => s.pos.stop === 0 && !s.black && !s.jump);
  const [code, setCode] = useState<{ d: string; n: number; url: string } | null>(null);
  // (the audit's and the capture's own runs open no line and show no code)
  const [wanted] = useState(() => canPresenterView() && !/[?&](layout|capture)\b/.test(location.search));
  useEffect(() => {
    if (wanted) void import('./remote-host.ts').then((m) => m.hostRemote(), (e) => console.warn('[remote] not loaded', e));
  }, [wanted]);
  useEffect(() => {
    if (!url) return;
    let dead = false;
    void codePath(url).then((c) => { if (!dead) setCode({ ...c, url }); }, (e) => console.warn('[remote] no code', e));
    return () => { dead = true; };
  }, [url]);
  const shown = useLast(code);
  if (!wanted) return null;
  // (data-capture-skip: no picture of the screen ever carries the code)
  return (
    <Fade as="aside" on={!!url && !!code && code.url === url && !on && first} className="remote-join" data-glass="" data-capture-skip="" aria-label="Run this talk from your iPhone or iPad">
      {shown && (
        <svg className="remote-join-code" viewBox={`0 0 ${shown.n} ${shown.n}`} role="img" aria-label="Code for the iPhone's camera" shapeRendering="crispEdges">
          <path d={shown.d} />
        </svg>
      )}
      <p><b>Run this talk from your iPhone or iPad</b><span>Point the camera here.</span></p>
    </Fade>
  );
}
