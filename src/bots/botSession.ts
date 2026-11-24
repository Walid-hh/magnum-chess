import { Chess, type Move } from 'chess.js';
import { STARTING_FEN, type PromotionPiece, type Side } from '../domain';
import type { BotEngine, BotProfile } from './types';

export type SideChoice = Side | 'random';

export type GameOverReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient-material'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'resignation';

export interface GameResult {
  /** Winning side, or null for a draw. */
  winner: Side | null;
  reason: GameOverReason;
}

export type BotSessionStatus = 'player-turn' | 'bot-turn' | 'game-over';

export interface BotSessionMove {
  san: string;
  uci: string;
  /** Position after the move. */
  fen: string;
  /** `history` moves were handed off before the match began and cannot be taken back. */
  by: 'player' | 'bot' | 'history';
}

export interface BotSessionState {
  bot: BotProfile;
  playerSide: Side;
  /** Position the move list starts from (before any handed-off history). */
  initialFen: string;
  moves: BotSessionMove[];
  /** Number of leading `moves` that were handed off rather than played in this match. */
  historyLength: number;
  status: BotSessionStatus;
  result: GameResult | null;
  /** Where a sparring position came from, e.g. an Opening Course Line name. */
  label?: string;
}

export interface StartBotSessionOptions {
  bot: BotProfile;
  side: SideChoice;
  /** Start from this position instead of the initial position. */
  fen?: string;
  /** Moves leading to `fen` (or the start position when `fen` is omitted), kept as the game's history. */
  pgn?: string;
  label?: string;
  /** Random source in [0, 1) for resolving `side: 'random'`. Defaults to `Math.random`. */
  random?: () => number;
}

export type MoveSubmission = string | { from: string; to: string; promotion?: PromotionPiece };

export class InvalidStartPositionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidStartPositionError';
  }
}

const RESULT_TEXT = { white: '1-0', black: '0-1', draw: '1/2-1/2' } as const;

/** Placement, side to move and castling rights; ignores en-passant notation differences between tools. */
function positionKey(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 3).join(' ');
}

function toSessionMove(move: Move, by: BotSessionMove['by']): BotSessionMove {
  return { san: move.san, uci: move.lan, fen: move.after, by };
}

function sideToMove(chess: Chess): Side {
  return chess.turn() === 'w' ? 'white' : 'black';
}

function opposite(side: Side): Side {
  return side === 'white' ? 'black' : 'white';
}

function loadChess(fen: string): Chess | null {
  try {
    return new Chess(fen);
  } catch {
    return null;
  }
}

/** Resolve the start position and handed-off history from a FEN and/or PGN. */
/**
 * Index of the position in `fens` the handoff points at: the last exact FEN match first, then the
 * last placement/side/castling match, so a repeated position resolves to its latest occurrence.
 */
function lastMatchingPosition(fens: readonly string[], fen: string): number {
  const target = fen.trim().replace(/\s+/g, ' ');
  for (let i = fens.length - 1; i >= 0; i--) {
    if (fens[i] === target) return i;
  }
  for (let i = fens.length - 1; i >= 0; i--) {
    if (positionKey(fens[i] as string) === positionKey(target)) return i;
  }
  return -1;
}

function resolveStart(
  fen?: string,
  pgn?: string,
): { initialFen: string; history: BotSessionMove[] } {
  if (pgn?.trim()) {
    const chess = new Chess();
    try {
      chess.loadPgn(pgn);
    } catch {
      chess.reset();
    }
    const initialFen = chess.getHeaders().FEN ?? STARTING_FEN;
    const played = chess.history({ verbose: true });
    if (played.length > 0 || chess.getHeaders().FEN) {
      if (!fen) {
        return { initialFen, history: played.map((m) => toSessionMove(m, 'history')) };
      }
      // Keep the history up to the handed-off position; ignore a PGN that never reaches it.
      const positions = [initialFen, ...played.map((m) => m.after)];
      const reached = lastMatchingPosition(positions, fen);
      if (reached >= 0) {
        return {
          initialFen,
          history: played.slice(0, reached).map((m) => toSessionMove(m, 'history')),
        };
      }
    }
  }
  if (!fen) return { initialFen: STARTING_FEN, history: [] };
  const chess = loadChess(fen.trim());
  if (!chess) throw new InvalidStartPositionError(`Invalid FEN: ${fen}`);
  return { initialFen: chess.fen(), history: [] };
}

/** Replay the session's moves so chess.js can see repetition and fifty-move history. */
function replay(state: Pick<BotSessionState, 'initialFen' | 'moves'>): Chess {
  const chess = new Chess(state.initialFen);
  for (const move of state.moves) chess.move(move.san);
  return chess;
}

function detectResult(chess: Chess): GameResult | null {
  if (chess.isCheckmate()) return { winner: opposite(sideToMove(chess)), reason: 'checkmate' };
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient-material' };
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'threefold-repetition' };
  if (chess.isDrawByFiftyMoves()) return { winner: null, reason: 'fifty-move-rule' };
  return null;
}

/** Recompute status and result from the move list. */
function settle(state: BotSessionState, chess: Chess = replay(state)): BotSessionState {
  const result = detectResult(chess);
  if (result) return { ...state, status: 'game-over', result };
  return {
    ...state,
    result: null,
    status: sideToMove(chess) === state.playerSide ? 'player-turn' : 'bot-turn',
  };
}

