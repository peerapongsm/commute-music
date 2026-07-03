import { degreeToMidi, midiToFrequency, PENTATONIC_INTERVALS, OCTAVE_SPAN, MIN_OCTAVE } from "./scale";
import type { Station } from "./stations";

/** Station names with a codepoint length at or below this are "short" (shorter note). */
const SHORT_NAME_THRESHOLD = 8;

const SHORT_DURATION_BEATS = 0.5;
const LONG_DURATION_BEATS = 1;

/** How many pentatonic degrees above the melody note the chord note sits. */
const CHORD_DEGREE_OFFSET = 2;

export interface Note {
  /** MIDI note number of the primary (melody) pitch. */
  midi: number;
  /** Frequency in Hz of the primary pitch. */
  frequency: number;
  /** Note length in beats (tempo-independent). */
  durationBeats: number;
  /** True when this station is an interchange, i.e. plays a 2-note chord. */
  isChord: boolean;
  /** MIDI note number of the second chord pitch, only set when isChord. */
  chordMidi?: number;
  /** Frequency in Hz of the second chord pitch, only set when isChord. */
  chordFrequency?: number;
}

/**
 * Deterministic string hash (djb2 variant, unsigned 32-bit). Given the same
 * input string this always returns the same number, in this JS engine and
 * any other — no reliance on iteration order or object identity.
 */
export function hashString(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33 + input.charCodeAt(i)) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Maps a station to a deterministic musical note: the (NFC-normalized)
 * station name hashes into a pentatonic scale degree + octave, its
 * codepoint length picks a short/long duration, and interchange stations
 * get a second chord pitch a third above the melody note.
 */
export function stationToNote(station: Station): Note {
  const normalized = station.name.normalize("NFC");
  const degreeHash = hashString(normalized);
  const octaveHash = hashString(`${normalized}::octave`);

  const degree = degreeHash % PENTATONIC_INTERVALS.length;
  const octave = MIN_OCTAVE + (octaveHash % OCTAVE_SPAN);

  const midi = degreeToMidi(degree, octave);
  const nameLength = Array.from(normalized).length;
  const durationBeats = nameLength <= SHORT_NAME_THRESHOLD ? SHORT_DURATION_BEATS : LONG_DURATION_BEATS;
  const isChord = (station.interchange?.length ?? 0) > 0;

  const note: Note = {
    midi,
    frequency: midiToFrequency(midi),
    durationBeats,
    isChord,
  };

  if (isChord) {
    const chordMidi = degreeToMidi(degree + CHORD_DEGREE_OFFSET, octave);
    note.chordMidi = chordMidi;
    note.chordFrequency = midiToFrequency(chordMidi);
  }

  return note;
}

/** Maps an ordered list of stations (a route) to its note sequence. */
export function routeToNotes(stations: Station[]): Note[] {
  return stations.map(stationToNote);
}
