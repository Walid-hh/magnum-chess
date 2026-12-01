import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancelPendingChessSounds,
  playChessSound,
  resetChessAudioForTests,
  soundKindFromMoveFlags,
  type ChessSoundKind,
} from './sound';

class FakeAudioContext extends EventTarget {
  state: AudioContextState | 'interrupted' = 'running';
  currentTime = 0;
  sampleRate = 44_100;
  destination = {};
  startedBuffers: (ReturnType<FakeAudioContext['createBuffer']> | null)[] = [];

  resume = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

  createBuffer = vi.fn((channels: number, length: number, sampleRate: number) => {
    const samples = Array.from({ length: channels }, () => new Float32Array(length));
    const getChannelData = (channel: number) => {
      const channelData = samples[channel];
      if (!channelData) throw new RangeError('Audio channel is out of range');
      return channelData;
    };
    return {
      length,
      sampleRate,
      numberOfChannels: channels,
      getChannelData,
      copyToChannel: (source: Float32Array, channel: number, offset = 0) =>
        getChannelData(channel).set(source, offset),
    };
  });

  createBufferSource = vi.fn(() => {
    const source = {
      buffer: null as ReturnType<FakeAudioContext['createBuffer']> | null,
      connect: vi.fn(),
      start: vi.fn(() => this.startedBuffers.push(source.buffer)),
    };
    return source;
  });
}

