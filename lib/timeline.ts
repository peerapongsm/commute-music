import type { Note } from "./melody";
import type { Tempo } from "./encode";

/** Seconds per beat at each of the 3 tempo steps (slower -> faster). */
export const TEMPO_SECONDS_PER_BEAT: Record<Tempo, number> = {
  1: 0.55,
  2: 0.35,
  3: 0.2,
};

export interface TimedNote {
  note: Note;
  /** Index of this note within the route (for UI highlighting). */
  index: number;
  /** Seconds from playback start until this note begins. */
  startSec: number;
  /** Seconds this note lasts. */
  durationSec: number;
}

/**
 * Lays a note sequence out on a timeline: pure arithmetic, no AudioContext
 * involved, so it's fully unit-testable. Each note starts right after the
 * previous one ends (durationBeats * seconds-per-beat at the given tempo).
 */
export function buildTimeline(notes: Note[], tempo: Tempo): TimedNote[] {
  const secondsPerBeat = TEMPO_SECONDS_PER_BEAT[tempo];
  let cursor = 0;
  return notes.map((note, index) => {
    const durationSec = note.durationBeats * secondsPerBeat;
    const timed: TimedNote = { note, index, startSec: cursor, durationSec };
    cursor += durationSec;
    return timed;
  });
}

/** Total duration in seconds of a built timeline. */
export function timelineDurationSec(timeline: TimedNote[]): number {
  if (timeline.length === 0) return 0;
  const last = timeline[timeline.length - 1];
  return last.startSec + last.durationSec;
}
