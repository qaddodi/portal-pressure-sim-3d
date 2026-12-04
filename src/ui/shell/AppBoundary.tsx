import { Component, useState, type ReactNode } from 'react';
import './shell.css';
import { APP_CRASH } from './words.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { reloadKeepingState } from '../../boot/reload.ts';
import { crashDetails, detailsNow, noteFault } from '../../boot/crash-net.ts';

export { crashDetails };

/** Copy details: the reason, the build and the browser go to the clipboard.
 *  The reason is never printed on the card (4 Dec review E-06: no internal details in front of a tester, as the cover folds its own). */
export function CopyDetails({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <Button kind="text" className="sh-crash-alt" onClick={() => { void navigator.clipboard?.writeText(text).then(() => setDone(true), () => undefined); }}>{done ? APP_CRASH.copied : APP_CRASH.copy}</Button>;
}

/** The fallback card of either layer, and of the engine stopping after the app is up (App.tsx: the same card, words and Reload as the others, never a frozen figure). It fades in (shell.css `.sh-crash`), never pops. */
export function CrashCard({ layer, message, onReload = () => { void reloadKeepingState(); } }: { layer: 'figure' | 'root' | 'engine'; message: string; onReload?: () => void }) {
  const figure = layer === 'figure', engine = layer === 'engine';
  return (
    <main className={`sh-nogl sh-crash sh-crash-${layer}`} role="alert">
      <div>
        <h1>{figure ? APP_CRASH.figureTitle : engine ? APP_CRASH.engineTitle : APP_CRASH.title}</h1>
        <p>{figure ? APP_CRASH.figureBody : engine ? APP_CRASH.engineBody : APP_CRASH.body}</p>
        <ActionRow className="sh-crash-acts"><CopyDetails text={detailsNow(message)} /><Button kind="primary" onClick={onReload}>{APP_CRASH.reload}</Button></ActionRow>
      </div>
    </main>
  );
}

interface Props { layer: 'figure' | 'root'; children: ReactNode }
/** The app's safety net, in two layers (never a blank page): `figure` wraps the 3D stage (the shell keeps working and the figure's place says what happened), `root` wraps the whole app (a full card). Each offers Reload
 *  (back on the same talk and slide, or the same patient: boot/reload.ts), and Copy details. A thrown event handler or timer is not a render error and is not caught here. */
export class AppBoundary extends Component<Props, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { failed: e instanceof Error ? e.message || e.name : String(e) }; }
  componentDidCatch(e: unknown) { noteFault(`react:${this.props.layer}`, e); console.error(`[app] the ${this.props.layer} layer failed to render`, e); }
  render() { return this.state.failed === null ? this.props.children : <CrashCard layer={this.props.layer} message={this.state.failed} />; }
}
