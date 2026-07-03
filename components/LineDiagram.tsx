"use client";

import { useEffect, useRef, useState } from "react";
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
const WOBBLE = 5;
const NODE_RADIUS = 11;
const INTERCHANGE_RADIUS = 14;
const TRACK_WIDTH = 10;
const CASING_WIDTH = 13;
const PARTICLE_LIFETIME_MS = 900;

interface Particle {
  key: string;
  x: number;
  y: number;
  color: string;
  big: boolean;
}

/** Small deterministic left-right wobble so the track reads as hand-sketched, not a ruler-straight computer line. */
function wobbleX(index: number): number {
  return TRACK_X + Math.sin(index * 0.85) * WOBBLE;
}

export default function LineDiagram({ line, fromId, toId, activeStationId, onTapStation }: LineDiagramProps) {
  const height = TOP_PADDING * 2 + (line.stations.length - 1) * ROW_HEIGHT;
  const width = DIAGRAM_WIDTH;

  const [particles, setParticles] = useState<Particle[]>([]);
  const prevActiveRef = useRef<string | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (!activeStationId || activeStationId === prevActiveRef.current) {
      prevActiveRef.current = activeStationId;
      return;
    }
    prevActiveRef.current = activeStationId;
    if (reducedMotionRef.current) return;

    const index = line.stations.findIndex((s) => s.id === activeStationId);
    if (index === -1) return;
    const station = line.stations[index];
    const key = `${activeStationId}-${Date.now()}`;
    const particle: Particle = {
      key,
      x: wobbleX(index),
      y: TOP_PADDING + index * ROW_HEIGHT,
      color: line.color,
      big: (station.interchange?.length ?? 0) > 0,
    };
    setParticles((prev) => [...prev, particle]);
    const timer = setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.key !== key));
    }, PARTICLE_LIFETIME_MS);
    return () => clearTimeout(timer);
  }, [activeStationId, line]);

  const routeIds = new Set<string>(
    fromId && toId
      ? (getStationsBetween(line, fromId, toId) ?? []).map((s) => s.id)
      : fromId
        ? [fromId]
        : [],
  );

  const points = line.stations.map((_, i) => ({ x: wobbleX(i), y: TOP_PADDING + i * ROW_HEIGHT }));
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const routePathD = line.stations
    .map((s, i) => (routeIds.has(s.id) ? points[i] : null))
    .filter((p): p is { x: number; y: number } => p !== null)
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  return (
    <div className="line-diagram" style={{ height, width }}>
      <svg
        className="line-diagram-svg"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        aria-hidden="true"
      >
        <path
          d={pathD}
          stroke="#14161c"
          strokeWidth={CASING_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d={pathD}
          stroke={line.color}
          strokeWidth={TRACK_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.3}
        />
        {fromId && toId && (
          <path
            d={routePathD}
            stroke={line.color}
            strokeWidth={TRACK_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        {line.stations.map((station, i) => {
          const isInterchange = (station.interchange?.length ?? 0) > 0;
          const onRoute = routeIds.has(station.id);
          const isActive = activeStationId === station.id;
          const bump = isActive ? 4 : 0;
          const activeClass = isActive ? " station-dot-active" : "";

          if (isInterchange) {
            const outerR = INTERCHANGE_RADIUS + 3 + bump;
            const innerR = INTERCHANGE_RADIUS + bump;
            return (
              <g key={station.id} className={`station-dot${activeClass}`}>
                <circle cx={points[i].x} cy={points[i].y} r={outerR} fill="none" stroke="#14161c" strokeWidth={onRoute ? 3 : 2} />
                <circle
                  cx={points[i].x}
                  cy={points[i].y}
                  r={innerR}
                  fill={onRoute ? line.color : "#ffffff"}
                  stroke={line.color}
                  strokeWidth={5}
                />
              </g>
            );
          }

          const r = NODE_RADIUS + bump;
          return (
            <circle
              key={station.id}
              cx={points[i].x}
              cy={points[i].y}
              r={r}
              fill={onRoute ? line.color : "#ffffff"}
              stroke={onRoute ? "#ffffff" : line.color}
              strokeWidth={2.5}
              className={`station-dot${activeClass}`}
            />
          );
        })}
      </svg>

      <div className="note-particle-layer" style={{ height, width }} aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.key}
            className={`note-particle${p.big ? " note-particle-big" : ""}`}
            style={{ left: p.x, top: p.y, backgroundColor: p.color }}
          />
        ))}
      </div>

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
