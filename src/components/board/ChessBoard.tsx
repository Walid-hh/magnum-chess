import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Config } from 'chessground/config';
import type { DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  FlipVertical2,
  Grid3x3,
  Hash,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BoardArrow,
  BoardOrientation,
  BoardSquareHighlight,
  PromotionPiece,
  Side,
} from '../../domain';
import {
  cancelPendingChessSounds,
  playChessSound,
  setChessSoundEnabled,
  soundKindFromMoveFlags,
  unlockChessAudio,
} from '../../lib/sound';
import {
  applyBoardMove,
  computeLegalDests,
  getDisplaySquares,
  getTurnColor,
  isKingInCheck,
  isPromotionMove,
  keyToNavigationDirection,
  MOVE_CLASSIFICATION_SYMBOLS,
  squareToGridPosition,
  type BoardClassificationBadge,
  type BoardMoveEvent,
  type NavigationDirection,
} from './boardLogic';
import { PromotionPicker } from './PromotionPicker';

export interface ChessBoardProps {
  fen: string;
  orientation?: BoardOrientation;
  interactive?: boolean;
  allowedColor?: Side | 'both' | 'none';
  lastMove?: [Key, Key];
  arrows?: BoardArrow[];
  highlights?: BoardSquareHighlight[];
  showCoordinates?: boolean;
  /** Labels every square in its top-left corner; independent of `showCoordinates`. */
  showSquareCoordinates?: boolean;
  /** Pins a Move Classification badge inside the top-right corner of one square. */
  classificationBadge?: BoardClassificationBadge | null;
  soundEnabled?: boolean;
  enableKeyboardNavigation?: boolean;
  showControls?: boolean;
  /** Renders start/prev/next/end buttons inside the board toolbar (requires `showControls`). */
  showNavigation?: boolean;
  canGoBack?: boolean;
  canGoForward?: boolean;
  ariaLabel?: string;
  onMove?: (move: BoardMoveEvent) => void | boolean;
  onNavigate?: (direction: NavigationDirection) => void;
  onOrientationChange?: (orientation: BoardOrientation) => void;
  onToggleCoordinates?: (next: boolean) => void;
  onToggleSquareCoordinates?: (next: boolean) => void;
  onToggleSound?: (next: boolean) => void;
}

interface PendingPromotion {
  from: Key;
  to: Key;
  color: Side;
  /** Position the promotion was started from; the picker closes if the board moves on. */
  fen: string;
}

const OPEN_DIALOG_SELECTOR = [
  '[role="dialog"]:not([hidden]):not([aria-hidden="true"])',
  '[aria-modal="true"]:not([hidden]):not([aria-hidden="true"])',
  'dialog[open]',
].join(', ');

/** Form controls, composite widgets and dialogs, which use the navigation keys themselves. */
const KEY_OWNER_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="tablist"]',
  '[role="tab"]',
  '[role="menu"]',
  '[role="menuitem"]',
  '[role="listbox"]',
  OPEN_DIALOG_SELECTOR,
].join(', ');

/** Keys that also scroll the page, so the board takes them only while it holds focus. */
const BOARD_FOCUS_KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End']);

function hasOpenOverlay(): boolean {
  if (document.querySelector(OPEN_DIALOG_SELECTOR)) return true;
  try {
    return document.querySelector('[popover]:popover-open') !== null;
  } catch {
    return false;
  }
}

function isOwnedKeyTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(KEY_OWNER_SELECTOR) !== null;
}

