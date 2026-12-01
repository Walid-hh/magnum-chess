import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import type { Key } from 'chessground/types';
import {
  CloudDownload,
  Cpu,
  CornerUpLeft,
  MoveUpRight,
  RotateCcw,
  Swords,
  Upload,
} from 'lucide-react';
import {
  createAnalysisState,
  getCurrentNode,
  getMainLine,
  getPath,
  goToNode,
  isOnMainLine,
  navigate,
  parseAnalysisInput,
  parseFen,
  playMove,
  returnToMainLine,
  type AnalysisState,
} from '../analysis';
import { movesToPgn } from '../bots';
import {
  ChessBoard,
  type BoardClassificationBadge,
  type BoardMoveEvent,
  type NavigationDirection,
} from '../components/board';
import { soundKindFromSan } from '../components/board/boardLogic';
import { Tabs, type TabOption } from '../components/ui/Tabs';
import {
  isTrustedChesscomAvatarUrl,
  type BoardArrow,
  type BoardOrientation,
  type CrossModeHandoff,
  type BoardSquareHighlight,
  type EvaluatedMove,
  type GameReviewRecord,
  type GameSource,
  type MoveClassification,
  type Side,
} from '../domain';
import {
  createStockfishEngine,
  sideToMoveFromFen,
  type EngineAdapter,
  type EngineScore,
  type SideToMove,
} from '../engine';
import {
  createGameImportAdapter,
  IMPORT_PLATFORM_LABELS,
  type GameImportAdapter,
  type ImportedGame,
} from '../import';
import { playChessSound } from '../lib/sound';
import {
  currentRetryMoment,
  isCurrentMomentSolved,
  isRetryDrillComplete,
  mainLineToPgn,
  retryDrillHint,
  retryDrillSides,
  type RetryDrillSide,
} from '../review';
import { getStorageRepository } from '../storage';
import { useAppStore } from '../store/useAppStore';
import { EngineLines } from './analysis/EngineLines';
import { EvaluationBar } from './analysis/EvaluationBar';
import { EvaluationGraph } from './analysis/EvaluationGraph';
import { GameImportPanel } from './analysis/GameImportPanel';
import { GameReviewPanel } from './analysis/GameReviewPanel';
import {
  classifyLiveMove,
  isUnbrokenBookPath,
  reviewedNodes,
  reviewedScore,
  seedReviewedEvals,
  settledPositionEval,
  type CachedPositionEval,
} from './analysis/liveClassification';
import { MoveTree } from './analysis/MoveTree';
import { PlayerBar } from './analysis/PlayerBar';
import {
  computeCapturedMaterial,
  isChesscomSite,
  resolveAnalysisPlayers,
  resolveImportOrientation,
} from './analysis/playerBarLogic';
import { RetryDrillPanel } from './analysis/RetryDrillPanel';
import { useEngineAnalysis } from './analysis/useEngineAnalysis';
import { useGameReview, type GameReviewAvatars } from './analysis/useGameReview';
import { useRetryDrill } from './analysis/useRetryDrill';

export const ANALYSIS_MULTI_PV = 3;
export const ANALYSIS_DEPTH = 22;

export interface AnalysisWorkspaceProps {
  /** Creates the engine for this workspace; it is disposed on unmount. Defaults to Stockfish WASM. */
  engineFactory?: () => EngineAdapter | null;
  /**
   * Creates one engine per Game Review pool worker (2–4 workers, ADR-0002); every worker is
   * disposed when the review ends, is cancelled, or the workspace unmounts.
   */
  reviewEngineFactory?: () => EngineAdapter | null;
  /** Fetches recent public games from Chess.com / Lichess. Defaults to the browser adapter. */
  gameImportAdapter?: GameImportAdapter;
}

const defaultGameImportAdapter = createGameImportAdapter();

type LoaderTab = 'paste' | 'import';

const LOADER_TABS: ReadonlyArray<TabOption<LoaderTab>> = [
  {
    value: 'paste',
    label: (
      <>
        <Upload size={15} aria-hidden="true" />
        <span>Paste PGN / FEN</span>
      </>
    ),
  },
  {
    value: 'import',
    label: (
      <>
        <CloudDownload size={15} aria-hidden="true" />
        <span>Import from Chess.com / Lichess</span>
      </>
    ),
  },
];

type PlayerAvatars = Partial<Record<Side, string>>;

const SIDES: readonly Side[] = ['white', 'black'];

/** An engine score together with the side it is relative to, so it can be shown for another FEN. */
interface HeldEvaluation {
  score: EngineScore;
  sideToMove: SideToMove;
}

/** The Game Review's evaluation of a reviewed move, relative to the side to move after it. */
function reviewedEvaluation(move: EvaluatedMove | null): HeldEvaluation | null {
  // Saved reviews come from IndexedDB, so a corrupt record must not throw here.
  if (!move || typeof move.fen !== 'string') return null;
  const score = reviewedScore(move);
  return score ? { score, sideToMove: sideToMoveFromFen(move.fen) } : null;
}

