import { describe, it, expect } from "vitest";
import { degreeToMidi, midiToFrequency, PENTATONIC_INTERVALS, ROOT_MIDI, MIN_OCTAVE, MAX_OCTAVE } from "./scale";

describe("degreeToMidi", () => {
  it("returns the root note at degree 0, octave 0", () => {
    expect(degreeToMidi(0, 0)).toBe(ROOT_MIDI);
  });

  it("wraps degrees larger than the scale length", () => {
    const length = PENTATONIC_INTERVALS.length;
    expect(degreeToMidi(length, 0)).toBe(degreeToMidi(0, 0));
    expect(degreeToMidi(length + 2, 0)).toBe(degreeToMidi(2, 0));
  });

  it("wraps negative degrees", () => {
    expect(degreeToMidi(-1, 0)).toBe(degreeToMidi(PENTATONIC_INTERVALS.length - 1, 0));
  });

  it("shifts by a full octave (12 semitones) per octave offset", () => {
    expect(degreeToMidi(0, 1)).toBe(degreeToMidi(0, 0) + 12);
    expect(degreeToMidi(0, -1)).toBe(degreeToMidi(0, 0) - 12);
  });

  it("stays within a sane MIDI range across the supported octave span", () => {
    for (let octave = MIN_OCTAVE; octave <= MAX_OCTAVE; octave++) {
      for (let degree = 0; degree < PENTATONIC_INTERVALS.length; degree++) {
        const midi = degreeToMidi(degree, octave);
        expect(midi).toBeGreaterThanOrEqual(0);
        expect(midi).toBeLessThanOrEqual(127);
      }
    }
  });
});

describe("midiToFrequency", () => {
  it("returns 440 for MIDI 69 (A4)", () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5);
  });

  it("doubles frequency every 12 semitones", () => {
    expect(midiToFrequency(81)).toBeCloseTo(880, 5);
    expect(midiToFrequency(57)).toBeCloseTo(220, 5);
  });
});