export function ChessBoard({
  fen,
  orientation = 'white',
  interactive = true,
  allowedColor = 'both',
  lastMove,
  arrows = [],
  highlights = [],
  showCoordinates = true,
  showSquareCoordinates = false,
  classificationBadge,
  soundEnabled = true,
  enableKeyboardNavigation = false,
  showControls = false,
  showNavigation = false,
  canGoBack = true,
  canGoForward = true,
  ariaLabel = 'Interactive chess board',
  onMove,
  onNavigate,
  onOrientationChange,
  onToggleCoordinates,
  onToggleSquareCoordinates,
  onToggleSound,
}: ChessBoardProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const [promotionState, setPendingPromotion] = useState<PendingPromotion | null>(null);
  // A promotion started on another position (the board navigated away) is no longer valid.
  const pendingPromotion = promotionState?.fen === fen ? promotionState : null;

  useEffect(() => {
    setPendingPromotion((current) => (current && current.fen !== fen ? null : current));
  }, [fen]);

  // Keeps the gesture unlock in step with the preference before any move makes a sound.
  useEffect(() => {
    setChessSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  const fenRef = useRef(fen);
  fenRef.current = fen;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const lastMoveRef = useRef(lastMove);
  lastMoveRef.current = lastMove;

  const turnColor = useMemo(() => getTurnColor(fen), [fen]);
  const inCheck = useMemo(() => isKingInCheck(fen), [fen]);
  const dests = useMemo(
    () => (interactive ? computeLegalDests(fen) : new Map<Key, Key[]>()),
    [fen, interactive],
  );

  const autoShapes = useMemo<DrawShape[]>(() => {
    const shapes: DrawShape[] = [];
    for (const arrow of arrows) {
      shapes.push({
        orig: arrow.orig,
        dest: arrow.dest,
        brush: arrow.brush ?? 'yellow',
      });
    }
    for (const hl of highlights) {
      // Amber highlights are drawn as square classes instead (see `amberSquares`).
      if (hl.brush && hl.brush !== 'yellow') {
        shapes.push({ orig: hl.square, brush: hl.brush });
      }
    }
    return shapes;
  }, [arrows, highlights]);

  const amberSquares = useMemo(
    () =>
      new Map<Key, string>(
        highlights
          .filter((hl) => !hl.brush || hl.brush === 'yellow')
          .map((hl) => [hl.square, 'hint-square']),
      ),
    [highlights],
  );

  /** Puts Chessground back on the current position after a move that does not stand. */
  const resetPosition = useCallback(() => {
    const current = fenRef.current;
    apiRef.current?.set({
      fen: current,
      turnColor: getTurnColor(current),
      check: isKingInCheck(current),
      lastMove: lastMoveRef.current,
      movable: { dests: computeLegalDests(current) },
    });
  }, []);

  const emitMove = useCallback(
    (from: Key, to: Key, promotion?: PromotionPiece) => {
      const result = applyBoardMove(fenRef.current, from, to, promotion);
      // `onMove` returning false rejects the move, and the caller owns any cue for it.
      if (!result || onMoveRef.current?.(result) === false) {
        resetPosition();
        return;
      }
      playChessSound(soundKindFromMoveFlags(result), soundRef.current);
    },
    [resetPosition],
  );

  const handleAfterMove = useCallback(
    (orig: Key, dest: Key) => {
      if (isPromotionMove(fenRef.current, orig, dest)) {
        setPendingPromotion({
          from: orig,
          to: dest,
          color: getTurnColor(fenRef.current),
          fen: fenRef.current,
        });
        return;
      }
      emitMove(orig, dest);
    },
    [emitMove],
  );

  const handlePromotionSelect = useCallback(
    (piece: PromotionPiece) => {
      if (!pendingPromotion) {
        return;
      }
      const { from, to } = pendingPromotion;
      setPendingPromotion(null);
      emitMove(from, to, piece);
    },
    [emitMove, pendingPromotion],
  );

  const handlePromotionCancel = useCallback(() => {
    setPendingPromotion(null);
    resetPosition();
  }, [resetPosition]);

  const buildConfig = useCallback((): Config => {
    const movableColor = !interactive || allowedColor === 'none' ? undefined : allowedColor;
    return {
      fen,
      orientation,
      turnColor,
      check: inCheck,
      lastMove,
      coordinates: showCoordinates,
      highlight: {
        custom: amberSquares,
      },
      animation: {
        enabled: true,
        duration: 180,
      },
      // Premoves are never played, so they are not offered.
      premovable: {
        enabled: false,
      },
      draggable: {
        enabled: interactive,
        showGhost: true,
      },
      selectable: {
        enabled: interactive,
      },
      movable: {
        free: false,
        color: movableColor,
        dests,
        showDests: true,
        events: {
          after: handleAfterMove,
        },
      },
      drawable: {
        enabled: true,
        visible: true,
        autoShapes,
      },
    };
  }, [
    allowedColor,
    amberSquares,
    autoShapes,
    dests,
    fen,
    handleAfterMove,
    inCheck,
    interactive,
    lastMove,
    orientation,
    showCoordinates,
    turnColor,
  ]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    const api = Chessground(el, buildConfig());
    apiRef.current = api;
    return () => {
      api.destroy();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const api = apiRef.current;
    if (!api) {
      return;
    }
    const coordinatesChanged = api.state.coordinates !== showCoordinates;
    const orientationChanged = api.state.orientation !== orientation;
    api.set(buildConfig());
    if (coordinatesChanged && !orientationChanged) {
      api.redrawAll();
    }
  }, [buildConfig, orientation, showCoordinates]);

  useEffect(() => {
    if (!enableKeyboardNavigation || !onNavigate) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const direction = keyToNavigationDirection(event.key);
      if (!direction) {
        return;
      }
      // The board must not move under an open dialog or popover, such as the promotion picker.
      if (
        hasOpenOverlay() ||
        isOwnedKeyTarget(event.target) ||
        isOwnedKeyTarget(document.activeElement)
      ) {
        return;
      }
      const onBoard =
        event.target instanceof Node && shellRef.current?.contains(event.target) === true;
      if (BOARD_FOCUS_KEYS.has(event.key) && !onBoard) {
        return;
      }
      event.preventDefault();
      onNavigate(direction);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboardNavigation, onNavigate]);

  const nextOrientation: BoardOrientation = orientation === 'white' ? 'black' : 'white';

  return (
    <div ref={shellRef} className="chess-board-shell">
      <div
        className="chess-board-stage"
        role="region"
        aria-label={ariaLabel}
        // Focusable, so keyboard players can reach the ArrowUp/Down and Home/End shortcuts.
        tabIndex={enableKeyboardNavigation ? 0 : undefined}
        data-orientation={orientation}
        data-fen={fen}
        data-coordinates={showCoordinates ? 'on' : 'off'}
        data-square-coordinates={showSquareCoordinates ? 'on' : 'off'}
        data-arrows={arrows.map((a) => `${a.orig}${a.dest}`).join(',')}
      >
        <div ref={containerRef} className="cg-wrap magnum-cg-wrap" />
        {showSquareCoordinates && (
          <div className="square-coords-overlay" aria-hidden="true">
            {getDisplaySquares(orientation).map(({ square, shade }) => (
              <span key={square} className={`square-coord ${shade}`} data-square={square}>
                {square}
              </span>
            ))}
          </div>
        )}
        {classificationBadge && (
          <div className="board-badge-overlay">
            <span
              className="board-classification-badge"
              data-classification={classificationBadge.classification}
              data-square={classificationBadge.square}
              role="img"
              aria-label={classificationBadge.classification}
              style={squareToGridPosition(classificationBadge.square, orientation)}
            >
              {MOVE_CLASSIFICATION_SYMBOLS[classificationBadge.classification]}
            </span>
          </div>
        )}
        {pendingPromotion && (
          <PromotionPicker
            color={pendingPromotion.color}
            square={pendingPromotion.to}
            orientation={orientation}
            onSelect={handlePromotionSelect}
            onCancel={handlePromotionCancel}
          />
        )}
      </div>

      {showControls && (
        <div className="board-toolbar" role="toolbar" aria-label="Board controls">
          {showNavigation && (
            <div
              className="toolbar-group board-navigation"
              role="group"
              aria-label="Move navigation"
            >
              <button
                type="button"
                className="quiet-btn nav-step"
                aria-label="Go to start"
                title="Go to start"
                disabled={!canGoBack}
                onClick={() => onNavigate?.('start')}
              >
                <ChevronFirst size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="quiet-btn nav-step"
                aria-label="Previous move"
                title="Previous move"
                disabled={!canGoBack}
                onClick={() => onNavigate?.('prev')}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="quiet-btn nav-step"
                aria-label="Next move"
                title="Next move"
                disabled={!canGoForward}
                onClick={() => onNavigate?.('next')}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="quiet-btn nav-step"
                aria-label="Go to end"
                title="Go to end"
                disabled={!canGoForward}
                onClick={() => onNavigate?.('end')}
              >
                <ChevronLast size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          <div className="toolbar-group board-settings" role="group" aria-label="Board settings">
            <button
              type="button"
              className="quiet-btn"
              aria-label="Flip board"
              onClick={() => onOrientationChange?.(nextOrientation)}
            >
              <FlipVertical2 size={15} aria-hidden="true" />
              <span>Flip</span>
            </button>
            <button
              type="button"
              className="quiet-btn"
              aria-label={showCoordinates ? 'Hide coordinates' : 'Show coordinates'}
              aria-pressed={showCoordinates}
              onClick={() => onToggleCoordinates?.(!showCoordinates)}
            >
              <Hash size={15} aria-hidden="true" />
              <span>Coords</span>
            </button>
            <button
              type="button"
              className="quiet-btn"
              aria-label={
                showSquareCoordinates ? 'Hide square coordinates' : 'Show square coordinates'
              }
              aria-pressed={showSquareCoordinates}
              onClick={() => onToggleSquareCoordinates?.(!showSquareCoordinates)}
            >
              <Grid3x3 size={15} aria-hidden="true" />
              <span>Square Coords</span>
            </button>
            <button
              type="button"
              className="quiet-btn"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={soundEnabled}
              onClick={() => {
                if (soundEnabled) {
                  cancelPendingChessSounds();
                } else {
                  setChessSoundEnabled(true);
                  unlockChessAudio();
                }
                onToggleSound?.(!soundEnabled);
              }}
            >
              {soundEnabled ? (
                <Volume2 size={15} aria-hidden="true" />
              ) : (
                <VolumeX size={15} aria-hidden="true" />
              )}
              <span>Sound</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
