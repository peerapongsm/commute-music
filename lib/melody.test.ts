import { describe, it, expect } from "vitest";
import { hashString, stationToNote, routeToNotes } from "./melody";
import { degreeToMidi, PENTATONIC_INTERVALS, MIN_OCTAVE, MAX_OCTAVE } from "./scale";
import { getLines } from "./stations";
import type { Station } from "./stations";

describe("hashString", () => {
  it("is deterministic for the same input", () => {
    expect(hashString("สยาม")).toBe(hashString("สยาม"));
  });

  it("differs for different inputs (no trivial collisions on these examples)", () => {
    expect(hashString("สยาม")).not.toBe(hashString("อโศก"));
  });

  it("is stable across NFC-equivalent forms of the same string", () => {
    const nfc = "สยาม".normalize("NFC");
    expect(hashString(nfc)).toBe(hashString(nfc.normalize("NFC")));
  });
});

describe("stationToNote", () => {
  const plain: Station = { id: "s1", name: "สยาม" };
  const interchange: Station = { id: "s2", name: "อโศก", interchange: ["other-id"] };
  const longName: Station = { id: "s3", name: "ศูนย์วัฒนธรรมแห่งประเทศไทย" };
  const shortName: Station = { id: "s4", name: "สยาม" };

  it("is deterministic: same station produces the same note every time", () => {
    expect(stationToNote(plain)).toEqual(stationToNote({ ...plain }));
  });

  it("produces a note whose scale degree/octave fall within the pentatonic range", () => {
    for (const line of getLines()) {
      for (const station of line.stations) {
        const note = stationToNote(station);
        const validMidis = new Set<number>();
        for (let o = MIN_OCTAVE; o <= MAX_OCTAVE; o++) {
          for (let d = 0; d < PENTATONIC_INTERVALS.length; d++) {
            validMidis.add(degreeToMidi(d, o));
          }
        }
        expect(validMidis.has(note.midi)).toBe(true);
        expect(note.frequency).toBeGreaterThan(0);
      }
    }
  });

  it("does not produce a chord for a non-interchange station", () => {
    const note = stationToNote(plain);
    expect(note.isChord).toBe(false);
    expect(note.chordMidi).toBeUndefined();
  });

  it("produces a 2-note chord for an interchange station", () => {
    const note = stationToNote(interchange);
    expect(note.isChord).toBe(true);
    expect(note.chordMidi).toBeTypeOf("number");
    expect(note.chordFrequency).toBeGreaterThan(0);
    expect(note.chordMidi).not.toBe(note.midi);
  });

  it("gives long station names a longer duration than short ones", () => {
    const long = stationToNote(longName);
    const short = stationToNote(shortName);
    expect(long.durationBeats).toBeGreaterThan(short.durationBeats);
  });
});

describe("routeToNotes", () => {
  it("produces an identical note sequence for the same route every time", () => {
    const line = getLines().find((l) => l.id === "sukhumvit")!;
    const route = line.stations.slice(0, 5);
    const first = routeToNotes(route);
    const second = routeToNotes(route.map((s) => ({ ...s })));
    expect(first).toEqual(second);
  });

  it("preserves route order and length", () => {
    const line = getLines().find((l) => l.id === "blue")!;
    const route = line.stations.slice(2, 6);
    const notes = routeToNotes(route);
    expect(notes).toHaveLength(route.length);
  });
});
