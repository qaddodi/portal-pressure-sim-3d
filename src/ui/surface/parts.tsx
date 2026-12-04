// The parts every surface shell shares (menu unification: reports/menu-unification.md 3.2): one close button and one grab bar, so a menu, a panel and a dialog close and
// are pulled by the same control on every device. The X shows everywhere (owner, 27 Nov, section 6 question 2): a pull is an extra, never the only way to close.
import { forwardRef, type CSSProperties, type InputHTMLAttributes } from 'react';
import { Button } from './Button.tsx';
import './button.css';   // (the field's look lives with the buttons' so the first load parses no file more)

/** The one close button: the icon Button, so it is --hit on every device (36 px with a mouse, 44 visible on touch; 3 Dec 2026 review 06 B-02 to B-04: it had no size of its own and stood
 *  at 28 to 40 px by where it was put, 44 only by an invisible ring). `className` keeps the class a lifted 2D stylesheet places it by (`card-close`, `um-x`, `ac-x`, `pz-lens-x`), which
 *  says where it sits and never its size. */
export function CloseX({ label = 'Close', title = 'Close (Esc)', onClose, className, style }: { label?: string; title?: string; onClose(): void; className?: string; style?: CSSProperties }) {
  return <Button kind="icon" icon="close" className={`sf-x${className ? ` ${className}` : ''}`} aria-label={label} title={title} style={style} onClick={() => onClose()} />;
}

/** The one grab bar of a sheet (drawn by sheet-swipe.css; hidden where the surface floats). */
export function GrabBar() {
  return <i className="sh-grabbar" aria-hidden="true" />;
}

/** The one grab bar of a panel's sheet with its button (stage 3, Tests' onGrab for every sheet): a tap takes Half to Full and back, and Peek up to Half (sheet-stops.ts grabStep).
 *  `className` keeps the class a lifted 2D stylesheet places it by (Tests' `sheet-grab`). */
// (`bar`: draw the bar; the action card draws its own in its flow)
// (`one`: the sheet has one stop above Peek, so a tap would move nothing: the button is off, 4 Dec 2026 UI review K-11)
export function SheetGrab({ label, onGrab, className, bar = true, one = false }: { label: string; onGrab(): void; className?: string; bar?: boolean; one?: boolean }) {
  return (
    <>
      <button type="button" className={`sf-grab${className ? ` ${className}` : ''}`} aria-label={label} onClick={onGrab} disabled={one} />
      {bar && <GrabBar />}
    </>
  );
}

// The one text field, here with the other shared parts so the first load parses no file more (controls audit, 2 Dec 2026).
// Before it the app had four: the palette's `.pal-input`, the menu's `.um-q`, the dialog's `.sh-field input` and the link box, each with its own
// size (14 and 16 px type, 34 and 44 px boxes), its own placeholder colour and its own list of attributes (autocomplete, spellcheck, the search clear mark), so a field added in one place was
// typed into differently in another. Here the field is one element with one set of attributes and one look: 16 px type (a phone does not zoom the page to a smaller one), the ink for the text,
// the quiet ink for the placeholder, ellipsis for a long line, no browser clear mark.
//   bare   the field inside a box someone else draws (the palette's head, the menu's search row): transparent, it fills the room it is given
//   boxed  a field of its own (a dialog's question, the link): --hit tall, the card's radius, a hairline, focus in the accent
// Keys, selection and the touch rules are the gesture table's (surface/gesture.ts TYPES): this file holds none.
export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** The field's name for a screen reader (a boxed field's own label sits above it, and is its `<label>`). */
  'aria-label'?: string;
  type?: 'text' | 'search';
  variant?: 'bare' | 'boxed';
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ variant = 'bare', type = 'text', className, ...rest }, ref) {
  return (
    <input ref={ref} type={type} className={`${variant === 'boxed' ? 'ui-field ui-field-boxed' : 'ui-field ui-field-bare'}${className ? ` ${className}` : ''}`}
      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} {...rest} />
  );
});
