import { buildTimeline, timelineDurationSec, type TimedNote } from "../timeline";
import type { Note } from "../melody";
import type { Tempo } from "../encode";
import type { Timbre } from "../stations";

export interface PlaybackCallbacks {
  onNoteStart?: (index: number) => void;
  onEnd?: () => void;
}

const MASTER_GAIN = 0.7;
/** Gap left silent at the end of each note's slot, for articulation between notes. */
const NOTE_GAP_FRACTION = 0.08;
const SCHEDULE_LEAD_SEC = 0.05;

/**
 * Thin wiring around the Web Audio API: turns a note sequence into scheduled
 * oscillator voices (one of 4 timbres) plus UI-highlight timeouts that fire
 * in step with the audio. The pure math it leans on (lib/melody.ts,
 * lib/scale.ts, lib/timeline.ts) is unit tested; this class is verified by
 * manual listening, same pattern as sound-of-rain's RainEngine.
 */
export class MelodyEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private pendingTimeouts = new Set<ReturnType<typeof setTimeout>>();
  private activeSources: OscillatorNode[] = [];
  private playToken = 0;

  /** Creates (once) and returns the AudioContext + master gain. Must be called from a user gesture. */
  private ensureContext(): { ctx: AudioContext; master: GainNode } {
    if (!this.ctx || !this.master) {
      const Ctor: typeof AudioContext =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = MASTER_GAIN;
      this.master.connect(this.ctx.destination);
    }
    return { ctx: this.ctx, master: this.master };
  }

  /** Plays a full route's note sequence. Resumes/creates the AudioContext, so call only from a play-button click handler. */
  async play(notes: Note[], tempo: Tempo, timbre: Timbre, callbacks: PlaybackCallbacks = {}): Promise<void> {
    this.stop();
    const { ctx, master } = this.ensureContext();
    if (ctx.state === "suspended") await ctx.resume();

    const token = ++this.playToken;
    const timeline = buildTimeline(notes, tempo);
    const baseTime = ctx.currentTime + SCHEDULE_LEAD_SEC;

    for (const timed of timeline) {
      this.scheduleVoice(ctx, master, timbre, timed, baseTime);
      this.schedule(() => {
        if (token !== this.playToken) return;
        callbacks.onNoteStart?.(timed.index);
      }, timed.startSec * 1000 + SCHEDULE_LEAD_SEC * 1000);
    }

    const totalMs = (timelineDurationSec(timeline) + SCHEDULE_LEAD_SEC) * 1000;
    this.schedule(() => {
      if (token !== this.playToken) return;
      callbacks.onEnd?.();
    }, totalMs + 60);
  }

  /** Stops playback immediately: cancels pending highlight callbacks and silences any sounding voices. */
  stop(): void {
    this.playToken++;
    for (const id of this.pendingTimeouts) clearTimeout(id);
    this.pendingTimeouts.clear();
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        // already stopped/ended - fine to ignore
      }
    }
    this.activeSources = [];
  }

  dispose(): void {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
  }

  private schedule(fn: () => void, delayMs: number): void {
    const id = setTimeout(
      () => {
        this.pendingTimeouts.delete(id);
        fn();
      },
      Math.max(0, delayMs),
    );
    this.pendingTimeouts.add(id);
  }

  private scheduleVoice(ctx: AudioContext, master: GainNode, timbre: Timbre, timed: TimedNote, baseTime: number): void {
    const startTime = baseTime + timed.startSec;
    const durationSec = Math.max(0.05, timed.durationSec * (1 - NOTE_GAP_FRACTION));
    const chordAttenuation = timed.note.isChord ? 0.75 : 1;
    this.playVoice(ctx, master, timbre, timed.note.frequency, startTime, durationSec, chordAttenuation);
    if (timed.note.isChord && timed.note.chordFrequency) {
      this.playVoice(ctx, master, timbre, timed.note.chordFrequency, startTime, durationSec, 0.5);
    }
  }

  private playVoice(
    ctx: AudioContext,
    master: GainNode,
    timbre: Timbre,
    frequency: number,
    startTime: number,
    durationSec: number,
    velocity: number,
  ): void {
    switch (timbre) {
      case "pluck":
        this.playPluck(ctx, master, frequency, startTime, durationSec, velocity);
        return;
      case "marimba":
        this.playMarimba(ctx, master, frequency, startTime, durationSec, velocity);
        return;
      case "bell":
        this.playBell(ctx, master, frequency, startTime, durationSec, velocity);
        return;
      case "pad":
        this.playPad(ctx, master, frequency, startTime, durationSec, velocity);
        return;
    }
  }

  private trackOscillator(osc: OscillatorNode): void {
    this.activeSources.push(osc);
  }

  // --- timbres -------------------------------------------------------

  /** Bright, fast-decaying triangle wave with a falling lowpass sweep — a plucked-string feel. */
  private playPluck(ctx: AudioContext, master: GainNode, freq: number, t0: number, dur: number, velocity: number): void {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 6, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.2, 200), t0 + dur);
    filter.Q.value = 0.8;

    const envelope = ctx.createGain();
    const peak = 0.5 * velocity;
    envelope.gain.setValueAtTime(0, t0);
    envelope.gain.linearRampToValueAtTime(peak, t0 + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    this.trackOscillator(osc);
  }

  /** Sine fundamental + short quiet overtone attack — a woody mallet knock. */
  private playMarimba(ctx: AudioContext, master: GainNode, freq: number, t0: number, dur: number, velocity: number): void {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    const overtone = ctx.createOscillator();
    overtone.type = "sine";
    overtone.frequency.value = freq * 4;

    const envelope = ctx.createGain();
    const peak = 0.55 * velocity;
    envelope.gain.setValueAtTime(0, t0);
    envelope.gain.linearRampToValueAtTime(peak, t0 + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, 0.55));

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18 * velocity, t0);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);

    osc.connect(envelope);
    envelope.connect(master);
    overtone.connect(overtoneGain);
    overtoneGain.connect(master);

    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    overtone.start(t0);
    overtone.stop(t0 + 0.1);
    this.trackOscillator(osc);
    this.trackOscillator(overtone);
  }

  /** Fundamental + two inharmonic partials with a long decay — a bell shimmer. */
  private playBell(ctx: AudioContext, master: GainNode, freq: number, t0: number, dur: number, velocity: number): void {
    const partials: Array<[number, number]> = [
      [1, 0.5],
      [2.4, 0.22],
      [3.76, 0.12],
    ];
    const tail = Math.max(dur, 0.9);
    for (const [ratio, gainMul] of partials) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * ratio;

      const envelope = ctx.createGain();
      const peak = gainMul * velocity;
      envelope.gain.setValueAtTime(0, t0);
      envelope.gain.linearRampToValueAtTime(peak, t0 + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + tail);

      osc.connect(envelope);
      envelope.connect(master);
      osc.start(t0);
      osc.stop(t0 + tail + 0.05);
      this.trackOscillator(osc);
    }
  }

  /** Sawtooth through a lowpass with a slow attack/release — a soft sustained pad. */
  private playPad(ctx: AudioContext, master: GainNode, freq: number, t0: number, dur: number, velocity: number): void {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq * 3;
    filter.Q.value = 0.5;

    const envelope = ctx.createGain();
    const peak = 0.32 * velocity;
    const attack = Math.min(0.25, dur * 0.4);
    const release = Math.min(0.3, dur * 0.4);
    envelope.gain.setValueAtTime(0, t0);
    envelope.gain.linearRampToValueAtTime(peak, t0 + attack);
    envelope.gain.setValueAtTime(peak, Math.max(t0 + attack, t0 + dur - release));
    envelope.gain.linearRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    this.trackOscillator(osc);
  }
}
