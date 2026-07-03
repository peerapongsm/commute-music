"use client";

import { useEffect, useRef, useState } from "react";
import { MelodyEngine } from "@/lib/audio/synth";
import { routeToNotes } from "@/lib/melody";
import { encodeRoute, decodeRoute, type Tempo } from "@/lib/encode";
import { getLines, getLineById, getStationsBetween } from "@/lib/stations";
import LineDiagram from "./LineDiagram";
import PlaybackControls from "./PlaybackControls";

const LINES = getLines();

/** Lightens a "#rrggbb" line color toward white, for soft background tints. */
function lightenHex(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  const value = parseInt(clean, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function randomStationPair(stationCount: number): [number, number] {
  const a = Math.floor(Math.random() * stationCount);
  let b = Math.floor(Math.random() * stationCount);
  if (stationCount > 1 && b === a) b = (b + 1 + Math.floor(Math.random() * (stationCount - 1))) % stationCount;
  return [a, b];
}

export default function CommuteMusicApp() {
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [tempo, setTempo] = useState<Tempo>(2);
  const [playing, setPlaying] = useState(false);
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied">("idle");

  const engineRef = useRef<MelodyEngine | null>(null);
  if (!engineRef.current) engineRef.current = new MelodyEngine();

  // restore a shared route from the URL hash on first load
  useEffect(() => {
    const decoded = decodeRoute(window.location.hash);
    if (!decoded) return;
    const line = getLineById(decoded.lineId);
    if (!line) return;
    if (!getStationsBetween(line, decoded.fromStationId, decoded.toStationId)) return;
    setSelectedLineId(decoded.lineId);
    setFromId(decoded.fromStationId);
    setToId(decoded.toStationId);
    setTempo(decoded.tempo);
  }, []);

  useEffect(() => {
    return () => engineRef.current?.dispose();
  }, []);

  const selectedLine = selectedLineId ? getLineById(selectedLineId) : undefined;
  const route = selectedLine && fromId && toId ? getStationsBetween(selectedLine, fromId, toId) : null;
  const canPlay = !!route;

  // header band + soft accents follow the selected line's color; reset to
  // the neutral default when there's no line selected or on unmount.
  useEffect(() => {
    const root = document.documentElement;
    if (selectedLine) {
      root.style.setProperty("--line-color", selectedLine.color);
      root.style.setProperty("--line-color-soft", lightenHex(selectedLine.color, 0.85));
    } else {
      root.style.removeProperty("--line-color");
      root.style.removeProperty("--line-color-soft");
    }
  }, [selectedLine]);

  useEffect(() => {
    return () => {
      document.documentElement.style.removeProperty("--line-color");
      document.documentElement.style.removeProperty("--line-color-soft");
    };
  }, []);

  function stopPlayback() {
    engineRef.current?.stop();
    setPlaying(false);
    setActiveStationId(null);
  }

  function handleSelectLine(lineId: string) {
    stopPlayback();
    setSelectedLineId(lineId);
    setFromId(null);
    setToId(null);
  }

  function handleChangeLine() {
    stopPlayback();
    setSelectedLineId(null);
    setFromId(null);
    setToId(null);
  }

  function handleTapStation(stationId: string) {
    stopPlayback();
    if (!fromId) {
      setFromId(stationId);
      return;
    }
    if (!toId) {
      setToId(stationId);
      return;
    }
    setFromId(stationId);
    setToId(null);
  }

  function handleRandomRoute() {
    stopPlayback();
    const line = LINES[Math.floor(Math.random() * LINES.length)];
    const [a, b] = randomStationPair(line.stations.length);
    setSelectedLineId(line.id);
    setFromId(line.stations[a].id);
    setToId(line.stations[b].id);
  }

  async function handleTogglePlay() {
    if (playing) {
      stopPlayback();
      return;
    }
    if (!selectedLine || !route) return;
    const notes = routeToNotes(route);
    setPlaying(true);
    await engineRef.current!.play(notes, tempo, selectedLine.timbre, {
      onNoteStart: (index) => setActiveStationId(route[index].id),
      onEnd: () => {
        setPlaying(false);
        setActiveStationId(null);
      },
    });
  }

  async function handleShare() {
    if (!selectedLineId || !fromId || !toId) return;
    const hash = encodeRoute({ lineId: selectedLineId, fromStationId: fromId, toStationId: toId, tempo });
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("คัดลอกลิงก์นี้ไปแชร์ได้เลย:", url);
      return;
    }
    setShareStatus("copied");
    setTimeout(() => setShareStatus("idle"), 2000);
  }

  const stepLabel = !selectedLine
    ? "1. เลือกสายรถไฟฟ้า"
    : !fromId
      ? "2. แตะสถานีต้นทาง"
      : !toId
        ? "3. แตะสถานีปลายทาง"
        : "4. กดเล่น หรือแตะสถานีอื่นเพื่อเริ่มเส้นทางใหม่";

  return (
    <div className="commute-app">
      <p className="step-label">{stepLabel}</p>

      {!selectedLine && (
        <div className="line-picker" role="group" aria-label="เลือกสายรถไฟฟ้า">
          {LINES.map((line) => (
            <button
              key={line.id}
              type="button"
              className="line-picker-btn"
              style={{ backgroundColor: line.color }}
              onClick={() => handleSelectLine(line.id)}
            >
              {line.shortName}
            </button>
          ))}
        </div>
      )}

      <div className="commute-layout">
        {selectedLine && (
          <div className="diagram-column">
            <div className="nav-buttons">
              <button type="button" className="btn btn-outline" onClick={handleChangeLine}>
                ← เปลี่ยนสาย ({selectedLine.shortName})
              </button>
            </div>

            <div className="line-diagram-scroll">
              <LineDiagram
                line={selectedLine}
                fromId={fromId}
                toId={toId}
                activeStationId={activeStationId}
                onTapStation={handleTapStation}
              />
            </div>
          </div>
        )}

        <div className="controls-column">
          <PlaybackControls
            canPlay={canPlay}
            playing={playing}
            onTogglePlay={handleTogglePlay}
            tempo={tempo}
            onTempoChange={setTempo}
            onShare={handleShare}
            onRandom={handleRandomRoute}
            shareStatus={shareStatus}
            ticket={
              selectedLine && route
                ? {
                    lineShortName: selectedLine.shortName,
                    lineColor: selectedLine.color,
                    fromName: route[0].name,
                    toName: route[route.length - 1].name,
                  }
                : null
            }
          />
        </div>
      </div>
    </div>
  );
}
