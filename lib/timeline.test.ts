import { describe, it, expect } from "vitest";
import { buildTimeline, timelineDurationSec, TEMPO_SECONDS_PER_BEAT } from "./timeline";
import type { Note } from "./melody";

function note(durationBeats: number): Note {
  return { midi: 60, frequency: 261.63, durationBeats, isChord: false };
}

describe("buildTimeline", () => {
  it("starts the first note at time 0", () => {
    const timeline = buildTimeline([note(1), note(1)], 2);
    expect(timeline[0].startSec).toBe(0);
  });

  it("places each note back-to-back with no gaps or overlaps", () => {
    const timeline = buildTimeline([note(1), note(0.5), note(1)], 2);
    for (let i = 1; i < timeline.length; i++) {
      expect(timeline[i].startSec).toBeCloseTo(timeline[i - 1].startSec + timeline[i - 1].durationSec, 10);
    }
  });

  it("scales durations by the tempo's seconds-per-beat", () => {
    const [timed] = buildTimeline([note(2)], 1);
    expect(timed.durationSec).toBeCloseTo(2 * TEMPO_SECONDS_PER_BEAT[1], 10);
  });

  it("a faster tempo produces a shorter total duration for the same notes", () => {
    const notes = [note(1), note(1), note(0.5)];
    const slow = timelineDurationSec(buildTimeline(notes, 1));
    const fast = timelineDurationSec(buildTimeline(notes, 3));
    expect(fast).toBeLessThan(slow);
  });

  it("preserves note order and count", () => {
    const notes = [note(1), note(0.5), note(1)];
    const timeline = buildTimeline(notes, 2);
    expect(timeline.map((t) => t.index)).toEqual([0, 1, 2]);
    expect(timeline).toHaveLength(3);
  });

  it("returns an empty timeline for an empty route", () => {
    expect(buildTimeline([], 2)).toEqual([]);
    expect(timelineDurationSec([])).toBe(0);
  });
});
