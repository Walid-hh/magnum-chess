export type ChessSoundKind =
  'move' | 'capture' | 'castle' | 'check' | 'checkmate' | 'promote' | 'error' | 'brilliant';

export type MoveSoundFlags = {
  isCheckmate?: boolean;
  isCheck?: boolean;
  isPromotion?: boolean;
  isCastle?: boolean;
  isCapture?: boolean;
};

/** Picks the single cue for a move; the most significant event wins. */
export function soundKindFromMoveFlags(flags: MoveSoundFlags): ChessSoundKind {
  if (flags.isCheckmate) return 'checkmate';
  if (flags.isCheck) return 'check';
  if (flags.isPromotion) return 'promote';
  if (flags.isCastle) return 'castle';
  if (flags.isCapture) return 'capture';
  return 'move';
}

// --- PCM synthesis ---------------------------------------------------------

const SAMPLE_RATE = 44_100;
const ATTACK_SEC = 0.001;
const RELEASE_SEC = 0.005;

/** An exponentially decaying sine partial: wood body resonance or chime note. */
type ToneLayer = { type: 'tone'; at: number; freq: number; amp: number; decay: number };

/** A band-limited, exponentially decaying noise burst: the contact transient. */
type NoiseLayer = {
  type: 'noise';
  at: number;
  amp: number;
  decay: number;
  lowHz: number;
  highHz: number;
};

type CueRecipe = {
  durationSec: number;
  /** Normalized peak amplitude, which sets the relative loudness of the cue. */
  peak: number;
  layers: (ToneLayer | NoiseLayer)[];
};

function tone(at: number, freq: number, amp: number, decay: number): ToneLayer {
  return { type: 'tone', at, freq, amp, decay };
}

function noise(at: number, amp: number, decay: number, lowHz: number, highHz: number): NoiseLayer {
  return { type: 'noise', at, amp, decay, lowHz, highHz };
}

/** A wooden piece set down on the board: click transient plus body resonance. */
function woodKnock(at: number, pitch = 1): CueRecipe['layers'] {
  return [
    noise(at, 0.9, 0.0035, 900, 5200),
    tone(at, 230 * pitch, 0.7, 0.018),
    tone(at, 540 * pitch, 0.45, 0.012),
    tone(at, 1180 * pitch, 0.22, 0.006),
  ];
}

/** A crystalline bell: a pure note with a fast-fading inharmonic glint on top. */
function bell(at: number, freq: number, amp: number, decay: number): CueRecipe['layers'] {
  return [tone(at, freq, amp, decay), tone(at, freq * 2.76, amp * 0.18, decay * 0.35)];
}

const CUE_RECIPES: Record<ChessSoundKind, CueRecipe> = {
  move: { durationSec: 0.09, peak: 0.72, layers: woodKnock(0) },
  capture: {
    durationSec: 0.15,
    peak: 0.92,
    layers: [
      noise(0, 1.2, 0.008, 500, 6500),
      noise(0.014, 0.6, 0.006, 700, 4200),
      tone(0, 155, 0.9, 0.034),
      tone(0, 335, 0.6, 0.022),
      tone(0, 790, 0.3, 0.01),
    ],
  },
  castle: {
    durationSec: 0.2,
    peak: 0.76,
    layers: [...woodKnock(0), ...woodKnock(0.095, 1.18)],
  },
  check: {
    durationSec: 0.24,
    peak: 0.66,
    layers: [
      noise(0, 0.5, 0.003, 1500, 7000),
      tone(0, 1318.5, 0.8, 0.06),
      tone(0, 1975.5, 0.45, 0.04),
      tone(0, 2637, 0.2, 0.025),
    ],
  },
  checkmate: {
    durationSec: 0.65,
    peak: 0.82,
    layers: [
      ...woodKnock(0, 0.85),
      tone(0, 523.25, 0.5, 0.11),
      tone(0, 659.25, 0.4, 0.1),
      tone(0, 783.99, 0.35, 0.09),
      tone(0.15, 523.25, 0.5, 0.17),
      tone(0.15, 783.99, 0.45, 0.16),
      tone(0.15, 1046.5, 0.55, 0.15),
      tone(0.15, 1318.5, 0.25, 0.12),
    ],
  },
  promote: {
    durationSec: 0.36,
    peak: 0.66,
    layers: [
      tone(0, 659.25, 0.7, 0.05),
      tone(0, 1318.5, 0.2, 0.03),
      tone(0.07, 880, 0.7, 0.055),
      tone(0.07, 1760, 0.2, 0.03),
      tone(0.14, 1318.5, 0.8, 0.08),
      tone(0.14, 2637, 0.2, 0.045),
    ],
  },
  // Layered over the move's own cue: a rising C major 9th that swells toward the
  // top note, so its loudest part lands after the knock or check has died away.
  brilliant: {
    durationSec: 0.45,
    peak: 0.62,
    layers: [
      ...bell(0.05, 1046.5, 0.35, 0.05),
      ...bell(0.09, 1318.5, 0.4, 0.055),
      ...bell(0.13, 1568, 0.45, 0.06),
      ...bell(0.17, 1975.5, 0.55, 0.07),
      ...bell(0.21, 2349.3, 0.75, 0.1),
      // A slightly detuned twin of the top note beats against it as a shimmer.
      tone(0.21, 2363.3, 0.4, 0.1),
    ],
  },
  error: {
    durationSec: 0.18,
    peak: 0.48,
    layers: [
      noise(0, 0.25, 0.01, 80, 700),
      tone(0, 130, 0.9, 0.045),
      tone(0, 196, 0.5, 0.035),
      tone(0, 277, 0.2, 0.025),
    ],
  },
};

