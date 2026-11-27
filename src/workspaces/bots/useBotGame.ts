import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyBotMove,
  currentFen,
  rematch,
  requestHint,
  resign,
  startBotSession,
  submitPlayerMove,
  takeBack,
  type BotEngine,
  type BotSessionState,
  type MoveSubmission,
  type StartBotSessionOptions,
} from '../../bots';
import { soundKindFromSan } from '../../components/board/boardLogic';
import { playChessSound } from '../../lib/sound';
import { useAppStore } from '../../store/useAppStore';

export interface BotHint {
  fen: string;
  uci: string;
}

export interface BotGame {
  session: BotSessionState | null;
  /** True while the Bot is choosing its move. */
  thinking: boolean;
  error: string | null;
  /** Hint for the current position, if one was requested. */
  hint: BotHint | null;
  hintPending: boolean;
  start: (options: StartBotSessionOptions) => boolean;
  playMove: (move: MoveSubmission) => void;
  takeBack: () => void;
  resign: () => void;
  rematch: () => void;
  requestHint: () => void;
  retryBotMove: () => void;
  leave: () => void;
}

/** Drive a BotSession: runs the Bot's turns through the BotEngine and discards results for positions that changed. */
export function useBotGame(engine: BotEngine | null): BotGame {
  const [session, setSession] = useState<BotSessionState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<BotHint | null>(null);
  const [hintPending, setHintPending] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (!session || session.status !== 'bot-turn' || !engine) return;
    let cancelled = false;
    engine
      .chooseMove(currentFen(session), session.bot)
      .then((uci) => {
        if (cancelled) return;
        const next = uci ? applyBotMove(session, uci) : null;
        if (next) {
          // Read at arrival so muting mid-search applies without restarting the search.
          const { soundEnabled } = useAppStore.getState().preferences;
          playChessSound(soundKindFromSan(next.moves.at(-1)?.san ?? ''), soundEnabled);
          setSession(next);
        } else {
          setError(`${session.bot.name} could not find a move.`);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'The Bot engine failed.');
      });
    return () => {
      cancelled = true;
      // Stop the abandoned search so it does not keep the engine busy (takeback, leave, unmount).
      engine.stop?.();
    };
  }, [session, engine, retryToken]);

  // Each position change invalidates any hint still being computed for the previous one.
  const hintTokenRef = useRef(0);
  useEffect(() => {
    hintTokenRef.current++;
    setHintPending(false);
  }, [session]);

  const update = useCallback((next: BotSessionState | null) => {
    if (!next) return;
    setError(null);
    setSession(next);
  }, []);

  const start = useCallback(
    (options: StartBotSessionOptions) => {
      try {
        update(startBotSession(options));
        setHint(null);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not start the game.');
        return false;
      }
    },
    [update],
  );

  const fen = session ? currentFen(session) : null;

  const handleRequestHint = useCallback(() => {
    if (!session || !engine || !fen) return;
    const token = ++hintTokenRef.current;
    const current = () => token === hintTokenRef.current;
    setHintPending(true);
    requestHint(session, engine)
      .then((uci) => {
        if (uci && current()) setHint({ fen, uci });
      })
      .catch(() => {
        if (current()) setHint(null);
      })
      .finally(() => {
        if (current()) setHintPending(false);
      });
  }, [session, engine, fen]);

  return {
    session,
    thinking: session?.status === 'bot-turn' && !error,
    error,
    hint: hint && hint.fen === fen ? hint : null,
    hintPending,
    start,
    playMove: (move) => update(session && submitPlayerMove(session, move)),
    takeBack: () => update(session && takeBack(session)),
    resign: () => update(session && resign(session)),
    rematch: () => update(session && rematch(session)),
    requestHint: handleRequestHint,
    retryBotMove: () => {
      setError(null);
      setRetryToken((n) => n + 1);
    },
    leave: () => {
      setSession(null);
      setError(null);
      setHint(null);
    },
  };
}
