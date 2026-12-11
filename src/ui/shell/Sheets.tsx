// Everything that opens over the figure from the bars: the main menu, Settings, Search, Help, the Guide and the Reset dialog. All stay in the page and fade.
// The dialogs are the dialog shell's (surface/Dialog.tsx): a size-l one (a page, the Guide, Search) stands in the sheets' clip, so on a phone it is a sheet that tucks behind the dock;
// a size-s question stands over everything.
import { useShell } from './store.ts';
import { SettingsSheet } from '../settings/SettingsSheet.tsx';
import { UMenu } from '../menu/UMenu.tsx';
import { SearchSheet } from '../search/SearchSheet.tsx';
import { HelpMenu, Guide } from './HelpSheets.tsx';
import { ShowMenu } from './ShowMenu.tsx';
import { ContextMenu } from './context-menu/ContextMenu.tsx';
import { TimelineSheet } from '../bigtime/TimelineSheet.tsx';
import { DifferencesSheet } from '../compare/DifferencesSheet.tsx';
import { CompareBanner } from '../compare/CompareUi.tsx';
import { WhySheet } from '../why/WhySheet.tsx';
import { RESET } from './words.ts';
import { resetEverything } from './reset.ts';
import { DeckDialogs } from '../deck/DeckDialogs.tsx';
import { TreatCard } from '../treat/TreatCard.tsx';
import { InApp } from './InApp.tsx';
import { PageDialog } from './Pages.tsx';
import { ActionCard } from '../action/ActionCard.tsx';
import { useTalkOn } from '../../state/deck.ts';
import { SheetClip } from './SheetClip.tsx';
import { CaseGuardDialog, CaseOwnLine } from '../case/CaseGuard.tsx';
import { Dialog } from '../surface/Dialog.tsx';
import { ActionRow, Button } from '../surface/Button.tsx';

function ResetDialog() {
  const open = useShell((s) => s.dialog === 'reset');
  const close = () => useShell.setState({ dialog: null });
  return (
    <Dialog id="reset" size="s" open={open} role="alertdialog" label={RESET.title} onCancel={close} className="sh-dialog">
      <h2>{RESET.title}</h2>
      <p>{RESET.body}</p>
      <ActionRow>
        <Button kind="secondary" onClick={close}>{RESET.cancel}</Button>
        <Button kind="danger" onClick={resetEverything}>{RESET.go}</Button>
      </ActionRow>
    </Dialog>
  );
}

export function Sheets() {
  const talk = useTalkOn();
  return (
    <>
      {/* (the compare switch under the top bar stands where it did, beside the sheets: a comparison is pinned by a tap, which reads this chunk in at once, so its door is never shut) */}
      <CompareBanner />
      {/* every panel stands inside #app, where the lifted 2D sheets reach it (InApp.tsx): the panel shell places it (surface/Panel.tsx), menus and dialogs stand over it */}
      <InApp>
        {!talk && <ActionCard />}
        {!talk && <TreatCard />}
        <DifferencesSheet />
        <WhySheet />
      </InApp>
      <SheetClip id="sheets">
        <UMenu />
        <ContextMenu />
        {!talk && <ShowMenu />}
        {!talk && <SettingsSheet place="top" />}
        <TimelineSheet />
        <SearchSheet />
        <HelpMenu />
        <Guide />
        <PageDialog />
      </SheetClip>
      <ResetDialog />
      <DeckDialogs />
      <CaseOwnLine away={talk} />
      <CaseGuardDialog />
    </>
  );
}
