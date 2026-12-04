import './shell.css';
import { NO_WEBGL } from './words.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { reloadKeepingState } from '../../boot/reload.ts';

/** Shown instead of the app where WebGL 2 is missing: what to do, and Reload (back on the same address). */
export function NoWebGL() {
  return (
    <main className="sh-nogl" role="alert">
      <div>
        <h1>{NO_WEBGL.title}</h1><p>{NO_WEBGL.body}</p>
        <ActionRow className="sh-crash-acts"><Button kind="primary" onClick={() => { void reloadKeepingState(); }}>{NO_WEBGL.reload}</Button></ActionRow>
      </div>
    </main>
  );
}