/** A Game Review needs at least one main-line move. */
function hasMoves(state: AnalysisState): boolean {
  return getMainLine(state.tree).length > 1;
}

function isSamePlayer(first: string | undefined, second: string | undefined): boolean {
  return first !== undefined && first.toLowerCase() === second?.toLowerCase();
}

/** Placement, side to move and castling rights; ignores en-passant notation differences between tools. */
function positionKey(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 3).join(' ');
}

/** Turn a cross-mode handoff into an analysis state, positioned at the handed-off FEN when possible. */
function stateFromHandoff(handoff: CrossModeHandoff): {
  state: AnalysisState | null;
  error: string | null;
} {
  if (handoff.pgn) {
    const parsed = parseAnalysisInput(handoff.pgn);
    if (parsed.ok) {
      const { state } = parsed.value;
      // Prefer the last exact FEN, then the last matching position, so a repeated position
      // (e.g. 1. Nf3 Nf6 2. Ng1 Ng8) opens at its latest occurrence instead of the start.
      const line = getMainLine(state.tree);
      const wanted = handoff.fen.trim().replace(/\s+/g, ' ');
      const target =
        [...line].reverse().find((node) => node.fen === wanted) ??
        [...line].reverse().find((node) => positionKey(node.fen) === positionKey(wanted));
      return { state: target ? goToNode(state, target.id) : state, error: null };
    }
  }
  const fen = parseFen(handoff.fen);
  if (!fen.ok) {
    return { state: null, error: fen.error };
  }
  return { state: createAnalysisState(fen.value, { SetUp: '1', FEN: fen.value }), error: null };
}