/** Start a Bot game from the initial position or a handed-off FEN + move history. Throws InvalidStartPositionError for a bad FEN. */
export function startBotSession(options: StartBotSessionOptions): BotSessionState {
  const { initialFen, history } = resolveStart(options.fen, options.pgn);
  const random = options.random ?? Math.random;
  const playerSide: Side =
    options.side === 'random' ? (random() < 0.5 ? 'white' : 'black') : options.side;
  return settle({
    bot: options.bot,
    playerSide,
    initialFen,
    moves: history,
    historyLength: history.length,
    status: 'player-turn',
    result: null,
    ...(options.label ? { label: options.label } : {}),
  });
}

export function currentFen(state: BotSessionState): string {
  return state.moves.at(-1)?.fen ?? state.initialFen;
}

function applyMove(
  state: BotSessionState,
  input: MoveSubmission,
  by: 'player' | 'bot',
): BotSessionState | null {
  if (state.status !== (by === 'player' ? 'player-turn' : 'bot-turn')) return null;
  const chess = replay(state);
  let move: Move;
  try {
    move =
      typeof input === 'string'
        ? chess.move(
            /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(input)
              ? { from: input.slice(0, 2), to: input.slice(2, 4), promotion: input[4] }
              : input,
          )
        : chess.move(input);
  } catch {
    return null;
  }
  return settle({ ...state, moves: [...state.moves, toSessionMove(move, by)] }, chess);
}

/** Play the player's move (UCI, SAN or from/to). Returns null when it is not the player's turn or the move is illegal. */
export function submitPlayerMove(
  state: BotSessionState,
  move: MoveSubmission,
): BotSessionState | null {
  return applyMove(state, move, 'player');
}

/** Play the Bot's UCI move. Returns null when it is not the Bot's turn or the move is illegal. */
export function applyBotMove(state: BotSessionState, uci: string): BotSessionState | null {
  return applyMove(state, uci, 'bot');
}

/** Ask the Bot engine for its move and play it. Returns null when it is not the Bot's turn or no legal move came back. */
export async function playBotTurn(
  state: BotSessionState,
  engine: BotEngine,
): Promise<BotSessionState | null> {
  if (state.status !== 'bot-turn') return null;
  const uci = await engine.chooseMove(currentFen(state), state.bot);
  return uci ? applyBotMove(state, uci) : null;
}

/** Ask the engine for a move hint (UCI) on the player's turn. */
export async function requestHint(
  state: BotSessionState,
  engine: BotEngine,
): Promise<string | null> {
  if (state.status !== 'player-turn' || !engine.suggestMove) return null;
  return engine.suggestMove(currentFen(state));
}

/** Index the next takeback would truncate the move list to, or -1 when there is nothing to take back. */
function takebackIndex(state: BotSessionState): number {
  if (state.result?.reason === 'resignation') return -1;
  for (let i = state.moves.length - 1; i >= state.historyLength; i--) {
    if (state.moves[i]?.by === 'player') return i;
  }
  return -1;
}

export function canTakeBack(state: BotSessionState): boolean {
  return takebackIndex(state) >= 0;
}

/** Undo back to the position before the player's most recent move (also undoing the Bot's reply). */
export function takeBack(state: BotSessionState): BotSessionState | null {
  const index = takebackIndex(state);
  if (index < 0) return null;
  return settle({ ...state, moves: state.moves.slice(0, index) });
}

/** The player resigns; the Bot wins. No effect once the game is over. */
export function resign(state: BotSessionState): BotSessionState {
  if (state.status === 'game-over') return state;
  return {
    ...state,
    status: 'game-over',
    result: { winner: opposite(state.playerSide), reason: 'resignation' },
  };
}

/** Restart against the same Bot, from the same start position and side. */
export function rematch(state: BotSessionState): BotSessionState {
  return settle({ ...state, moves: state.moves.slice(0, state.historyLength) });
}

export function resultText(result: GameResult | null): string {
  if (!result) return '*';
  return result.winner ? RESULT_TEXT[result.winner] : RESULT_TEXT.draw;
}

export interface ExportPgnOptions {
  playerName?: string;
  /** Game date as `YYYY.MM.DD`. Defaults to today. */
  date?: string;
}

/** Export the game (handed-off history included) as PGN for Analysis / Game Review. */
export function exportPgn(state: BotSessionState, options: ExportPgnOptions = {}): string {
  const chess = new Chess(state.initialFen);
  const player = options.playerName ?? 'You';
  const botName = `${state.bot.name} (${state.bot.rating})`;
  chess.setHeader('Event', 'Magnum-Chess Bot Sparring');
  chess.setHeader(
    'Date',
    options.date ?? new Date().toISOString().slice(0, 10).replaceAll('-', '.'),
  );
  chess.setHeader('White', state.playerSide === 'white' ? player : botName);
  chess.setHeader('Black', state.playerSide === 'black' ? player : botName);
  if (state.result?.reason === 'resignation') {
    chess.setHeader('Termination', `${player === 'You' ? 'Player' : player} resigned`);
  }
  for (const move of state.moves) chess.move(move.san);
  chess.setHeader('Result', resultText(state.result));
  return chess.pgn();
}
