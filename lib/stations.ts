import linesData from "@/data/lines.json";

export type Timbre = "pluck" | "marimba" | "bell" | "pad";

export interface Station {
  id: string;
  name: string;
  /** Ids of the corresponding station(s) on other lines, if this is an interchange. */
  interchange?: string[];
}

export interface TransitLine {
  id: string;
  name: string;
  shortName: string;
  color: string;
  timbre: Timbre;
  stations: Station[];
}

interface LinesFile {
  lines: TransitLine[];
}

const data = linesData as LinesFile;

/** All transit lines bundled with the app, in source-file order. */
export function getLines(): TransitLine[] {
  return data.lines;
}

export function getLineById(lineId: string): TransitLine | undefined {
  return getLines().find((line) => line.id === lineId);
}

export function getStationById(stationId: string): Station | undefined {
  for (const line of getLines()) {
    const station = line.stations.find((s) => s.id === stationId);
    if (station) return station;
  }
  return undefined;
}

/**
 * Returns the stations between `fromId` and `toId` (inclusive) on `line`, in
 * travel order — reversed automatically if `toId` comes before `fromId` in
 * the line's station list. Returns null if either id isn't on this line.
 */
export function getStationsBetween(line: TransitLine, fromId: string, toId: string): Station[] | null {
  const fromIndex = line.stations.findIndex((s) => s.id === fromId);
  const toIndex = line.stations.findIndex((s) => s.id === toId);
  if (fromIndex === -1 || toIndex === -1) return null;
  const [start, end] = fromIndex <= toIndex ? [fromIndex, toIndex] : [toIndex, fromIndex];
  const slice = line.stations.slice(start, end + 1);
  return fromIndex <= toIndex ? slice : slice.reverse();
}

/**
 * Validates the bundled station data set. Returns a list of human-readable
 * problems; an empty array means the data set is internally consistent.
 * Checks: every station id is globally unique, every line has at least 8
 * stations, and every interchange reference points at a real station id on
 * a *different* line and is reciprocated on the other end.
 */
export function validateLines(lines: TransitLine[]): string[] {
  const errors: string[] = [];
  const lineIds = new Set<string>();
  const stationLineOf = new Map<string, string>();
  const stationById = new Map<string, Station>();

  for (const line of lines) {
    if (lineIds.has(line.id)) errors.push(`duplicate line id: ${line.id}`);
    lineIds.add(line.id);

    if (line.stations.length < 8) {
      errors.push(`line "${line.id}" has fewer than 8 stations (${line.stations.length})`);
    }

    for (const station of line.stations) {
      if (stationLineOf.has(station.id)) {
        errors.push(`duplicate station id: ${station.id}`);
      }
      stationLineOf.set(station.id, line.id);
      stationById.set(station.id, station);
    }
  }

  for (const line of lines) {
    for (const station of line.stations) {
      for (const ref of station.interchange ?? []) {
        const refLine = stationLineOf.get(ref);
        if (!refLine) {
          errors.push(`invalid interchange ref "${ref}" on station "${station.id}"`);
          continue;
        }
        if (refLine === line.id) {
          errors.push(`interchange ref "${ref}" on station "${station.id}" points at its own line`);
        }
        const target = stationById.get(ref);
        if (target && !(target.interchange ?? []).includes(station.id)) {
          errors.push(`interchange ref "${ref}" on station "${station.id}" is not reciprocated`);
        }
      }
    }
  }

  return errors;
}
