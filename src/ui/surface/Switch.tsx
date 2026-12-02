// The one switch (UI production audit, 2 Dec 2026, cause 1; owner: "I agree with everything"). Show's switch was 38 x 22, Settings' 28 x 16, Treat's 34 x 20, Abdomen's
// diuretics 38 x 22 and its albumin 30 x 18 and 26 x 16, each with its own rules, thumb and ease. Every on/off mark in the app is this: one track, one thumb, one ease, one
// forced-colours answer (surface/switch.css). It is drawn, never pressed: the control it sits in is the button with role="switch" and aria-checked (a Row with a switch end,
// a card's toggle row). Two sizes only: `m` in menus and rows, `s` inside a card row that keeps an 18 px line. tests/surface-switch.test.ts.
import './switch.css';

export function Switch({ on, size = 'm', className }: { on: boolean; size?: 'm' | 's'; className?: string }) {
  return <span className={className ? `sw ${className}` : 'sw'} data-on={on ? 'true' : 'false'} data-size={size} aria-hidden="true" />;
}
