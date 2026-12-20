"use client";

/**
 * Tactile Web Audio + Haptics feedback engine for Untangle OS.
 * Synthesizes soft, organic acoustic micro-sounds (wood, ceramic, felt, marimba)
 * with subtle per-hit pitch micro-variation and gentle mobile vibration.
 */

export type FeedbackKind =
  | "tap"
  | "toggle"
  | "check"
  | "uncheck"
  | "add"
  | "delete"
  | "celebrate"
  | "timerEnd"
  | "open";

const SOUND_STORAGE_KEY = "untangle_os_sound_v1";

let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let masterGain: GainNode | null = null;
let lastSemanticAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.value = -18;
    masterCompressor.knee.value = 18;
    masterCompressor.ratio.value = 4;
    masterCompressor.attack.value = 0.003;
    masterCompressor.release.value = 0.12;

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.85;

    masterCompressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
  }

  if (audioCtx.state !== "running") {
    void audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

/**
 * Call inside a user gesture (e.g. clicking Play) so Safari/iOS permanently
 * unlocks Web Audio for later timer-end chimes.
 */
export function unlockAudio(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state !== "running") {
    void ctx.resume().catch(() => {});
  }
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore if already unlocked or restricted
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/** Slight ±2% pitch jitter so repeated taps feel organic rather than mechanical. */
function jitter(freq: number, amount = 0.02): number {
  return freq * (1 + (Math.random() * 2 - 1) * amount);
}

function playTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    startFreq: number;
    endFreq?: number;
    duration: number;
    gain: number;
    delay?: number;
    filterFreq?: number;
  }
) {
  if (!masterCompressor) return;
  const now = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.startFreq, now);
  if (opts.endFreq && opts.endFreq !== opts.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.endFreq),
      now + opts.duration
    );
  }

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(opts.filterFreq ?? 2200, now);
  filter.Q.value = 0.7;

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(opts.gain, now + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(filter);
  filter.connect(env);
  env.connect(masterCompressor);

  osc.start(now);
  osc.stop(now + opts.duration + 0.015);
}

function triggerHaptic(kind: FeedbackKind) {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    switch (kind) {
      case "tap":
      case "open":
      case "uncheck":
        navigator.vibrate(6);
        break;
      case "toggle":
      case "add":
        navigator.vibrate(10);
        break;
      case "delete":
        navigator.vibrate(12);
        break;
      case "check":
        navigator.vibrate([10, 24, 14]);
        break;
      case "celebrate":
        navigator.vibrate([12, 28, 16, 28, 22]);
        break;
      case "timerEnd":
        navigator.vibrate([80, 120, 80, 120, 160]);
        break;
    }
  } catch {
    // Ignore unsupported or blocked vibration calls
  }
}

function emitFeedbackSound(ctx: AudioContext, kind: FeedbackKind): void {
  switch (kind) {
    case "tap":
      // Soft matte pebble / wooden key tap
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(340),
        endFreq: 150,
        duration: 0.024,
        gain: 0.042,
        filterFreq: 1400,
      });
      break;

    case "open":
      // Airy subtle lift for drawers/modals/popovers
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(280),
        endFreq: 420,
        duration: 0.045,
        gain: 0.03,
        filterFreq: 1600,
      });
      break;

    case "toggle":
      // Clean two-step wooden marimba switch
      playTone(ctx, {
        type: "triangle",
        startFreq: jitter(440),
        endFreq: 520,
        duration: 0.04,
        gain: 0.04,
        filterFreq: 1800,
      });
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(660),
        endFreq: 660,
        duration: 0.05,
        gain: 0.028,
        delay: 0.022,
        filterFreq: 2000,
      });
      break;

    case "add":
      // Crisp ceramic pop for creating a task, event, or item
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(380),
        endFreq: 570,
        duration: 0.055,
        gain: 0.048,
        filterFreq: 2100,
      });
      break;

    case "check":
      // Warm ascending fifth pluck (D5 -> A5) for task/habit completion
      playTone(ctx, {
        type: "triangle",
        startFreq: jitter(587.33, 0.012),
        endFreq: 587.33,
        duration: 0.095,
        gain: 0.052,
        filterFreq: 1900,
      });
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(880, 0.012),
        endFreq: 880,
        duration: 0.14,
        gain: 0.042,
        delay: 0.036,
        filterFreq: 2400,
      });
      break;

    case "uncheck":
      // Soft felt release
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(480),
        endFreq: 330,
        duration: 0.055,
        gain: 0.035,
        filterFreq: 1300,
      });
      break;

    case "delete":
      // Gentle muted low brush (non-punitive)
      playTone(ctx, {
        type: "sine",
        startFreq: jitter(230),
        endFreq: 115,
        duration: 0.068,
        gain: 0.045,
        filterFreq: 900,
      });
      break;

    case "celebrate":
      // Warm 3-note botanical chime (C5 - E5 - G5)
      playTone(ctx, {
        type: "triangle",
        startFreq: 523.25,
        duration: 0.16,
        gain: 0.048,
        delay: 0,
        filterFreq: 2100,
      });
      playTone(ctx, {
        type: "sine",
        startFreq: 659.25,
        duration: 0.18,
        gain: 0.045,
        delay: 0.065,
        filterFreq: 2400,
      });
      playTone(ctx, {
        type: "sine",
        startFreq: 783.99,
        duration: 0.26,
        gain: 0.048,
        delay: 0.13,
        filterFreq: 2600,
      });
      break;

    case "timerEnd":
      // Prominent warm desk-bell chime (G5 -> C6 -> E6 with shimmer tail)
      playTone(ctx, {
        type: "triangle",
        startFreq: 783.99,
        duration: 0.5,
        gain: 0.42,
        delay: 0,
        filterFreq: 4800,
      });
      playTone(ctx, {
        type: "sine",
        startFreq: 1046.5,
        duration: 0.6,
        gain: 0.38,
        delay: 0.16,
        filterFreq: 5200,
      });
      playTone(ctx, {
        type: "sine",
        startFreq: 1318.51,
        duration: 0.9,
        gain: 0.36,
        delay: 0.34,
        filterFreq: 5600,
      });
      // Soft octave harmonic shimmer
      playTone(ctx, {
        type: "sine",
        startFreq: 1567.98,
        duration: 0.95,
        gain: 0.18,
        delay: 0.36,
        filterFreq: 6000,
      });
      break;
  }
}

export function playFeedback(kind: FeedbackKind, opts?: { semantic?: boolean }): void {
  if (opts?.semantic !== false && kind !== "tap") {
    lastSemanticAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  if (!isSoundEnabled()) return;

  triggerHaptic(kind);

  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "running") {
    emitFeedbackSound(ctx, kind);
  } else {
    void ctx
      .resume()
      .then(() => {
        emitFeedbackSound(ctx, kind);
      })
      .catch(() => {});
  }
}

export function wasSemanticSoundJustPlayed(windowMs = 60): boolean {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  return now - lastSemanticAt < windowMs;
}
