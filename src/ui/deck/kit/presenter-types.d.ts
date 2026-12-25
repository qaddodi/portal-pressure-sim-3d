// Shapes of presenter-view.js (types only).

/** A message off the channel: anything another tab may have sent, so every field is checked before it is used. */
export interface Msg {
  v?: unknown; sid?: unknown; t?: unknown; c?: unknown; i?: unknown; k?: unknown; code?: unknown; shift?: unknown; beat?: unknown; beats?: unknown; talk0?: unknown;
  deck?: { title?: unknown; n?: unknown; minutes?: unknown }; cur?: { title?: unknown; say?: unknown; ask?: unknown }; next?: { title?: unknown } | null;
}
/** A checked command from the notes window. */
export interface Command { c: string; i?: number; k?: string; code?: string; shift?: boolean }
/** A slide as the notes window reads it. */
export interface NotesSlide { kicker?: string; title?: string; line?: string; say?: string; notes?: string; ask?: string | (string | undefined)[] | null; do?: string; sources?: string; askLabel?: string }
