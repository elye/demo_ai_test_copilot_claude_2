import {
  applyMove,
  cloneState,
  createInitialState,
  getLegalMoves,
  opponent,
  type GameState,
  type Move,
  type Player,
} from './board.js';
import type { Strategy } from './strategy.js';

export interface MoveRecord {
  player: Player;
  move: Move;
  /** Move number, starting at 1. */
  ply: number;
}

export type GameOutcome = Player | 'draw';

export interface GameResult {
  winner: GameOutcome;
  history: MoveRecord[];
  finalState: GameState;
  /** Reason the game ended. */
  reason: 'no-moves' | 'move-limit' | 'no-progress';
}

export interface GameOptions {
  /** Strategy controlling the red player (moves first). */
  red: Strategy;
  /** Strategy controlling the black player. */
  black: Strategy;
  /** Starting state. Defaults to the standard opening position. */
  initialState?: GameState;
  /** Hard cap on total plies before declaring a draw. Default 300. */
  maxPlies?: number;
  /**
   * Number of plies without a capture or promotion after which the game is a
   * draw (40-move rule analogue). Default 80 plies.
   */
  noProgressLimit?: number;
  /** Optional callback fired after each move (for UI streaming). */
  onMove?: (record: MoveRecord, state: GameState) => void;
}

function isCaptureOrPromotion(state: GameState, move: Move): boolean {
  if (move.captures.length > 0) return true;
  // Promotion: a man reaching the king row. Detect by piece type change.
  const piece = state.board[move.from.row][move.from.col];
  const isRedMan = piece === 1;
  const isBlackMan = piece === 3;
  if (isRedMan && move.to.row === 0) return true;
  if (isBlackMan && move.to.row === 7) return true;
  return false;
}

/**
 * Plays a single game between two strategies and returns the result.
 */
export function playGame(options: GameOptions): GameResult {
  const {
    red,
    black,
    initialState = createInitialState(),
    maxPlies = 300,
    noProgressLimit = 80,
    onMove,
  } = options;

  let state = cloneState(initialState);
  const history: MoveRecord[] = [];
  let pliesSinceProgress = 0;

  for (let ply = 1; ply <= maxPlies; ply++) {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      return {
        winner: opponent(state.currentPlayer),
        history,
        finalState: state,
        reason: 'no-moves',
      };
    }

    const strategy = state.currentPlayer === 'red' ? red : black;
    const chosen = strategy.chooseMove(cloneState(state), legalMoves);
    const move = legalMoves.find((m) => sameMove(m, chosen)) ?? legalMoves[0];

    const progressed = isCaptureOrPromotion(state, move);
    const record: MoveRecord = { player: state.currentPlayer, move, ply };
    history.push(record);

    state = applyMove(state, move);
    pliesSinceProgress = progressed ? 0 : pliesSinceProgress + 1;

    onMove?.(record, state);

    if (pliesSinceProgress >= noProgressLimit) {
      return { winner: 'draw', history, finalState: state, reason: 'no-progress' };
    }
  }

  return { winner: 'draw', history, finalState: state, reason: 'move-limit' };
}

function sameMove(a: Move, b: Move): boolean {
  return (
    a.from.row === b.from.row &&
    a.from.col === b.from.col &&
    a.to.row === b.to.row &&
    a.to.col === b.to.col &&
    a.captures.length === b.captures.length
  );
}
