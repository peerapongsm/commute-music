export type Tempo = 1 | 2 | 3;

export interface RouteState {
  lineId: string;
  fromStationId: string;
  toStationId: string;
  tempo: Tempo;
}

const DEFAULT_TEMPO: Tempo = 2;

function isTempo(value: string | null): value is `${Tempo}` {
  return value === "1" || value === "2" || value === "3";
}

/** Encodes a route into a URL hash fragment's query string (no leading "#"). */
export function encodeRoute(route: RouteState): string {
  const params = new URLSearchParams();
  params.set("line", route.lineId);
  params.set("from", route.fromStationId);
  params.set("to", route.toStationId);
  params.set("tempo", String(route.tempo));
  return params.toString();
}

/**
 * Decodes a URL hash fragment (with or without a leading "#") back into a
 * route. Returns null when required fields are missing; an invalid/missing
 * tempo silently falls back to the default rather than failing the whole
 * decode, since tempo is cosmetic and the hash may be hand-edited or stale.
 */
export function decodeRoute(hash: string): RouteState | null {
  const cleaned = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!cleaned) return null;

  const params = new URLSearchParams(cleaned);
  const lineId = params.get("line");
  const fromStationId = params.get("from");
  const toStationId = params.get("to");
  if (!lineId || !fromStationId || !toStationId) return null;

  const tempoRaw = params.get("tempo");
  const tempo: Tempo = isTempo(tempoRaw) ? (Number(tempoRaw) as Tempo) : DEFAULT_TEMPO;

  return { lineId, fromStationId, toStationId, tempo };
}
