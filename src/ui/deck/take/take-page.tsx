// The page a phone opens from the code on a talk's last slide (?take=<id>; docs/approved/take-home.md): the talk's name, the talk, and its printed notes. A plain page: no engine and no GL.
import { createRoot } from 'react-dom/client';
import { fontsReady } from '../../../boot/fonts.ts';
import { applyLook, resolveLook } from '../../../looks/looks.ts';
import { useSettings } from '../../../state/settings.ts';
import { UI } from '../../strings.generated.ts';
import '../../surface/button.css';
import './take-page.css';

export function TakePage({ id }: { id: string }) {
  const talk = (UI.decks as readonly { id: string; title: string; summary: string; minutes: number }[]).find((d) => d.id === id);
  if (!talk) {
    return (
      <main className="tk">
        <h1>That talk isn’t here</h1>
        <p>It may have been renamed. All the talks are in the app.</p>
        <nav><a className="ui-b ui-b-primary ui-b-wide" href="./?home=present"><span className="ui-b-w">Open the talks</span></a></nav>
      </main>
    );
  }
  const q = encodeURIComponent(talk.id);
  return (
    <main className="tk">
      <h1>{talk.title}</h1>
      <p>{talk.summary}</p>
      <nav>
        <a className="ui-b ui-b-primary ui-b-wide" href={`./?script=${q}`}><span className="ui-b-w">Open the talk</span></a>
        <a className="ui-b ui-b-secondary ui-b-wide" href={`./?notes=${q}&tab`}><span className="ui-b-w">Lecture notes (PDF)</span></a>
      </nav>
      <p className="tk-fine">The notes are drawn on your phone, so they take a little while.</p>
    </main>
  );
}

export function run(id: string): void {
  document.documentElement.removeAttribute('data-boot');
  document.title = 'Take this talk home';
  applyLook(resolveLook(useSettings.getState().look, window.matchMedia('(prefers-color-scheme: dark)').matches));
  const root = document.getElementById('root')!;
  void fontsReady().catch(() => undefined).then(() => {
    createRoot(root).render(<TakePage id={id} />);
    (window as Window & { ppsBootLift?: () => void }).ppsBootLift?.();
    root.removeAttribute('inert');
  });
}
