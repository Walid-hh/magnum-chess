import { useCallback, useState } from 'react';
import type { Key } from 'chessground/types';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { ChessBoard, type BoardMoveEvent, type NavigationDirection } from '../components/board';
import { STARTING_FEN, type BoardOrientation } from '../domain';
import { useAppStore } from '../store/useAppStore';

interface HistoryNode {
  fen: string;
  san?: string;
  lastMove?: [Key, Key];
}

export function AnalysisWorkspace() {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);

  const [orientation, setOrientation] = useState<BoardOrientation>(
    preferences.defaultBoardOrientation,
  );
  const [history, setHistory] = useState<HistoryNode[]>([{ fen: STARTING_FEN }]);
  const [ply, setPly] = useState(0);

  const currentNode = history[ply] ?? { fen: STARTING_FEN };

  const handleMove = useCallback(
    (move: BoardMoveEvent) => {
      setHistory((prev) => {
        const truncated = prev.slice(0, ply + 1);
        return [
          ...truncated,
          {
            fen: move.fen,
            san: move.san,
            lastMove: [move.from, move.to],
          },
        ];
      });
      setPly((prev) => prev + 1);
    },
    [ply],
  );

  const handleNavigate = useCallback(
    (direction: NavigationDirection) => {
      setPly((current) => {
        const max = history.length - 1;
        switch (direction) {
          case 'prev':
            return Math.max(0, current - 1);
          case 'next':
            return Math.min(max, current + 1);
          case 'start':
            return 0;
          case 'end':
            return max;
        }
      });
    },
    [history.length],
  );

  const handleReset = useCallback(() => {
    setHistory([{ fen: STARTING_FEN }]);
    setPly(0);
  }, []);

  const playedMoves = history.slice(1);

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <span className="eyebrow">Game Analysis &amp; Review</span>
        <h1 className="text-3xl tracking-tight sm:text-4xl">Analysis</h1>
        <p className="text-[var(--muted)]">
          Move pieces by drag-and-drop or click, right-click to draw arrows or highlight squares,
          and use arrow keys (← / → / ↑ / ↓) to navigate history.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <ChessBoard
          fen={currentNode.fen}
          orientation={orientation}
          lastMove={currentNode.lastMove}
          showCoordinates={preferences.showCoordinates}
          soundEnabled={preferences.soundEnabled}
          enableKeyboardNavigation
          showControls
          onMove={handleMove}
          onNavigate={handleNavigate}
          onOrientationChange={setOrientation}
          onToggleCoordinates={(next) => void setShowCoordinates(next)}
          onToggleSound={(next) => void setSoundEnabled(next)}
        />

        <section className="surface-card grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="eyebrow">Move List</span>
              <h2 className="text-xl">Position History</h2>
            </div>
            <button type="button" className="quiet-btn" onClick={handleReset}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Move navigation">
            <button
              type="button"
              className="quiet-btn"
              aria-label="Go to start"
              disabled={ply === 0}
              onClick={() => handleNavigate('start')}
            >
              <ChevronFirst size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="quiet-btn"
              aria-label="Previous move"
              disabled={ply === 0}
              onClick={() => handleNavigate('prev')}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="quiet-btn"
              aria-label="Next move"
              disabled={ply >= history.length - 1}
              onClick={() => handleNavigate('next')}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="quiet-btn"
              aria-label="Go to end"
              disabled={ply >= history.length - 1}
              onClick={() => handleNavigate('end')}
            >
              <ChevronLast size={16} aria-hidden="true" />
            </button>
          </div>

          {playedMoves.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Play a move on the board to start building a line.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" aria-label="Played moves">
              {playedMoves.map((node, index) => {
                const movePly = index + 1;
                const moveNumber = Math.floor(index / 2) + 1;
                const prefix = index % 2 === 0 ? `${moveNumber}.` : `${moveNumber}…`;
                return (
                  <button
                    key={movePly}
                    type="button"
                    className="quiet-btn justify-start text-xs"
                    aria-pressed={ply === movePly}
                    onClick={() => setPly(movePly)}
                  >
                    {prefix} {node.san}
                  </button>
                );
              })}
            </div>
          )}

          <div className="border-t border-[var(--line)] pt-3">
            <span className="eyebrow block">Current FEN</span>
            <code className="mt-1 block break-all rounded bg-[var(--raised)] p-2 text-xs text-[var(--muted)]">
              {currentNode.fen}
            </code>
          </div>
        </section>
      </div>
    </div>
  );
}
