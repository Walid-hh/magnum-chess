import { useCallback, useMemo, useState } from 'react';
import type { Key } from 'chessground/types';
import { Flag, Lightbulb, LineChart, Loader2, RefreshCw, Repeat, Undo2, Users } from 'lucide-react';
import { plyFromFen } from '../../analysis';
import { canTakeBack, currentFen, type BotSessionState, type GameResult } from '../../bots';
import { ChessBoard, type NavigationDirection } from '../../components/board';
import { soundKindFromSan } from '../../components/board/boardLogic';
import type { BoardArrow, BoardOrientation } from '../../domain';
import { playChessSound } from '../../lib/sound';
import { useAppStore } from '../../store/useAppStore';
import { BotSkillTags } from './BotSelector';
import type { BotGame } from './useBotGame';

const REASON_TEXT: Record<GameResult['reason'], string> = {
  checkmate: 'checkmate',
  stalemate: 'stalemate',
  'insufficient-material': 'insufficient material',
  'threefold-repetition': 'threefold repetition',
  'fifty-move-rule': 'the 50-move rule',
  resignation: 'resignation',
};

function describeResult(session: BotSessionState): string {
  const { result } = session;
  if (!result) return '';
  if (!result.winner) return `Draw by ${REASON_TEXT[result.reason]}.`;
  const winner = result.winner === session.playerSide ? 'You' : session.bot.name;
  return `${winner} won by ${REASON_TEXT[result.reason]}.`;
}

function MoveList({ session }: { session: BotSessionState }) {
  const rows = useMemo(() => {
    const startPly = plyFromFen(session.initialFen);
    const result: { number: number; white?: string; black?: string }[] = [];
    session.moves.forEach((move, index) => {
      const ply = startPly + index;
      const number = Math.floor(ply / 2) + 1;
      let row = result.at(-1);
      if (!row || row.number !== number) {
        row = { number };
        result.push(row);
      }
      if (ply % 2 === 0) row.white = move.san;
      else row.black = move.san;
    });
    return result;
  }, [session.initialFen, session.moves]);

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--muted)]">No moves yet.</p>;
  }
  return (
    <ol
      className="feedback grid max-h-64 gap-1 overflow-y-auto font-mono text-[13px]"
      aria-label="Move list"
    >
      {rows.map((row) => (
        <li key={row.number} className="grid grid-cols-[3rem_1fr_1fr] gap-2">
          <span className="text-[var(--muted)]">{row.number}.</span> <span>{row.white ?? '…'}</span>{' '}
          <span>{row.black ?? ''}</span>
        </li>
      ))}
    </ol>
  );
}

export interface BotGameViewProps {
  game: BotGame;
  session: BotSessionState;
  hintsAvailable: boolean;
  onAnalyze: () => void;
  onNewBot: () => void;
}

