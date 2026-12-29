// The list of talks (?notes): pick some and get their printed notes as one PDF, without opening the app. A plain page: no engine and no GL until a talk's notes are asked for.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { fontsReady } from '../../../boot/fonts.ts';
import { applyLook, resolveLook } from '../../../looks/looks.ts';
import { useSettings } from '../../../state/settings.ts';
import { Button } from '../../surface/Button.tsx';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { getWords, listGroups, notesHref } from './picks.ts';
import './notes-list.css';

export const LIST_WORDS = {
  title: 'Lecture notes',
  sub: 'Pick the talks you want. They come as one PDF.',
  all: 'Pick all',
  none: 'Clear',
  plain: 'Without 3D pictures',
  full: 'With 3D pictures',
  sayPlain: 'Quickest. The 3D app is never started.',
  sayFull: 'Slower. The 3D app runs hidden to draw them.',
} as const;

interface Kept { picked?: string[]; figures?: boolean }

export function NotesList({ kept, keep }: { kept?: Kept; keep?: (k: Kept) => void }) {
  const [groups] = useState(listGroups);
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(kept?.picked));
  const [figures, setFigures] = useState(!!kept?.figures);
  const change = (next: ReadonlySet<string>, withFigures = figures): void => {
    setPicked(next); setFigures(withFigures);
    keep?.({ picked: [...next], figures: withFigures });
  };
  const flip = (ids: readonly string[], on: boolean): void => {
    const next = new Set(picked);
    for (const id of ids) if (on) next.add(id); else next.delete(id);
    change(next);
  };
  const ids = groups.flatMap((g) => g.talks.map((t) => t.id)).filter((id) => picked.has(id));
  return (
    <main className="nl">
      <header>
        <h1>{LIST_WORDS.title}</h1>
        <p>{LIST_WORDS.sub}</p>
      </header>
      {groups.map((g) => {
        const own = g.talks.map((t) => t.id), whole = own.every((id) => picked.has(id));
        return (
          <section key={g.topic} aria-label={g.label}>
            <div className="nl-head">
              <h2>{g.label}</h2>
              <Button kind="text" quiet onClick={() => flip(own, !whole)}>{whole ? LIST_WORDS.none : LIST_WORDS.all}</Button>
            </div>
            {g.talks.map((t) => (
              <Row key={t.id} name={t.title} end={{ kind: 'check', on: picked.has(t.id), many: true }} onClick={() => flip([t.id], !picked.has(t.id))} />
            ))}
          </section>
        );
      })}
      <footer className="nl-foot">
        <Seg label="Pictures" value={figures ? 'full' : 'plain'} onChange={(v) => change(picked, v === 'full')}
          options={[{ value: 'plain', label: LIST_WORDS.plain }, { value: 'full', label: LIST_WORDS.full }]} />
        <p>{figures ? LIST_WORDS.sayFull : LIST_WORDS.sayPlain}</p>
        <Button kind="primary" disabled={!ids.length} onClick={() => location.assign(notesHref(ids, figures))}>{getWords(ids.length)}</Button>
      </footer>
    </main>
  );
}

export function run(): void {
  document.title = LIST_WORDS.title;
  applyLook(resolveLook(useSettings.getState().look, window.matchMedia('(prefers-color-scheme: dark)').matches));
  const root = document.getElementById('root')!;
  // (plainPage took the app's full-screen root out of the way; this page is its own, in the document's flow, so the screen scrolls it)
  const host = document.body.appendChild(document.createElement('div'));
  root.removeAttribute('inert');
  // (the picks ride on the history entry, so Back from the PDF finds them as they were)
  const keep = (k: Kept): void => history.replaceState(k, '');
  void fontsReady().catch(() => undefined).then(() => { createRoot(host).render(<NotesList kept={(history.state ?? undefined) as Kept | undefined} keep={keep} />); });
}