/** Seeded PRNG so every render of a cue yields the same waveform. */
function createNoiseSource(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function onePoleCoefficient(cutoffHz: number): number {
  return 1 - Math.exp((-2 * Math.PI * cutoffHz) / SAMPLE_RATE);
}

function renderCue({ durationSec, peak, layers }: CueRecipe): Float32Array {
  const samples = new Float32Array(Math.round(durationSec * SAMPLE_RATE));

  layers.forEach((layer, layerIndex) => {
    const start = Math.round(layer.at * SAMPLE_RATE);
    const nextNoise = createNoiseSource(layerIndex + 1);
    let lowPassed = 0;
    let rumble = 0;

    for (let i = start; i < samples.length; i += 1) {
      const t = (i - start) / SAMPLE_RATE;
      const envelope = Math.min(1, t / ATTACK_SEC) * Math.exp(-t / layer.decay);
      let value: number;
      if (layer.type === 'tone') {
        value = Math.sin(2 * Math.PI * layer.freq * t);
      } else {
        lowPassed += onePoleCoefficient(layer.highHz) * (nextNoise() - lowPassed);
        rumble += onePoleCoefficient(layer.lowHz) * (lowPassed - rumble);
        value = lowPassed - rumble;
      }
      samples[i] = (samples[i] ?? 0) + value * envelope * layer.amp;
    }
  });

  const loudest = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  const gain = loudest > 0 ? peak / loudest : 0;
  const releaseSamples = Math.round(RELEASE_SEC * SAMPLE_RATE);
  return samples.map(
    (sample, i) => sample * gain * Math.min(1, (samples.length - 1 - i) / releaseSamples),
  );
}

const pcmCache = new Map<ChessSoundKind, Float32Array>();

function getPcm(kind: ChessSoundKind): Float32Array {
  let pcm = pcmCache.get(kind);
  if (!pcm) {
    pcm = renderCue(CUE_RECIPES[kind]);
    pcmCache.set(kind, pcm);
  }
  return pcm;
}

// --- HTMLAudioElement WAV fallback -----------------------------------------

/** Encodes mono float samples as a 16-bit PCM WAV data URI. */
function encodeWavDataUri(pcm: Float32Array): string {
  const headerBytes = 44;
  const dataBytes = pcm.length * 2;
  const view = new DataView(new ArrayBuffer(headerBytes + dataBytes));
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, headerBytes - 8 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // integer PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);
  pcm.forEach((sample, i) => {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(headerBytes + i * 2, Math.round(clamped * 0x7fff), true);
  });

  let binary = '';
  for (const byte of new Uint8Array(view.buffer)) {
    binary += String.fromCharCode(byte);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

const wavCache = new Map<ChessSoundKind, string>();

function playWavFallback(kind: ChessSoundKind): void {
  if (typeof Audio === 'undefined') {
    return;
  }
  try {
    let uri = wavCache.get(kind);
    if (!uri) {
      uri = encodeWavDataUri(getPcm(kind));
      wavCache.set(kind, uri);
    }
    // Older engines return nothing from play() instead of a promise.
    const playback: Promise<void> | undefined = new Audio(uri).play();
    playback?.catch(() => {});
  } catch {
    // Sound is best-effort: a blocked or missing audio device must never break a move.
  }
}

// --- Web Audio playback ----------------------------------------------------

const UNLOCK_EVENTS = [
  'pointerdown',
  'pointerup',
  'keydown',
  'touchstart',
  'touchend',
  'click',
] as const;
const MAX_DEFERRED_SOUND_AGE_MS = 250;

let audioContext: AudioContext | null = null;
let unlockListenersAttached = false;
let playbackGeneration = 0;
// Off until a board or a cue reports the preference, so no gesture opens audio for a muted player.
let soundEnabled = false;
const bufferCache = new WeakMap<AudioContext, Map<ChessSoundKind, AudioBuffer>>();

function hasInactiveBrowserSession(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
    .userActivation;
  return activation !== undefined && activation.hasBeenActive === false;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ??
    null
  );
}

function getOrCreateAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) {
    return null;
  }
  if (!audioContext || audioContext.state === 'closed') {
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
    watchForInterruption(audioContext);
  }
  return audioContext;
}

