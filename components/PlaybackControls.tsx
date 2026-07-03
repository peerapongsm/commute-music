"use client";

import type { Tempo } from "@/lib/encode";

const TEMPO_LABELS: Record<Tempo, string> = {
  1: "ช้า",
  2: "ปกติ",
  3: "เร็ว",
};

interface PlaybackControlsProps {
  canPlay: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  tempo: Tempo;
  onTempoChange: (tempo: Tempo) => void;
  onShare: () => void;
  onRandom: () => void;
  shareStatus: "idle" | "copied";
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

      <div className="toggle-row">
        <button type="button" className="toggle-btn" onClick={onRandom}>
          🎲 สุ่มเส้นทาง
        </button>
        <button type="button" className="toggle-btn" onClick={onShare} disabled={!canPlay}>
          {shareStatus === "copied" ? "คัดลอกแล้ว!" : "🔗 แชร์"}
        </button>
      </div>
    </div>
  );
}