export function BotGameView({
  game,
  session,
  hintsAvailable,
  onAnalyze,
  onNewBot,
}: BotGameViewProps) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const [orientation, setOrientation] = useState<BoardOrientation>(session.playerSide);

  // Review Ply is local and non-mutating: `null` is live play, `0` is the
  // initial position and `i` is the position after `session.moves[i - 1]`. It
  // is tied to the move list it was set on, so any new move, Takeback or Rematch
  // snaps the board back to live.
  const [review, setReview] = useState<{
    moves: BotSessionState['moves'];
    ply: number;
  } | null>(null);
  const reviewPly = review && review.moves === session.moves ? review.ply : null;
  const isViewingLive = reviewPly === null;
  const totalPlies = session.moves.length;
  const shownPly = reviewPly ?? totalPlies;

  const onNavigate = useCallback(
    (direction: NavigationDirection) => {
      const target =
        direction === 'start'
          ? 0
          : direction === 'prev'
            ? Math.max(0, shownPly - 1)
            : direction === 'next'
              ? shownPly + 1
              : totalPlies;
      const nextPly = Math.min(target, totalPlies);
      if ((direction === 'prev' || direction === 'next') && nextPly !== shownPly) {
        // The cue describes the move that led to the position now shown.
        const san = session.moves[nextPly - 1]?.san ?? '';
        playChessSound(soundKindFromSan(san), preferences.soundEnabled);
      }
      setReview(target >= totalPlies ? null : { moves: session.moves, ply: target });
    },
    [session.moves, shownPly, totalPlies, preferences.soundEnabled],
  );

  const last = shownPly > 0 ? session.moves[shownPly - 1] : undefined;
  const fen = isViewingLive ? currentFen(session) : (last?.fen ?? session.initialFen);
  const lastMove = useMemo<[Key, Key] | undefined>(
    () => (last ? [last.uci.slice(0, 2) as Key, last.uci.slice(2, 4) as Key] : undefined),
    [last],
  );
  const arrows = useMemo<BoardArrow[]>(
    () =>
      game.hint && isViewingLive
        ? [
            {
              orig: game.hint.uci.slice(0, 2) as Key,
              dest: game.hint.uci.slice(2, 4) as Key,
              brush: 'blue',
            },
          ]
        : [],
    [game.hint, isViewingLive],
  );

  const playerTurn = session.status === 'player-turn';
  const gameOver = session.status === 'game-over';
  const status = gameOver
    ? describeResult(session)
    : game.error
      ? game.error
      : game.thinking
        ? `${session.bot.name} is thinking…`
        : 'Your move.';
  const winner = session.result?.winner;
  const statusTone = game.error
    ? 'danger'
    : gameOver && winner
      ? winner === session.playerSide
        ? 'success'
        : 'danger'
      : 'neutral';

  return (
    <div className="board-layout">
      <ChessBoard
        fen={fen}
        orientation={orientation}
        interactive={playerTurn && isViewingLive}
        allowedColor={playerTurn && isViewingLive ? session.playerSide : 'none'}
        lastMove={lastMove}
        arrows={arrows}
        showCoordinates={preferences.showCoordinates}
        showSquareCoordinates={preferences.showSquareCoordinates}
        soundEnabled={preferences.soundEnabled}
        showControls
        showNavigation
        enableKeyboardNavigation
        canGoBack={shownPly > 0}
        canGoForward={!isViewingLive}
        onNavigate={onNavigate}
        ariaLabel="Bot game board"
        onMove={(move) =>
          game.playMove({ from: move.from, to: move.to, promotion: move.promotion })
        }
        onOrientationChange={setOrientation}
        onToggleCoordinates={(next) => void setShowCoordinates(next)}
        onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
        onToggleSound={(next) => void setSoundEnabled(next)}
      />

      <div className="grid gap-4">
        <section className="surface-card grid gap-3" aria-labelledby="bot-opponent-heading">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="grid gap-1">
              <span className="eyebrow">
                You play {session.playerSide === 'white' ? 'White' : 'Black'}
              </span>
              <h2 id="bot-opponent-heading" className="text-xl">
                vs. {session.bot.name}
              </h2>
              <BotSkillTags bot={session.bot} />
            </div>
          </div>
          {session.label && (
            <p className="text-xs text-[var(--muted)]">Sparring from: {session.label}</p>
          )}
          <p
            role="status"
            className="feedback flex items-center gap-2 text-sm font-semibold"
            data-tone={statusTone}
          >
            {game.thinking && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            <span className="feedback-title">{status}</span>
          </p>
          {game.error && !gameOver && (
            <div>
              <button type="button" className="secondary-btn" onClick={game.retryBotMove}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>Retry Bot move</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2" role="group" aria-label="Game controls">
            <button
              type="button"
              className="secondary-btn"
              disabled={!canTakeBack(session)}
              onClick={game.takeBack}
            >
              <Undo2 size={15} aria-hidden="true" />
              <span>Takeback</span>
            </button>
            <button
              type="button"
              className="secondary-btn hint-btn"
              disabled={!playerTurn || !hintsAvailable || game.hintPending}
              onClick={() => {
                // Snap back to the live position so the hint arrow is visible immediately.
                setReview(null);
                game.requestHint();
              }}
            >
              <Lightbulb size={15} aria-hidden="true" />
              <span>Hint</span>
            </button>
            <button
              type="button"
              className="secondary-btn"
              disabled={gameOver}
              onClick={game.resign}
            >
              <Flag size={15} aria-hidden="true" />
              <span>Resign</span>
            </button>
            <button type="button" className="secondary-btn" onClick={game.rematch}>
              <Repeat size={15} aria-hidden="true" />
              <span>Rematch</span>
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setReview(null);
                onNewBot();
              }}
            >
              <Users size={15} aria-hidden="true" />
              <span>New Bot</span>
            </button>
          </div>
          <div>
            <button
              type="button"
              className={gameOver ? 'primary-btn' : 'secondary-btn'}
              onClick={onAnalyze}
            >
              <LineChart size={15} aria-hidden="true" />
              <span>Analyze / Game Review</span>
            </button>
          </div>
        </section>

        <section className="surface-card grid gap-3" aria-labelledby="bot-moves-heading">
          <div>
            <span className="eyebrow">Move List</span>
            <h2 id="bot-moves-heading" className="text-xl">
              Game
            </h2>
          </div>
          <MoveList session={session} />
        </section>
      </div>
    </div>
  );
}
