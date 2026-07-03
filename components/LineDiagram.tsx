"use client";

import type { TransitLine } from "@/lib/stations";
import { getStationsBetween } from "@/lib/stations";

interface LineDiagramProps {
  line: TransitLine;
  fromId: string | null;
  toId: string | null;
  activeStationId: string | null;
  onTapStation: (stationId: string) => void;
}

const ROW_HEIGHT = 58;
const TOP_PADDING = 30;
const DIAGRAM_WIDTH = 280;
const TRACK_X = 46;
const WOBBLE = 8;
const NODE_RADIUS = 11;
const INTERCHANGE_RADIUS = 15;

/** Small deterministic left-right wobble so the track reads as hand-sketched, not a ruler-straight computer line. */
function wobbleX(index: number): number {
  return TRACK_X + Math.sin(index * 0.85) * WOBBLE;
}

export default function LineDiagram({ line, fromId, toId, activeStationId, onTapStation }: LineDiagramProps) {
  const height = TOP_PADDING * 2 + (line.stations.length - 1) * ROW_HEIGHT;
  const width = DIAGRAM_WIDTH;

  const routeIds = new Set<string>(
    fromId && toId
      ? (getStationsBetween(line, fromId, toId) ?? []).map((s) => s.id)
      : fromId
        ? [fromId]
        : [],
  );

  const points = line.stations.map((_, i) => ({ x: wobbleX(i), y: TOP_PADDING + i * ROW_HEIGHT }));
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div className="line-diagram" style={{ height, width }}>
      <svg
        className="line-diagram-svg"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        aria-hidden="true"
      >
        <path d={pathD} stroke={line.color} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.35} />
        {fromId && toId && (
          <path
            d={line.stations
              .map((s, i) => (routeIds.has(s.id) ? points[i] : null))
              .filter((p): p is { x: number; y: number } => p !== null)
              .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
              .join(" ")}
            stroke={line.color}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
        )}
        {line.stations.map((station, i) => {
          const isInterchange = (station.interchange?.length ?? 0) > 0;
          const r = isInterchange ? INTERCHANGE_RADIUS : NODE_RADIUS;
          const isActive = activeStationId === station.id;
          return (
            <circle
              key={station.id}
              cx={points[i].x}
              cy={points[i].y}
              r={isActive ? r + 4 : r}
              fill={routeIds.has(station.id) ? line.color : "#131b30"}
              stroke={line.color}
              strokeWidth={isInterchange ? 3 : 2}
              className={isActive ? "station-dot station-dot-active" : "station-dot"}
            />
          );
        })}
      </svg>

      <div className="line-diagram-buttons" style={{ height, width }}>
        {line.stations.map((station, i) => {
          const isFrom = station.id === fromId;
          const isTo = station.id === toId;
          const isActive = activeStationId === station.id;
          const isInterchange = (station.interchange?.length ?? 0) > 0;
          const left = points[i].x - 18;
          const maxWidth = width - left - 6;
          return (
            <button
              key={station.id}
              type="button"
              className={`station-btn${isFrom || isTo ? " station-btn-selected" : ""}${isActive ? " station-btn-active" : ""}`}
              style={{ top: points[i].y, left, maxWidth }}
              onClick={() => onTapStation(station.id)}
              aria-pressed={isFrom || isTo}
            >
              <span className="station-btn-label">
                {station.name}
                {isInterchange && <span className="station-btn-interchange-mark"> ⇄</span>}
                {isFrom && !isTo && <span className="station-btn-tag"> (ต้นทาง)</span>}
                {isTo && <span className="station-btn-tag"> (ปลายทาง)</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
