// The library's dialogs (a name, "Delete this script?", a link to copy by hand, the import box), one at a time, in the dialog shell (surface/Dialog.tsx). Esc and a press outside cancel.
import { useEffect, useRef, useState } from 'react';
import { useDialogs, closeDialog, NAME_MAX, type DeckDialog } from './dialogs.ts';
import { addText } from '../talk/library.ts';
import { W } from './words.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { Dialog } from '../surface/Dialog.tsx';
import { Field } from '../surface/parts.tsx';
import { Fade, useLast } from '../fade.tsx';

function Body({ d }: { d: DeckDialog }) {
  const field = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(d.kind === 'ask' ? d.value : d.kind === 'link' ? d.url : '');
  const [err, setErr] = useState('');
  const errShown = useLast(err || null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { (field.current ?? area.current)?.focus({ preventScroll: true }); if (d.kind === 'ask' || d.kind === 'link') field.current?.select(); }, [d.kind]);
  const add = (t: string) => { try { addText(t); closeDialog(); } catch (e) { setErr((e as Error).message || W.importNotDeck); } };
  switch (d.kind) {
    case 'ask': return (<>
      <h2>{d.title}</h2>
      <label className="sh-field"><span>{d.label}</span><Field ref={field} variant="boxed" maxLength={NAME_MAX} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') d.done(text); }} /></label>
      <ActionRow><Button kind="secondary" onClick={() => d.done(null)}>{W.cancel}</Button><Button kind="primary" onClick={() => d.done(text)}>{d.yes}</Button></ActionRow>
    </>);
    case 'confirm': return (<>
      <h2>{d.title}</h2><p>{d.body}</p>
      <ActionRow><Button kind="secondary" onClick={() => d.done(false)}>{W.cancel}</Button><Button kind={d.danger ? 'danger' : 'primary'} onClick={() => d.done(true)}>{d.yes}</Button></ActionRow>
    </>);
    case 'link': return (<>
      <h2>{W.copyDialogTitle}</h2><p>{W.copyDialogBody}</p>
      <Field ref={field} variant="boxed" className="sh-field-in" readOnly value={d.url} aria-label="Link" onFocus={(e) => e.currentTarget.select()} />
      <ActionRow><Button kind="secondary" onClick={() => d.done()}>{W.done}</Button></ActionRow>
    </>);
    case 'import': return (<>
      <h2>{W.importTitle}</h2><p>{W.importBody}</p>
      <input ref={file} type="file" hidden accept=".js,.mjs,.json,text/javascript,application/javascript,application/json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) add(await f.text()); e.target.value = ''; }} />
      <ActionRow className="sh-imp-pick"><Button kind="secondary" icon="download" onClick={() => file.current?.click()}>{W.importChoose}</Button></ActionRow>
      <textarea ref={area} className="sh-imp" rows={8} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="Deck file contents" placeholder={W.importPlaceholder} value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} />
      {/* (the error fades in and out and gives its room back, 4 Dec M-24: it had mounted in one frame) */}
      <Fade on={!!err} as="p" axis="y" className="sh-err" role="alert">{errShown}</Fade>
      <ActionRow><Button kind="secondary" onClick={() => d.done()}>{W.cancel}</Button><Button kind="primary" onClick={() => add(text)}>{W.importAdd}</Button></ActionRow>
    </>);
  }
}

const keys = new WeakMap<DeckDialog, number>();
let nextKey = 1;
const keyOf = (d: DeckDialog): number => { let k = keys.get(d); if (k == null) keys.set(d, (k = nextKey++)); return k; };

const cancel = (d: DeckDialog) => { if (d.kind === 'ask') d.done(null); else if (d.kind === 'confirm') d.done(false); else d.done(); };

export function DeckDialogs() {
  const d = useDialogs((s) => s.dialog);
  const last = useRef<DeckDialog | null>(null);
  if (d) last.current = d;   // (kept while it fades out, so it never blanks first)
  const shown = d ?? last.current;
  // (one key per dialog, kept while it fades out: a key that flipped as it closed remounted the body, so its typed text and error were gone in one frame, 4 Dec M-24)
  const key = shown ? keyOf(shown) : 0;
  return (
    <Dialog id="deck-dialog" size="s" open={!!d} label={shown ? ('title' in shown ? shown.title : W.copyDialogTitle) : W.copyDialogTitle} onCancel={() => { if (d) cancel(d); }}
      className="sh-dialog sh-dialog--deck">
      {shown && <Body key={key} d={shown} />}
    </Dialog>
  );
}
