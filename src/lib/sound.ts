export type ChessSoundKind = 'move' | 'capture' | 'check' | 'castle' | 'promote';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!audioContext) {
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType,
  startOffsetSec = 0,
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(60, frequency * 0.65), now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

export function playChessSound(kind: ChessSoundKind, enabled: boolean): void {
  if (!enabled) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  switch (kind) {
    case 'move':
      playTone(ctx, 210, 0.065, 0.14, 'triangle');
      break;
    case 'capture':
      playTone(ctx, 165, 0.09, 0.22, 'sawtooth');
      playTone(ctx, 320, 0.05, 0.1, 'triangle', 0.01);
      break;
    case 'check':
      playTone(ctx, 540, 0.09, 0.16, 'sine');
      playTone(ctx, 410, 0.12, 0.14, 'triangle', 0.055);
      break;
    case 'castle':
      playTone(ctx, 220, 0.06, 0.14, 'triangle', 0);
      playTone(ctx, 275, 0.07, 0.14, 'triangle', 0.065);
      break;
    case 'promote':
      playTone(ctx, 440, 0.08, 0.14, 'triangle', 0);
      playTone(ctx, 660, 0.12, 0.16, 'sine', 0.06);
      break;
  }
}
