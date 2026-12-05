// A row of the menu (UMenu.tsx `um-t`): the menu has its rows in. The one selector every capture waits on for the main menu
// (the stress capture, the promotion pictures, the daily picture check), re-exported by audit/capture-settle.ts.
// `.menu-group, .menu-item` are the Settings and Help menus' rows (shell/Menu.tsx), never in the main menu, so every wait for the main menu ran to its limit
// (tests/capture-menu-rows.test.ts). Pure, so a node test reads it.
export const MENU_ROWS = '.um-t';