describe('chess sound playback', () => {
  let ctx: FakeAudioContext;
  const constructAudioContext = vi.fn(function () {
    return ctx;
  });

  function suspendUntilResumed() {
    ctx.state = 'suspended';
    let finishResume!: () => void;
    const pendingResume = new Promise<void>((resolve) => {
      finishResume = resolve;
    });
    ctx.resume.mockReturnValue(pendingResume);
    return () => {
      ctx.state = 'running';
      finishResume();
    };
  }

  function expectWavPlayback() {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    expect(play).toHaveBeenCalledTimes(1);
    const element = play.mock.contexts[0] as HTMLAudioElement;
    expect(element).toBeInstanceOf(HTMLAudioElement);
    expect(element.src).toMatch(/^data:audio\/wav;base64,/);
    const wav = atob(element.src.slice('data:audio/wav;base64,'.length));
    expect(wav.slice(0, 4)).toBe('RIFF');
    expect(wav.slice(8, 12)).toBe('WAVE');
    expect(wav.length).toBeGreaterThan(44);
    expect(ctx.startedBuffers).toHaveLength(0);
  }

  beforeEach(() => {
    ctx = new FakeAudioContext();
    constructAudioContext.mockClear();
    vi.stubGlobal('AudioContext', constructAudioContext);
    vi.stubGlobal('webkitAudioContext', undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    resetChessAudioForTests();
  });

  afterEach(() => {
    resetChessAudioForTests();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('starts a distinct pre-rendered PCM cue for every chess sound kind', () => {
    const waveforms = new Set<string>();
    const kinds: ChessSoundKind[] = [
      'move',
      'capture',
      'castle',
      'check',
      'checkmate',
      'promote',
      'error',
      'brilliant',
    ];

    for (const kind of kinds) {
      const startsBefore = ctx.startedBuffers.length;
      playChessSound(kind, true);

      expect.soft(ctx.startedBuffers.length - startsBefore, kind).toBe(1);
      const buffer = ctx.startedBuffers[startsBefore];
      if (!buffer) continue;
      expect
        .soft(
          ctx.createBuffer.mock.results.some(({ value }) => value === buffer),
          kind,
        )
        .toBe(true);
      const samples = buffer.getChannelData(0);
      expect
        .soft(
          samples.some((sample) => sample !== 0),
          kind,
        )
        .toBe(true);
      waveforms.add(samples.join(','));
    }

    expect(waveforms.size).toBe(kinds.length);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it('waits for a pending AudioContext resume before starting the PCM cue', async () => {
    const completeResume = suspendUntilResumed();

    playChessSound('move', true);
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.startedBuffers).toHaveLength(0);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();

    completeResume();
    await Promise.resolve();

    expect(ctx.startedBuffers).toHaveLength(1);
  });

  it.each([
    { action: 'the player mutes sound', mute: cancelPendingChessSounds },
    { action: 'a muted move arrives', mute: () => playChessSound('move', false) },
  ])('discards a pending cue when $action before resume completes', async ({ mute }) => {
    vi.useFakeTimers();
    const completeResume = suspendUntilResumed();

    playChessSound('move', true);
    expect(ctx.resume).toHaveBeenCalledOnce();
    mute();
    completeResume();
    await Promise.resolve();

    expect(ctx.startedBuffers).toHaveLength(0);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it('drops a cue requested before the browser session has received a gesture', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
    const completeResume = suspendUntilResumed();

    playChessSound('move', true);
    window.dispatchEvent(new Event('pointerdown'));
    completeResume();
    await Promise.resolve();

    expect(ctx.startedBuffers).toHaveLength(0);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it.each(['pointerdown', 'pointerup', 'touchend'])(
    'starts unlocking synchronously on %s before the deferred move plays',
    async (gesture) => {
      const completeResume = suspendUntilResumed();

      window.dispatchEvent(new Event(gesture));
      expect(ctx.resume).toHaveBeenCalledTimes(1);
      expect(ctx.startedBuffers).toHaveLength(0);

      completeResume();
      await Promise.resolve();

      playChessSound('capture', true);
      expect(ctx.startedBuffers).toHaveLength(1);
    },
  );

  it('leaves AudioContext unconstructed on gestures while muted', () => {
    playChessSound('move', false);

    window.dispatchEvent(new MouseEvent('click'));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));

    expect(constructAudioContext).not.toHaveBeenCalled();
  });

  it('leaves an existing suspended AudioContext paused on gestures after muting', () => {
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
    ctx.state = 'suspended';
    playChessSound('move', true);
    expect(ctx.resume).not.toHaveBeenCalled();

    cancelPendingChessSounds();
    window.dispatchEvent(new MouseEvent('click'));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));

    expect(ctx.resume).not.toHaveBeenCalled();
  });

  it.each(['interrupted', 'suspended'] as const)(
    'resumes AudioContext on the next gesture after entering %s',
    async (state) => {
      playChessSound('move', true);
      // Complete the initial gesture unlock before simulating a device interruption.
      window.dispatchEvent(new MouseEvent('click'));
      expect(ctx.startedBuffers).toHaveLength(1);

      ctx.resume.mockImplementation(async () => {
        ctx.state = 'running';
      });
      ctx.state = state;
      ctx.dispatchEvent(new Event('statechange'));
      expect(ctx.resume).not.toHaveBeenCalled();

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(ctx.resume).toHaveBeenCalledOnce();
      await Promise.resolve();
      playChessSound('capture', true);

      expect(ctx.startedBuffers).toHaveLength(2);
      expect(constructAudioContext).toHaveBeenCalledOnce();
      expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    },
  );

  it('plays a local Brilliant WAV cue when AudioContext is unavailable', () => {
    vi.stubGlobal('AudioContext', undefined);

    playChessSound('brilliant', true);

    expectWavPlayback();
  });

  it.each(['still suspended', 'rejected'] as const)(
    'plays a local WAV cue when AudioContext resume is %s',
    async (outcome) => {
      ctx.state = 'suspended';
      if (outcome === 'rejected') {
        ctx.resume.mockRejectedValue(new Error('AudioContext resume denied'));
      }

      playChessSound('move', true);
      await Promise.resolve();
      await Promise.resolve();

      expect(ctx.resume).toHaveBeenCalled();
      expectWavPlayback();
    },
  );

  it.each([true, false])(
    'keeps Brilliant silent when muted with AudioContext available=%s',
    (available) => {
      if (!available) vi.stubGlobal('AudioContext', undefined);

      playChessSound('brilliant', false);

      expect(ctx.startedBuffers).toHaveLength(0);
      expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    },
  );
});

it.each([
  {
    flags: { isCheckmate: true, isCheck: true, isPromotion: true, isCastle: true, isCapture: true },
    kind: 'checkmate',
  },
  { flags: { isCheck: true, isPromotion: true, isCastle: true, isCapture: true }, kind: 'check' },
  { flags: { isPromotion: true, isCastle: true, isCapture: true }, kind: 'promote' },
  { flags: { isCastle: true, isCapture: true }, kind: 'castle' },
  { flags: { isCapture: true }, kind: 'capture' },
  { flags: {}, kind: 'move' },
])('selects the $kind cue for $flags', ({ flags, kind }) => {
  expect(soundKindFromMoveFlags(flags)).toBe(kind);
});
