// Every word a learner can press, read from the tables that place it, so a guide or tutorial that names a control is checked against the control itself
// (3 Dec 2026: the tutorial named "More talks" and the guide "Chevrons (Blood menu)" after the app had moved both, and a check that only looked for the word
// anywhere in src/ passed). A word is added here only by being in one of these tables; a control with no table is a reason to make one, not to add it by hand.
import { UI } from '../../src/ui/strings.generated.ts';
import { barControls } from '../../src/ui/shell/features.ts';
import { SECTIONS, TABS, TEXT_SIZE_ROW } from '../../src/ui/settings/rows.ts';
import { SECTIONS as TALK_SECTIONS } from '../../src/ui/menu/library.ts';
import { BUILT_PANES, shortName } from '../../src/ui/tests/panes.ts';
import { procedures } from '../../src/ui/treat/orders.ts';
import { BT } from '../../src/ui/bigtime/words.ts';
import { ROW_LABEL } from '../../src/ui/shell/show-rows.ts';
import { CASE } from '../../src/ui/case/words.ts';
import { CM_WORDS } from '../../src/ui/shell/context-menu/model.ts';
import { HISTORIES } from '../../src/ui/histories/index.generated.ts';
import { TREAT_WORDS } from '../../src/ui/treat/treat.generated.ts';
import { cardFor } from '../../src/ui/action/cards.ts';
import { measureLabel } from '../../src/ui/tests/ir/hvpg.ts';
import { tileStatics } from '../../src/ui/tests/readouts-model.ts';
import { W as DECK } from '../../src/ui/deck/words.ts';
import { WHY } from '../../src/ui/why/model.ts';
import { WORDS as DETAILS } from '../../src/ui/action/details.generated.ts';
import { tinyName } from '../../src/ui/tests/panes.ts';

export interface Labels { all: Set<string>; byKind: Record<string, Set<string>> }

export function controlLabels(): Labels {
  const byKind: Record<string, Set<string>> = {};
  const add = (kind: string, ...words: unknown[]) => { const k = (byKind[kind] ??= new Set()); for (const w of words) if (typeof w === 'string' && w) k.add(w); };
  add('bar', ...barControls('thumb', 'phone').map((c) => c.word), ...barControls('top', 'wide').map((c) => c.word));
  add('menu', ...UI.menus.mainMenu.tabs.map((t: { label: string }) => t.label), 'Histories', ...UI.menus.mainMenu.actions);
  add('talks', ...TALK_SECTIONS.map((s) => s.label), 'Core talks');
  add('settings', ...SECTIONS.flatMap((s) => [s.title, ...s.rows.map((r) => r.row.label)]), ...TABS.map((t) => t.label), TEXT_SIZE_ROW.label, ...Object.values(TEXT_SIZE_ROW.names));
  for (const k of ['flow', 'blood', 'lobule', 'stain', 'labels', 'showMore', 'layersPhone'] as const) add('menus', ...(UI.menus[k] as unknown as { label: string; section?: string }[]).flatMap((r) => [r.label, r.section]));
  add('show', ...Object.values(ROW_LABEL));
  add('lens', ...UI.lenses.map((l: { name: string }) => l.name));
  add('views', ...UI.views.map((v: { label: string }) => v.label));
  add('patients', ...UI.presets.map((p: { label: string }) => p.label));
  add('tests', ...BUILT_PANES.map((p) => shortName(p)), ...UI.testsPanes.map((p: { name: string }) => p.name));
  add('treat', ...UI.treatTabs, ...procedures().map((p) => p.label));
  add('playbar', ...UI.playbar.menu ?? [], ...UI.playbar.controls, ...UI.playbar.jumps.map((j: { short: string }) => j.short));
  add('chart', ...Object.values(BT).filter((v) => typeof v === 'string'));
  add('case', ...Object.values(CASE).filter((v) => typeof v === 'string'));
  add('right-click', ...Object.values(CM_WORDS).filter((v) => typeof v === 'string'));
  add('histories', ...HISTORIES.map((h) => h.name));
  add('drugs', ...TREAT_WORDS.drugs.map((d: { label: string }) => d.label));
  add('card', ...(['PV_TRUNK', 'SMV'].map((id) => cardFor({ type: 'edge', id })).concat(['liver', 'varices', 'spleen'].map((id) => cardFor({ type: 'organ', id }))))
    .flatMap((c) => (c?.verbs ?? []).map((v) => ('label' in v ? v.label : ''))));
  add('ir', measureLabel(false, false), measureLabel(false, true), 'PPG by IR');
  add('readouts', ...tileStatics().flatMap((g) => g.tiles.flatMap((t) => [t.name, t.short])));
  add('narrow-tests', ...BUILT_PANES.map((p) => tinyName(p)));
  add('talk titles', ...UI.decks.flatMap((d: { title: string; short: string }) => [d.title, d.short]));
  add('scripts', ...Object.values(DECK).filter((v) => typeof v === 'string'));
  add('why', WHY.title, DETAILS.why);
  const all = new Set<string>();
  for (const s of Object.values(byKind)) for (const w of s) all.add(w);
  return { all, byKind };
}
