import './shell.css';
import { BOOT_CRASH } from './words.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { CopyDetails } from './AppBoundary.tsx';
import { detailsNow } from '../../boot/crash-net.ts';

/** Shown instead of the app when the simulation's engine could not start (its worker failed to load, crashed, or never answered):
 *  Reload, and Copy details (the reason goes to the clipboard, never onto the screen: 4 Dec review E-06). */
export function BootCrash({ reason, onReload = () => location.reload() }: { reason: string | null; onReload?: () => void }) {
  return (
    <main className="sh-nogl" role="alert">
      <div>
        <h1>{BOOT_CRASH.title}</h1><p>{BOOT_CRASH.body}</p>
        <ActionRow className="sh-crash-acts"><CopyDetails text={detailsNow(reason ?? 'The model didn’t start.')} /><Button kind="primary" onClick={onReload}>{BOOT_CRASH.reload}</Button></ActionRow>
      </div>
    </main>
  );
}