/** A device interruption or suspension needs a fresh user gesture to resume. */
function watchForInterruption(ctx: AudioContext): void {
  ctx.addEventListener?.('statechange', () => {
    // Safari also reports `interrupted`, which the DOM typings may not list.
    const state: string = ctx.state;
    if (ctx === audioContext && (state === 'interrupted' || state === 'suspended')) {
      ensureUnlockListeners();
    }
  });
}

function getAudioBuffer(ctx: AudioContext, kind: ChessSoundKind): AudioBuffer {
  let buffers = bufferCache.get(ctx);
  if (!buffers) {
    buffers = new Map();
    bufferCache.set(ctx, buffers);
  }
  let buffer = buffers.get(kind);
  if (!buffer) {
    const pcm = getPcm(kind);
    buffer = ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
    buffer.getChannelData(0).set(pcm);
    buffers.set(kind, buffer);
  }
  return buffer;
}

function playBuffer(ctx: AudioContext, kind: ChessSoundKind): void {
  try {
    const source = ctx.createBufferSource();
    source.buffer = getAudioBuffer(ctx, kind);
    source.connect(ctx.destination);
    source.start();
  } catch {
    playWavFallback(kind);
  }
}

function resumeAudioContext(ctx: AudioContext, onRunning: () => void, onBlocked: () => void): void {
  const settle = () => {
    if (ctx.state === 'running') {
      detachUnlockListeners();
      onRunning();
    } else {
      onBlocked();
    }
  };
  try {
    void ctx.resume().then(settle, onBlocked);
  } catch {
    onBlocked();
  }
}

function detachUnlockListeners(): void {
  if (!unlockListenersAttached || typeof window === 'undefined') {
    return;
  }
  for (const eventName of UNLOCK_EVENTS) {
    window.removeEventListener(eventName, unlockChessAudio, true);
  }
  unlockListenersAttached = false;
}

function ensureUnlockListeners(): void {
  if (unlockListenersAttached || typeof window === 'undefined') {
    return;
  }
  for (const eventName of UNLOCK_EVENTS) {
    window.addEventListener(eventName, unlockChessAudio, { capture: true, passive: true });
  }
  unlockListenersAttached = true;
}

/** Mirrors the sound preference. Muting also drops any cue still waiting to play. */
export function setChessSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  if (!enabled) {
    playbackGeneration += 1;
  }
}

/**
 * Creates/resumes the shared Web Audio context inside a synchronous user gesture, unless muted.
 * Chromium blocks AudioContext startup inside async callbacks (such as Chessground's
 * `setTimeout`-deferred move event), so unlocking on the first pointer/key gesture
 * ensures move sounds play reliably.
 */
export function unlockChessAudio(): void {
  if (!soundEnabled) {
    return;
  }
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    return;
  }
  if (ctx.state === 'running') {
    detachUnlockListeners();
    return;
  }
  resumeAudioContext(
    ctx,
    () => {},
    () => {},
  );
}

/** Called when the player mutes sound. */
export function cancelPendingChessSounds(): void {
  setChessSoundEnabled(false);
}

export function playChessSound(kind: ChessSoundKind, enabled: boolean): void {
  setChessSoundEnabled(enabled);
  if (!enabled) {
    return;
  }
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    playWavFallback(kind);
    return;
  }
  if (ctx.state === 'running') {
    playBuffer(ctx, kind);
    return;
  }
  ensureUnlockListeners();
  if (hasInactiveBrowserSession()) {
    return;
  }
  const generation = playbackGeneration;
  const queuedAt = Date.now();
  const isStillCurrent = () =>
    generation === playbackGeneration && Date.now() - queuedAt <= MAX_DEFERRED_SOUND_AGE_MS;
  resumeAudioContext(
    ctx,
    () => {
      if (isStillCurrent()) {
        playBuffer(ctx, kind);
      }
    },
    () => {
      if (isStillCurrent()) {
        playWavFallback(kind);
      }
    },
  );
}

export function resetChessAudioForTests(): void {
  detachUnlockListeners();
  audioContext = null;
  playbackGeneration = 0;
  soundEnabled = true;
  ensureUnlockListeners();
}

// Install capture-phase gesture listeners in browser environments so the very first
// pointer/key interaction unlocks the AudioContext before any deferred board move callback.
ensureUnlockListeners();
