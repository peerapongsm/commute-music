"use client";

import type { CSSProperties } from "react";
import type { Tempo } from "@/lib/encode";

const TEMPO_LABELS: Record<Tempo, string> = {
  1: "ช้า",
  2: "ปกติ",
  3: "เร็ว",
};

interface Ticket {
  lineShortName: string;
  lineColor: string;
  fromName: string;
  toName: string;
}

interface PlaybackControlsProps {
  canPlay: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  tempo: Tempo;
  onTempoChange: (tempo: Tempo) => void;
  onShare: () => void;
  onRandom: () => void;
  shareStatus: "idle" | "copied";
  ticket: Ticket | null;
}

export default function PlaybackControls({
  canPlay,
  playing,
  onTogglePlay,
  tempo,
  onTempoChange,
  onShare,
  onRandom,
  shareStatus,
  ticket,
}: PlaybackControlsProps) {
  return (
    <div className="playback-controls">
      <div className="play-button-wrap">
        <button
          type="button"
          className="play-button"
          onClick={onTogglePlay}
          disabled={!canPlay}
          aria-pressed={playing}
        >
          {playing ? "⏸" : "▶"}
        </button>
      </div>

      <div className="control-group">
        <div className="control-label">
          <span>จังหวะ</span>
        </div>
        <div className="segmented" role="group" aria-label="เลือกจังหวะเพลง">
          {([1, 2, 3] as Tempo[]).map((t) => (
            <button key={t} type="button" aria-pressed={tempo === t} onClick={() => onTempoChange(t)}>
              {TEMPO_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="toggle-btn toggle-btn-random" onClick={onRandom}>
        🎲 สุ่มเส้นทาง
      </button>

      {ticket && (
        <div className="ticket" style={{ "--ticket-color": ticket.lineColor } as CSSProperties}>
          <div className="ticket-main">
            <span className="ticket-eyebrow">ตั๋วโดยสาร</span>
            <span className="ticket-line">สาย{ticket.lineShortName}</span>
            <span className="ticket-route">
              {ticket.fromName} <span className="ticket-arrow">→</span> {ticket.toName}
            </span>
          </div>
          <div className="ticket-divider" aria-hidden="true" />
          <button type="button" className="ticket-share-btn" onClick={onShare} disabled={!canPlay}>
            {shareStatus === "copied" ? "คัดลอกแล้ว!" : "🔗 แชร์เส้นทางนี้"}
          </button>
        </div>
      )}
    </div>
  );
}