export function AnalysisWorkspace({
  engineFactory = createStockfishEngine,
  reviewEngineFactory = createStockfishEngine,
  gameImportAdapter = defaultGameImportAdapter,
}: AnalysisWorkspaceProps = {}) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const handoff = useAppStore((s) => s.handoff);
  const clearHandoff = useAppStore((s) => s.clearHandoff);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);

  const [orientation, setOrientation] = useState<BoardOrientation>(
    preferences.defaultBoardOrientation,
  );
  const [analysis, setAnalysis] = useState<AnalysisState>(() => createAnalysisState());
  const [inputText, setInputText] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [loadedLabel, setLoadedLabel] = useState<string | null>(null);
  const [loadedSource, setLoadedSource] = useState<GameSource | undefined>(undefined);
  const [importedUsername, setImportedUsername] = useState<string | null>(null);
  const [loaderTab, setLoaderTab] = useState<LoaderTab>('paste');
  const [engineEnabled, setEngineEnabled] = useState(true);
  const [showBestMove, setShowBestMove] = useState(true);
  const [engine, setEngine] = useState<EngineAdapter | null>(null);
  const [engineChecked, setEngineChecked] = useState(false);
  /** Session-scoped: once anything is loaded, Load a game moves to the bottom of the right rail. */
  const [hasLoadedGame, setHasLoadedGame] = useState(false);
  /** Last live evaluation, shown while the next position's search has not produced a line yet. */
  const [heldEval, setHeldEval] = useState<HeldEvaluation | null>(null);
  const [importedGame, setImportedGame] = useState<ImportedGame | null>(null);
  /** Avatars looked up for the game on the board; a saved Game Review carries its own. */
  const [avatars, setAvatars] = useState<PlayerAvatars>({});
  /** Session cache by lower-cased username; `undefined` remembers a player without an avatar. */
  const avatarCacheRef = useRef(new Map<string, string | undefined>());
  const avatarRequestRef = useRef<AbortController | null>(null);
  /** Move Classifications of moves explored live, and the evaluations they are derived from. */
  const [liveClassifications, setLiveClassifications] = useState<
    Record<string, MoveClassification>
  >({});
  const livePositionEvalsRef = useRef(new Map<string, CachedPositionEval>());
  const liveBrilliantSoundedRef = useRef(new Set<string>());
  /** False after backward navigation or load so settling on a Brilliant node stays quiet then. */
  const liveBrilliantEligibleRef = useRef(false);
  const storage = useMemo(() => getStorageRepository(), []);
  const gameReview = useGameReview(reviewEngineFactory, storage);
  /**
   * Bumped whenever the game on the board is replaced (and on unmount), so a saved Game Review
   * still being read never overwrites a newer position.
   */
  const loadGenerationRef = useRef(0);
  const { open: openReview, close: closeReview, patch: patchReview, run: runReview } = gameReview;

  /** Remember which positions were solved so the Training Hub can track Retry Drill progress. */
  const handleDrillSolved = useCallback(
    (review: GameReviewRecord, solvedPlies: number[]) => {
      void patchReview(review, (base) => {
        const plies = new Set([...base.retryCompletedPlies, ...solvedPlies]);
        return {
          ...base,
          retryCompletedPlies: [...plies].sort((a, b) => a - b),
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [patchReview],
  );
  const retryDrill = useRetryDrill(reviewEngineFactory, handleDrillSolved);
  const { start: startDrill, exit: exitDrill } = retryDrill;
  const drillState = retryDrill.state;
  const drillMoment = drillState ? currentRetryMoment(drillState) : null;
  const drillActive = drillState !== null && !isRetryDrillComplete(drillState);

  useEffect(() => {
    const created = engineFactory();
    setEngine(created);
    setEngineChecked(true);
    return () => {
      created?.dispose();
    };
  }, [engineFactory]);

  useEffect(() => () => avatarRequestRef.current?.abort(), []);
  useEffect(
    () => () => {
      loadGenerationRef.current += 1;
    },
    [],
  );

  /** Forget everything tied to the replaced game. Node ids repeat between trees. */
  const resetGameSession = useCallback(() => {
    loadGenerationRef.current += 1;
    avatarRequestRef.current?.abort();
    avatarRequestRef.current = null;
    setAvatars({});
    setImportedGame(null);
    setLiveClassifications({});
    livePositionEvalsRef.current.clear();
    liveBrilliantSoundedRef.current.clear();
    liveBrilliantEligibleRef.current = false;
  }, []);

  /** Look up both players' Chess.com avatars; returns the ones already cached. */
  const loadAvatars = useCallback(
    (usernames: Partial<Record<Side, string>>): GameReviewAvatars => {
      const controller = new AbortController();
      avatarRequestRef.current = controller;
      const cached: PlayerAvatars = {};
      for (const side of SIDES) {
        const username = usernames[side]?.trim();
        if (!username || username === '?' || !gameImportAdapter.fetchPlayerAvatar) continue;
        const key = username.toLowerCase();
        if (avatarCacheRef.current.has(key)) {
          cached[side] = avatarCacheRef.current.get(key);
          continue;
        }
        void gameImportAdapter
          .fetchPlayerAvatar('chesscom', username, { signal: controller.signal })
          .catch(() => undefined)
          .then((url) => {
            if (controller.signal.aborted) return;
            const trusted = isTrustedChesscomAvatarUrl(url) ? url : undefined;
            avatarCacheRef.current.set(key, trusted);
            if (trusted) setAvatars((prev) => ({ ...prev, [side]: trusted }));
          });
      }
      setAvatars(cached);
      return { whiteAvatarUrl: cached.white, blackAvatarUrl: cached.black };
    },
    [gameImportAdapter],
  );

  /** Show a saved Game Review: load its game onto the board and label its moves. */
  const showReview = useCallback(
    (review: GameReviewRecord) => {
      const parsed = parseAnalysisInput(review.pgn);
      if (!parsed.ok) {
        setInputError(`This saved Game Review has an unreadable PGN: ${parsed.error}`);
        return;
      }
      exitDrill();
      resetGameSession();
      setAnalysis(parsed.value.state);
      setHasLoadedGame(true);
      setInputError(null);
      setLoadedLabel(`Opened Game Review: ${review.title}`);
      setLoadedSource(review.source);
      setHeldEval(null);
      openReview(review);
    },
    [openReview, exitDrill, resetGameSession],
  );

  /** Start a Retry Drill on the shown Game Review for `side`. */
  const handleStartDrill = useCallback(
    (review: GameReviewRecord, side: RetryDrillSide) => {
      if (!startDrill(review, side)) {
        setInputError(
          'This Game Review has no Inaccuracies, Mistakes, Misses or Blunders to retry.',
        );
      }
    },
    [startDrill],
  );

  // Face the board toward whoever has to find the better move.
  const drillSide = drillMoment?.side;
  useEffect(() => {
    if (drillSide) setOrientation(drillSide);
  }, [drillSide]);

  useEffect(() => {
    // Handoffs this workspace sends (Spar vs. Bot) are not for it.
    if (!handoff || handoff.sourceWorkspace === 'analysis') return;
    if (handoff.targetWorkspace && handoff.targetWorkspace !== 'analysis') return;
    if (handoff.reviewId) {
      const { reviewId, startRetryDrill } = handoff;
      clearHandoff();
      const generation = ++loadGenerationRef.current;
      void storage
        .getGameReview(reviewId)
        .catch(() => null)
        .then((review) => {
          if (loadGenerationRef.current !== generation) return;
          if (!review) {
            setInputError('That saved Game Review could not be found.');
            return;
          }
          showReview(review);
          if (startRetryDrill) handleStartDrill(review, startRetryDrill);
        });
      return;
    }
    const { state, error } = stateFromHandoff(handoff);
    if (state) {
      // A handed-off position replaces whatever was shown: no stale drill, review or import.
      exitDrill();
      closeReview();
      resetGameSession();
      setImportedUsername(null);
      setLoadedSource(undefined);
      setAnalysis(state);
      setHasLoadedGame(true);
      setHeldEval(null);
      setLoadedLabel(handoff.label ?? 'Position handed off from another workspace');
      // A finished Bot game arrives ready to review.
      if (handoff.sourceWorkspace === 'bots' && hasMoves(state)) {
        void runReview(mainLineToPgn(state.tree));
      }
    }
    setInputError(error);
    if (handoff.orientation) {
      setOrientation(handoff.orientation);
    }
    clearHandoff();
  }, [
    handoff,
    clearHandoff,
    storage,
    showReview,
    handleStartDrill,
    exitDrill,
    closeReview,
    runReview,
    resetGameSession,
  ]);

  const current = getCurrentNode(analysis);
  const fen = current.fen;
  const sideToMove = sideToMoveFromFen(fen);
  const onMainLine = isOnMainLine(analysis.tree, analysis.currentId);
  const canGoBack = current.parentId !== null;
  const canGoForward = current.children.length > 0;

  // Live engine lines would give the Retry Drill answer away, so they pause during a drill. They
  // also pause while a Game Review runs so the review's worker pool gets the CPU cores.
  const reviewRunning = gameReview.status === 'running';
  const engineState = useEngineAnalysis(engine, fen, {
    enabled: engineEnabled && !drillActive && !reviewRunning,
    multiPv: ANALYSIS_MULTI_PV,
    depth: ANALYSIS_DEPTH,
  });
  const topLine = engineState.lines[0];
  const depth = engineState.lines.reduce((max, line) => Math.max(max, line.depth), 0);

  // Shallow best moves flicker between candidates, so the arrow waits for the full search depth
  // (or a search that ended early, e.g. a forced mate).
  const engineDone = engineState.status === 'done';
  const arrows = useMemo<BoardArrow[]>(() => {
    const best = topLine?.pv[0];
    if (!showBestMove || !best || !(topLine.depth >= ANALYSIS_DEPTH || engineDone)) return [];
    return [{ orig: best.slice(0, 2) as Key, dest: best.slice(2, 4) as Key, brush: 'green' }];
  }, [showBestMove, topLine, engineDone]);

  useEffect(() => {
    if (topLine) {
      setHeldEval({ score: topLine.score, sideToMove: sideToMoveFromFen(engineState.fen) });
    }
  }, [topLine, engineState.fen]);

  const reviewed = useMemo(
    () => reviewedNodes(analysis, gameReview.review),
    [analysis, gameReview.review],
  );
  const reviewedEvals = useMemo(
    () => seedReviewedEvals(analysis, gameReview.review),
    [analysis, gameReview.review],
  );
  const classifications = useMemo(() => {
    const out: Record<string, MoveClassification> = { ...liveClassifications };
    for (const [nodeId, move] of reviewed) out[nodeId] = move.classification;
    return out;
  }, [reviewed, liveClassifications]);

  // Label the shown move: Book at once, anything else when the running live search has settled.
  const liveSearchActive =
    engineEnabled && !drillActive && !reviewRunning && engineState.fen === fen;
  useEffect(() => {
    const settled = liveSearchActive
      ? settledPositionEval(fen, engineState.lines, engineState.status === 'done')
      : null;
    if (settled) livePositionEvalsRef.current.set(current.id, settled);

    const { id, move, parentId } = current;
    const parent = parentId ? analysis.tree.nodes[parentId] : undefined;
    if (!move || !parent || reviewed.has(id) || liveClassifications[id]) return;
    const record = (classification: MoveClassification) =>
      setLiveClassifications((prev) => ({ ...prev, [id]: classification }));

    if (isUnbrokenBookPath(analysis.tree, id)) {
      record('Book');
      return;
    }
    const before = livePositionEvalsRef.current.get(parent.id) ?? reviewedEvals.get(parent.id);
    if (!settled || !before) return;

    const earlier = parent.parentId ? analysis.tree.nodes[parent.parentId] : undefined;
    const previous =
      earlier && parent.move
        ? {
            fenBefore: earlier.fen,
            uci: parent.move.uci,
            // Only a Mistake or Blunder changes the result, so an unlabelled move counts as neutral.
            classification: classifications[parent.id] ?? 'Good',
          }
        : undefined;
    const classification = classifyLiveMove(
      parent,
      { ...current, move },
      before,
      settled.score,
      previous,
    );
    record(classification);
    if (
      classification === 'Brilliant' &&
      liveBrilliantEligibleRef.current &&
      !liveBrilliantSoundedRef.current.has(id)
    ) {
      liveBrilliantSoundedRef.current.add(id);
      if (preferences.soundEnabled) playChessSound('brilliant', true);
    }
  }, [
    analysis.tree,
    current,
    fen,
    liveSearchActive,
    engineState.lines,
    engineState.status,
    reviewed,
    reviewedEvals,
    classifications,
    liveClassifications,
    preferences.soundEnabled,
  ]);

  // Avatars can resolve after the Game Review was saved, so add them to its record then.
  // A headerless imported PGN takes its player names from the imported game.
  const whiteName = analysis.tree.headers.White ?? importedGame?.white.username;
  const blackName = analysis.tree.headers.Black ?? importedGame?.black.username;
  useEffect(() => {
    const review = gameReview.review;
    if (!review) return;
    void patchReview(review, (base) => {
      // A record without a player name only matches the exact game on the board.
      const belongsTo = (player: string | undefined, name: string | undefined) =>
        isSamePlayer(player, name) || (!player && base.pgn === mainLineToPgn(analysis.tree));
      const whiteAvatarUrl =
        !base.whiteAvatarUrl && avatars.white && belongsTo(base.whitePlayer, whiteName)
          ? avatars.white
          : undefined;
      const blackAvatarUrl =
        !base.blackAvatarUrl && avatars.black && belongsTo(base.blackPlayer, blackName)
          ? avatars.black
          : undefined;
      if (!whiteAvatarUrl && !blackAvatarUrl) return null;
      return {
        ...base,
        ...(whiteAvatarUrl ? { whiteAvatarUrl } : {}),
        ...(blackAvatarUrl ? { blackAvatarUrl } : {}),
      };
    });
  }, [gameReview.review, avatars, analysis.tree, whiteName, blackName, patchReview]);
  const activeReviewedMove = reviewed.get(analysis.currentId) ?? null;
  const liveEval = topLine && engineState.fen === fen ? { score: topLine.score, sideToMove } : null;
  const reviewEval =
    gameReview.review || reviewRunning ? reviewedEvaluation(activeReviewedMove) : null;
  // The held live evaluation only bridges searches of a running engine; a Retry Drill board,
  // a switched-off engine or a finished search with no lines (checkmate/stalemate) never uses it.
  const heldEvalUsable =
    engineEnabled && !(engineState.status === 'done' && engineState.lines.length === 0);
  const barEval = drillMoment
    ? null
    : heldEvalUsable
      ? (liveEval ?? reviewEval ?? heldEval)
      : (liveEval ?? reviewEval);
  const reviewedMoves = useMemo(() => [...reviewed.values()], [reviewed]);
  const mainLineMoveCount = getMainLine(analysis.tree).length - 1;

  const retrySides = useMemo<Side[]>(
    () => (gameReview.review ? retryDrillSides(gameReview.review) : []),
    [gameReview.review],
  );
  const preferredDrillSide = useMemo<Side | undefined>(() => {
    const review = gameReview.review;
    if (!review || !importedUsername) return undefined;
    const name = importedUsername.toLowerCase();
    if (review.whitePlayer?.toLowerCase() === name) return 'white';
    if (review.blackPlayer?.toLowerCase() === name) return 'black';
    return undefined;
  }, [gameReview.review, importedUsername]);

  // Retry Drill board: the mistake position, the attempt being judged, or the accepted move.
  const drillAttempt = drillState?.lastAttempt ?? null;
  const drillSolved = drillState ? isCurrentMomentSolved(drillState) : false;
  const drillFen = drillMoment
    ? (retryDrill.pendingFen ??
      (drillSolved && drillAttempt?.fenAfter ? drillAttempt.fenAfter : drillMoment.fenBefore))
    : null;
  const drillHint = useMemo(() => (drillState ? retryDrillHint(drillState) : {}), [drillState]);
  const drillArrows = useMemo<BoardArrow[]>(
    () =>
      drillHint.arrow
        ? [{ orig: drillHint.arrow.from as Key, dest: drillHint.arrow.to as Key, brush: 'green' }]
        : [],
    [drillHint],
  );
  const drillHighlights = useMemo<BoardSquareHighlight[]>(
    () =>
      drillHint.square && !drillHint.arrow
        ? [{ square: drillHint.square as Key, brush: 'yellow' }]
        : [],
    [drillHint],
  );
  const drillLastMove = useMemo<[Key, Key] | undefined>(() => {
    const uci = drillSolved ? drillAttempt?.uci : undefined;
    return uci ? [uci.slice(0, 2) as Key, uci.slice(2, 4) as Key] : undefined;
  }, [drillSolved, drillAttempt]);
  const { attempt: drillAttemptMove } = retryDrill;
  const handleDrillMove = useCallback(
    (move: BoardMoveEvent) => drillAttemptMove(move.uci, move.fen),
    [drillAttemptMove],
  );

  const lastMove = useMemo<[Key, Key] | undefined>(
    () => (current.move ? [current.move.from, current.move.to] : undefined),
    [current.move],
  );

  const handleBoardMove = useCallback((move: BoardMoveEvent) => {
    liveBrilliantEligibleRef.current = true;
    setAnalysis(
      (prev) => playMove(prev, { from: move.from, to: move.to, promotion: move.promotion }) ?? prev,
    );
  }, []);

  /**
   * Cue for a step or jump, describing the move that led to the position now shown. Arriving
   * forward or directly on a Brilliant move layers its own cue on top.
   */
  const playStepSound = useCallback(
    (next: AnalysisState, allowBrilliant: boolean) => {
      if (next.currentId === analysis.currentId) return;
      const san = getCurrentNode(next).move?.san ?? '';
      playChessSound(soundKindFromSan(san), preferences.soundEnabled);
      if (
        allowBrilliant &&
        preferences.soundEnabled &&
        classifications[next.currentId] === 'Brilliant'
      ) {
        playChessSound('brilliant', true);
      }
    },
    [analysis.currentId, classifications, preferences.soundEnabled],
  );

  const handlePlayUci = useCallback(
    (uci: string) => {
      const move = {
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci.length === 5 ? { promotion: uci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
      };
      liveBrilliantEligibleRef.current = true;
      const next = playMove(analysis, move);
      if (next) playStepSound(next, true);
      setAnalysis((prev) => playMove(prev, move) ?? prev);
    },
    [analysis, playStepSound],
  );

  const handleNavigate = useCallback(
    (direction: NavigationDirection) => {
      liveBrilliantEligibleRef.current = direction === 'next';
      if (direction === 'prev' || direction === 'next') {
        playStepSound(navigate(analysis, direction), direction === 'next');
      }
      setAnalysis((prev) => navigate(prev, direction));
    },
    [analysis, playStepSound],
  );

  const handleSelectNode = (id: string) => {
    liveBrilliantEligibleRef.current = true;
    playStepSound(goToNode(analysis, id), true);
    setAnalysis((prev) => goToNode(prev, id));
  };

  /** Jump to a main-line ply picked on the Evaluation Graph. */
  const handleSelectPly = (ply: number) => {
    const target = getMainLine(analysis.tree).find((node) => node.ply === ply);
    if (target) handleSelectNode(target.id);
  };

  // Player bars follow the board, including the position of a Retry Drill.
  const material = computeCapturedMaterial(drillFen ?? fen);
  const players = resolveAnalysisPlayers({
    headers: analysis.tree.headers,
    review: gameReview.review,
    importedGame,
    whiteAvatarUrl: avatars.white,
    blackAvatarUrl: avatars.black,
  });
  const bottomSide: Side = orientation;
  const topSide: Side = orientation === 'white' ? 'black' : 'white';

  const currentClassification = classifications[current.id];
  const classificationBadge: BoardClassificationBadge | null =
    !drillFen && current.move && currentClassification
      ? { square: current.move.to, classification: currentClassification }
      : null;

  const handleRunReview = () => {
    const pgn = mainLineToPgn(analysis.tree);
    void runReview(pgn, loadedSource, {
      whiteAvatarUrl: players.white.avatarUrl,
      blackAvatarUrl: players.black.avatarUrl,
    });
  };

  const handleLoad = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseAnalysisInput(inputText);
    if (!parsed.ok) {
      setInputError(parsed.error);
      return;
    }
    const { kind, state } = parsed.value;
    exitDrill();
    resetGameSession();
    setAnalysis(state);
    setHasLoadedGame(true);
    setInputError(null);
    setLoadedSource(kind === 'fen' ? 'fen' : 'pgn');
    setImportedUsername(null);
    setHeldEval(null);
    closeReview();
    const { White: white, Black: black, Site: site } = state.tree.headers;
    const knownAvatars = isChesscomSite(site) ? loadAvatars({ white, black }) : {};
    setLoadedLabel(
      kind === 'fen'
        ? 'Loaded FEN position'
        : white && black
          ? `Loaded PGN: ${white} vs ${black}`
          : 'Loaded PGN game',
    );
    if (kind !== 'fen' && hasMoves(state)) {
      void runReview(mainLineToPgn(state.tree), 'pgn', knownAvatars);
    }
  };

  const handleImportGame = (game: ImportedGame, username: string) => {
    const parsed = parseAnalysisInput(game.pgn);
    if (!parsed.ok) {
      setInputError(
        `That ${IMPORT_PLATFORM_LABELS[game.platform]} game has an unreadable PGN: ${parsed.error}`,
      );
      return;
    }
    const { state } = parsed.value;
    exitDrill();
    resetGameSession();
    setAnalysis(state);
    setImportedGame(game);
    const importOrientation = resolveImportOrientation(game, username);
    if (importOrientation) setOrientation(importOrientation);
    const knownAvatars =
      game.platform === 'chesscom'
        ? loadAvatars({ white: game.white.username, black: game.black.username })
        : {};
    setHasLoadedGame(true);
    setInputError(null);
    setLoadedSource(game.platform);
    setImportedUsername(username);
    setHeldEval(null);
    closeReview();
    setLoadedLabel(
      `Imported from ${IMPORT_PLATFORM_LABELS[game.platform]}: ${game.white.username} vs ${game.black.username}`,
    );
    if (hasMoves(state)) {
      void runReview(mainLineToPgn(state.tree), game.platform, knownAvatars);
    }
  };

  const handleSpar = () => {
    const path = getPath(analysis.tree, analysis.currentId);
    const sans = path.flatMap((node) => (node.move ? [node.move.san] : []));
    navigateWithHandoff('bots', {
      fen,
      pgn: movesToPgn(path[0]?.fen ?? fen, sans),
      orientation,
      sourceWorkspace: 'analysis',
      label: loadedLabel ?? 'Analysis position',
    });
  };

  const handleReset = () => {
    exitDrill();
    resetGameSession();
    setLoadedSource(undefined);
    setImportedUsername(null);
    setAnalysis(createAnalysisState());
    setInputError(null);
    setLoadedLabel(null);
    setHeldEval(null);
    closeReview();
  };

  const handleToggleEngine = () => {
    // Turning the engine off with no review to fall back on returns the bar to neutral.
    if (engineEnabled && !gameReview.review && !reviewRunning) setHeldEval(null);
    setEngineEnabled((on) => !on);
  };

  // A search in progress keeps the Engine lines rows in place instead of collapsing to a message.
  // (The Engine lines card is hidden entirely while a Retry Drill is shown.)
  const showEnginePlaceholders =
    engineChecked && !reviewRunning && engineState.status === 'thinking';
  const engineMessage =
    reviewRunning && engineEnabled
      ? 'Live engine lines pause while the Game Review runs.'
      : !engineChecked
        ? 'Starting Stockfish…'
        : engineState.status === 'unavailable'
          ? 'Stockfish is unavailable in this browser (Web Workers or WebAssembly are missing).'
          : engineState.status === 'off'
            ? 'Engine is off. Turn it on to see live lines.'
            : engineState.status === 'error'
              ? `Engine error: ${engineState.error ?? 'unknown error'}`
              : engineState.status === 'done'
                ? 'No legal moves in this position.'
                : 'Stockfish is thinking…';

  const loadCard = (
    <section className="surface-card grid gap-3" aria-labelledby="load-heading">
      <div>
        <span className="eyebrow">Import</span>
        <h2 id="load-heading" className="text-xl">
          Load a game
        </h2>
      </div>
      <Tabs
        tabs={LOADER_TABS}
        value={loaderTab}
        onChange={setLoaderTab}
        idPrefix="loader"
        aria-label="Game source"
        className="ref-tabs ref-tabs-inline"
      />
      <form
        className="grid gap-3"
        onSubmit={handleLoad}
        hidden={loaderTab !== 'paste'}
        role="tabpanel"
        id="loader-panel-paste"
        aria-labelledby="loader-tab-paste"
      >
        <label className="grid gap-1.5 text-sm">
          <span className="text-[var(--muted)]">Paste a PGN game or a FEN position</span>
          <textarea
            className="analysis-input"
            rows={5}
            value={inputText}
            spellCheck={false}
            aria-invalid={inputError ? true : undefined}
            aria-describedby={inputError ? 'analysis-input-error' : undefined}
            placeholder={
              '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *\n— or —\nrnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'
            }
            onChange={(event) => setInputText(event.target.value)}
          />
        </label>
        {inputError && (
          <p
            id="analysis-input-error"
            role="alert"
            className="feedback tone-text text-sm"
            data-tone="danger"
          >
            {inputError}
          </p>
        )}
        {!inputError && loadedLabel && (
          <p role="status" className="feedback tone-text text-sm" data-tone="success">
            {loadedLabel}
          </p>
        )}
        <div>
          <button type="submit" className="primary-btn">
            <Upload size={15} aria-hidden="true" />
            <span>Load</span>
          </button>
        </div>
      </form>
      <div
        role="tabpanel"
        id="loader-panel-import"
        aria-labelledby="loader-tab-import"
        hidden={loaderTab !== 'import'}
      >
        <GameImportPanel adapter={gameImportAdapter} onSelectGame={handleImportGame} />
        {!inputError && loadedLabel && (
          <p role="status" className="feedback tone-text mt-3 text-sm" data-tone="success">
            {loadedLabel}
          </p>
        )}
        {inputError && (
          <p role="alert" className="feedback tone-text mt-3 text-sm" data-tone="danger">
            {inputError}
          </p>
        )}
      </div>
    </section>
  );

  const engineCard = drillState ? null : (
    <section className="surface-card grid gap-3" aria-labelledby="engine-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="eyebrow">Stockfish 18 · lite WASM</span>
          <h2 id="engine-heading" className="text-xl">
            Engine lines
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="secondary-btn"
            aria-pressed={engineEnabled}
            disabled={!engine}
            onClick={handleToggleEngine}
          >
            <Cpu size={15} aria-hidden="true" />
            <span>Engine</span>
          </button>
          <button
            type="button"
            className="secondary-btn"
            aria-pressed={showBestMove}
            onClick={() => setShowBestMove((on) => !on)}
          >
            <MoveUpRight size={15} aria-hidden="true" />
            <span>Best-move arrow</span>
          </button>
        </div>
      </div>
      <p className="text-xs text-[var(--muted)]" aria-live="polite">
        {engineState.status === 'thinking' || engineState.status === 'done'
          ? depth > 0
            ? `Depth ${depth}${engineState.status === 'done' ? ' · complete' : ''}`
            : 'Starting search…'
          : ' '}
      </p>
      <EngineLines
        fen={fen}
        sideToMove={sideToMove}
        lines={engineState.lines}
        multiPv={ANALYSIS_MULTI_PV}
        onPlayMove={handlePlayUci}
        loading={showEnginePlaceholders}
        emptyMessage={engineMessage}
      />
    </section>
  );

  const reviewCard = drillState ? (
    <RetryDrillPanel controller={retryDrill} />
  ) : (
    <GameReviewPanel
      controller={gameReview}
      canRun={mainLineMoveCount > 0}
      onRun={handleRunReview}
      onOpenSaved={showReview}
      activeMove={activeReviewedMove}
      retrySides={retrySides}
      preferredRetrySide={preferredDrillSide}
      onStartRetryDrill={(side) => {
        if (gameReview.review) handleStartDrill(gameReview.review, side);
      }}
    />
  );

  const movesCard = (
    <section className="surface-card grid gap-3" aria-labelledby="moves-heading">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="eyebrow">Move List</span>
          <h2 id="moves-heading" className="text-xl">
            Game &amp; variations
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="secondary-btn" onClick={handleSpar}>
            <Swords size={15} aria-hidden="true" />
            <span>Spar vs. Bot</span>
          </button>
          <button type="button" className="secondary-btn" onClick={handleReset}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>New board</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="secondary-btn"
          disabled={onMainLine}
          onClick={() => setAnalysis((prev) => returnToMainLine(prev))}
        >
          <CornerUpLeft size={15} aria-hidden="true" />
          <span>Back to main line</span>
        </button>
      </div>

      <MoveTree
        tree={analysis.tree}
        currentId={analysis.currentId}
        onSelect={handleSelectNode}
        classifications={classifications}
      />

      <div className="border-t border-[var(--line)] pt-3">
        <span className="eyebrow block">Current FEN</span>
        <code className="mt-1 block break-all rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--well)] px-3 py-2.5 font-mono text-xs text-[var(--muted)]">
          {fen}
        </code>
      </div>
    </section>
  );

  // Before anything is loaded, Load a game leads the rail; afterwards analysis leads and it sits last.
  const loadFirst = !hasLoadedGame && !drillState;
  const analysisCards: { key: string; card: ReactNode }[] = [
    { key: 'engine', card: engineCard },
    { key: 'review', card: reviewCard },
    { key: 'moves', card: movesCard },
  ];
  const railCards = loadFirst
    ? [{ key: 'load', card: loadCard }, ...analysisCards]
    : [...analysisCards, { key: 'load', card: loadCard }];

  return (
    <div className="grid gap-3.5">
      <header className="workspace-head">
        <h1>Analysis</h1>
        <p className="workspace-head-meta">
          Paste a PGN or FEN, explore side variations, and step through with ← / → / ↑ / ↓.
        </p>
      </header>

      <div className="board-layout analysis-layout">
        <div className="analysis-board-row">
          <PlayerBar
            key={topSide}
            position="top"
            player={players[topSide]}
            material={material[topSide]}
          />
          <EvaluationBar
            score={barEval?.score ?? null}
            sideToMove={barEval?.sideToMove ?? sideToMove}
            orientation={orientation}
          />
          <ChessBoard
            fen={drillFen ?? fen}
            orientation={orientation}
            lastMove={drillFen ? drillLastMove : lastMove}
            arrows={drillFen ? drillArrows : arrows}
            highlights={drillFen ? drillHighlights : []}
            interactive={!drillFen || (!drillSolved && retryDrill.pendingFen === null)}
            allowedColor={drillMoment ? drillMoment.side : 'both'}
            showCoordinates={preferences.showCoordinates}
            showSquareCoordinates={preferences.showSquareCoordinates}
            classificationBadge={classificationBadge}
            soundEnabled={preferences.soundEnabled}
            enableKeyboardNavigation={!drillFen}
            showControls
            showNavigation={!drillFen}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            onMove={drillFen ? handleDrillMove : handleBoardMove}
            onNavigate={handleNavigate}
            onOrientationChange={setOrientation}
            onToggleCoordinates={(next) => void setShowCoordinates(next)}
            onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
            onToggleSound={(next) => void setSoundEnabled(next)}
          />
          <PlayerBar
            key={bottomSide}
            position="bottom"
            player={players[bottomSide]}
            material={material[bottomSide]}
          />
          {reviewedMoves.length > 0 && (
            <div className="analysis-graph-row">
              <EvaluationGraph
                moves={reviewedMoves}
                activePly={activeReviewedMove?.ply ?? null}
                onSelectPly={handleSelectPly}
              />
            </div>
          )}
        </div>

        <div className="grid min-w-0 gap-4">
          {/* One keyed list so reordering moves Load a game instead of remounting its import state. */}
          {railCards.map(({ key, card }) => (card ? <Fragment key={key}>{card}</Fragment> : null))}
        </div>
      </div>
    </div>
  );
}
