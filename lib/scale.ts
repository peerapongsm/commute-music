// A five-note "Thai-ish" pentatonic scale used to sonify station names. This
// is a playful approximation (major-pentatonic intervals, the same family of
// scale widely used to evoke a Southeast/East Asian folk melody feel) — it is
// NOT authentic Thai classical tuning, which actually uses a seven-tone
// equal-tempered system. See /method for the honest disclosure.

/** Semitone offsets from the root, one per scale degree. */
export const PENTATONIC_INTERVALS = [0, 2, 4, 7, 9] as const;

/** MIDI note number for scale degree 0, octave 0 (C4). */
export const ROOT_MIDI = 60;

/** Inclusive octave offset range a station can land in. */
export const MIN_OCTAVE = -1;
export const MAX_OCTAVE = 1;

/** Number of distinct octave offsets in [MIN_OCTAVE, MAX_OCTAVE]. */
export const OCTAVE_SPAN = MAX_OCTAVE - MIN_OCTAVE + 1;

/**
 * Maps a scale degree (any integer, wraps modulo the scale length) and an
 * octave offset to a MIDI note number.
 */
export function degreeToMidi(degree: number, octave: number): number {
  const length = PENTATONIC_INTERVALS.length;
  const normalizedDegree = ((degree % length) + length) % length;
  const semitone = PENTATONIC_INTERVALS[normalizedDegree];
  return ROOT_MIDI + semitone + octave * 12;
}

/** Converts a MIDI note number to its frequency in Hz (A4 = 440Hz = MIDI 69). */
export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}
