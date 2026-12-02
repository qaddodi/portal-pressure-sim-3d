// Turns the shelved Cards back on for a test of the widget cards themselves (owner, 1 Dec 2026, 7:44 PM ET: "let's switch off for now and delete later"). Imported FIRST, before anything that
// reads the widget store, so the store starts as it does for someone who turned Settings › Diagnostics › Cards on. The app's own default (off) is tests/cards-shelved.test.ts's.
import { useSettings } from '../src/state/settings.ts';

useSettings.setState({ showCards: true });
