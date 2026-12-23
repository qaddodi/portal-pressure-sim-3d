// Find on the phone (docs/approved/lecture-remote.md): this talk's slides, and a field over them that finds a slide of any talk, a patient or a treatment.
// The room keeps the slide it has until a row is chosen.
import { useEffect, useRef, useState } from 'react';
import { clock } from '../../../clock/frame.ts';
import { Field } from '../../surface/parts.tsx';
import { Row } from '../../surface/Row.tsx';
import { jumpGroups } from '../presenter-views.ts';
import type { PhoneLink } from './remote-phone-link.ts';
import { QUERY, type FoundRow } from './remote-wire.ts';
import { Sheet } from './remote-sheet.tsx';
import { useShown } from './remote-shown.ts';

/** How long the typing rests before the computer is asked. */
const REST_MS = 120;   // lint-ok motion-literal: a wait for the typing, not a motion
let asked = 0;

function headed(rows: readonly FoundRow[]): { head: string; rows: FoundRow[] }[] {
  const out: { head: string; rows: FoundRow[] }[] = [];
  for (const r of rows) { if (out.at(-1)?.head !== r.head) out.push({ head: r.head, rows: [] }); out.at(-1)!.rows.push(r); }
  return out;
}

export function Find({ open, link, here, close }: { open: boolean; link: PhoneLink; here: number; close(): void }) {
  const list = useShown((s) => s.list), thumbs = useShown((s) => s.thumbs), found = useShown((s) => s.found), picked = useShown((s) => s.picked);
  const [q, setQ] = useState(''), [note, setNote] = useState(''), field = useRef<HTMLInputElement>(null);
  const said = useRef(picked?.k ?? 0), want = q.trim();
  useEffect(() => { if (!open) { field.current?.blur(); setNote(''); } else { setQ(''); setSince(asked); } }, [open]);
  useEffect(() => {
    setNote('');
    if (!open || !want) return;
    const id = clock.after(() => link.send({ t: 'find', q: want.slice(0, QUERY), n: ++asked }), REST_MS, 'remote-find');
    return () => clock.cancel(id);
  }, [open, want, link]);
  useEffect(() => {
    if (!picked || picked.k === said.current) return;
    said.current = picked.k;
    if (picked.why) setNote(picked.why); else close();
  }, [picked, close]);
  // (the last answer stays while the next is on its way; one from before the sheet was opened does not)
  const [since, setSince] = useState(0), rows = found && found.n > since ? found.rows : [];
  const pick = (r: FoundRow) => { field.current?.blur(); setNote('Working it out…'); link.send({ t: 'pick', n: found!.n, id: r.id }); };
  const groups = jumpGroups((list?.items ?? []).map((x) => ({ kicker: x.kicker })));
  const top = (
    <div className="rm-find">
      <Field ref={field} type="search" enterKeyHint="search" variant="boxed" aria-label="Find a slide, patient or treatment" placeholder="Slide, patient or treatment" value={q}
        onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') field.current?.blur(); }} />
      <p role="status">{note || (want && found?.n === asked && !rows.length ? 'Nothing found. Try another word.' : '')}</p>
    </div>
  );
  return (
    <Sheet open={open} label="Find" title={want ? 'Find' : list?.name ?? 'Find'} close={close} top={top} tall>
      {want ? headed(rows).map((g) => (
        <section key={g.head}>
          <h3>{g.head}</h3>
          {g.rows.map((r) => <Row key={r.id} className="rm-hit" name={r.title} line={r.sub || undefined} onClick={() => pick(r)} />)}
        </section>
      )) : groups.map((g) => (
        <section key={g.items[0]}>
          {g.k ? <h3>{g.k}</h3> : null}
          {g.items.map((i) => (
            <Row key={i} className="rm-slide" lead={<span className="rm-thumb"><span className="rm-num">{i + 1}</span><i>{thumbs[i] ? <img src={thumbs[i]} alt="" /> : null}</i></span>}
              name={list!.items[i]!.title} end={{ kind: 'check', on: i === here }} onClick={() => { link.send({ t: 'go', i }); close(); }} />
          ))}
        </section>
      ))}
    </Sheet>
  );
}
