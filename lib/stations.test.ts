import { describe, it, expect } from "vitest";
import { getLines, getLineById, getStationById, getStationsBetween, validateLines, type TransitLine } from "./stations";

describe("bundled line data", () => {
  it("has no validation errors (unique ids, >=8 stations/line, valid+reciprocal interchanges)", () => {
    expect(validateLines(getLines())).toEqual([]);
  });

  it("includes at least the four required lines", () => {
    const ids = getLines().map((l) => l.id);
    for (const required of ["sukhumvit", "silom", "blue", "arl"]) {
      expect(ids).toContain(required);
    }
  });

  it("every line has >= 8 stations", () => {
    for (const line of getLines()) {
      expect(line.stations.length).toBeGreaterThanOrEqual(8);
    }
  });
});

describe("validateLines", () => {
  function makeLine(overrides: Partial<TransitLine> = {}): TransitLine {
    const id = overrides.id ?? "test-line";
    return {
      id,
      name: "Test",
      shortName: "T",
      color: "#000",
      timbre: "pluck",
      stations: Array.from({ length: 8 }, (_, i) => ({ id: `${id}-t-${i}`, name: `station ${i}` })),
      ...overrides,
    };
  }

  it("flags a line with fewer than 8 stations", () => {
    const line = makeLine({ stations: [{ id: "a", name: "A" }] });
    expect(validateLines([line]).some((e) => e.includes("fewer than 8"))).toBe(true);
  });

  it("flags duplicate station ids", () => {
    const line = makeLine();
    line.stations[1] = { ...line.stations[1], id: line.stations[0].id };
    expect(validateLines([line]).some((e) => e.includes("duplicate station id"))).toBe(true);
  });

  it("flags an interchange ref that doesn't exist", () => {
    const line = makeLine();
    line.stations[0] = { ...line.stations[0], interchange: ["nope"] };
    expect(validateLines([line]).some((e) => e.includes("invalid interchange ref"))).toBe(true);
  });

  it("flags a non-reciprocated interchange", () => {
    const a = makeLine({ id: "line-a" });
    const b = makeLine({ id: "line-b" });
    a.stations[0] = { ...a.stations[0], interchange: [b.stations[0].id] };
    // b's station does NOT point back at a's station
    expect(validateLines([a, b]).some((e) => e.includes("not reciprocated"))).toBe(true);
  });

  it("passes for a clean reciprocal interchange across two lines", () => {
    const a = makeLine({ id: "line-a" });
    const b = makeLine({ id: "line-b" });
    a.stations[0] = { ...a.stations[0], interchange: [b.stations[0].id] };
    b.stations[0] = { ...b.stations[0], interchange: [a.stations[0].id] };
    expect(validateLines([a, b])).toEqual([]);
  });
});

describe("getLineById / getStationById", () => {
  it("finds a known line and station", () => {
    const line = getLineById("sukhumvit");
    expect(line).toBeDefined();
    const station = getStationById("sukhumvit-siam");
    expect(station?.name).toBe("สยาม");
  });

  it("returns undefined for unknown ids", () => {
    expect(getLineById("nope")).toBeUndefined();
    expect(getStationById("nope")).toBeUndefined();
  });
});

describe("getStationsBetween", () => {
  const line = getLineById("sukhumvit")!;

  it("returns stations in forward order", () => {
    const result = getStationsBetween(line, "sukhumvit-mo-chit", "sukhumvit-ari")!;
    expect(result.map((s) => s.id)).toEqual(["sukhumvit-mo-chit", "sukhumvit-saphan-khwai", "sukhumvit-ari"]);
  });

  it("returns stations reversed when to comes before from", () => {
    const result = getStationsBetween(line, "sukhumvit-ari", "sukhumvit-mo-chit")!;
    expect(result.map((s) => s.id)).toEqual(["sukhumvit-ari", "sukhumvit-saphan-khwai", "sukhumvit-mo-chit"]);
  });

  it("returns a single station when from equals to", () => {
    const result = getStationsBetween(line, "sukhumvit-siam", "sukhumvit-siam")!;
    expect(result.map((s) => s.id)).toEqual(["sukhumvit-siam"]);
  });

  it("returns null for an id not on the line", () => {
    expect(getStationsBetween(line, "sukhumvit-mo-chit", "blue-bang-sue")).toBeNull();
  });
});
