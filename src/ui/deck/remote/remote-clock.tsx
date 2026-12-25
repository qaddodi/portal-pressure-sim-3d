// The top of the phone's page: the slide, the pace, the talk's clock, and a timer he sets (docs/approved/lecture-remote.md). An iPhone web page cannot buzz, so it flashes.
import { useEffect, useState } from 'react';
import { clock } from '../../../clock/frame.ts';
import { Control } from '../../surface/Button.tsx';
import { Row } from '../../surface/Row.tsx';
import { paceOf, mmss } from '../talk-clock.ts';
import { Sheet } from './remote-sheet.tsx';
import type { TalkState } from './remote-wire.ts';

const CHOICES = [0, 5, 10, 15, 20, 30, 45, 60], KEPT = 'pps-remote-timer';

function kept(): number {
  try { const m = Number(localStorage.getItem(KEPT)); return CHOICES.includes(m) ? m : 0; } catch { return 0; }
}

export function Where({ talk, at }: { talk: TalkState; at: number }) {
  const [, tick] = useState(0);
  const [minutes, setMinutes] = useState(kept), [choosing, setChoosing] = useState(false);
  useEffect(() => { const t = clock.every(() => tick((n) => n + 1), 500, 'remote-clock'); return () => clock.cancel(t); }, []);
  const ms = talk.ms + (clock.now() - at), pace = paceOf(ms, talk.i, talk.n, talk.minutes), up = minutes > 0 && ms >= minutes * 60000;
  const set = (m: number) => {
    setMinutes(m); setChoosing(false);
    try { localStorage.setItem(KEPT, String(m)); } catch { /* (no storage: it lasts as long as the page) */ }
  };
  return (
    <header className="rm-top">
      <p role="status">
        {talk.aside ? `Aside from slide ${talk.i + 1}` : `${talk.i + 1} of ${talk.n}`}
        {pace && !talk.aside ? <> · <span className={/behind/.test(pace) ? 'rm-late' : ''}>{pace}</span></> : null}
      </p>
      <Control className="rm-clock" aria-label="Talk timer" data-up={up ? '' : undefined} onClick={() => setChoosing(true)}>
        <span>{up ? 'Time' : minutes ? `of ${minutes} min` : 'Set timer'}</span>
        <output role="timer" aria-live="off">{mmss(ms)}</output>
      </Control>
      {up ? <i key={minutes} className="rm-flash" aria-hidden="true" /> : null}
      <Sheet open={choosing} label="Talk timer" title="Flash this phone at" close={() => setChoosing(false)}>
        {CHOICES.map((m) => <Row key={m} className="rm-slide" name={m ? `${m} minutes` : 'No timer'} end={{ kind: 'check', on: m === minutes }} onClick={() => set(m)} />)}
      </Sheet>
    </header>
  );
}
