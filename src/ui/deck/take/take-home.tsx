// The code on a talk's last slide that opens the talk and its notes on the audience's own phones (docs/approved/take-home.md). Its place is kept from the card's first measure.
import { useEffect, useState } from 'react';
import { codePath } from '../remote/remote-code.ts';
import { takeLink } from './take-link.ts';
import './take-home.css';

export function TakeHome({ deckId }: { deckId: string }) {
  const [code, setCode] = useState<{ d: string; n: number; id: string } | null>(null);
  // (the address is read once the card is on a page: a render with no window has none)
  useEffect(() => {
    let dead = false;
    void codePath(takeLink(deckId, location.href)).then((c) => { if (!dead) setCode({ ...c, id: deckId }); }, (e) => console.warn('[take-home] no code', e));
    return () => { dead = true; };
  }, [deckId]);
  const got = code?.id === deckId ? code : null;
  return (
    <aside className="pzc-take" aria-label="Take this talk home">
      <svg className={got ? 'pzc-code on' : 'pzc-code'} viewBox={`0 0 ${got?.n ?? 1} ${got?.n ?? 1}`} role="img" aria-label="Code for a phone's camera" shapeRendering="crispEdges">
        <path d={got?.d ?? ''} />
      </svg>
      <p><b>Take this talk home</b><span>Point your camera here for the talk and its notes.</span></p>
    </aside>
  );
}
