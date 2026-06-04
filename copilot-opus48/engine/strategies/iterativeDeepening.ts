import {
  applyMove,
  getLegalMoves,
  isKing,
  pieceOwner,
  opponent,
  Piece,
  BOARD_SIZE,
  type Board,
  type GameState,
  type Move,
  type Player,
} from '../board.js';
import type { Strategy } from '../strategy.js';

/** Transposition table node classification. */
const enum NodeType {
  Exact = 0,
  Lower = 1, // value is a lower bound (fail-high / beta cutoff)
  Upper = 2, // value is an upper bound (fail-low)
}

interface TTEntry {
  depth: number;
  value: number;
  type: NodeType;
}

/** Thrown internally to abort a depth cleanly when the clock runs out. */
class TimeoutSignal extends Error {}

const WIN_SCORE = 1_000_000;

/**
 * Iterative-deepening alpha-beta search with a transposition table.
 *
 * Runs successively deeper alpha-beta searches (depth 1, 2, 3, ...) until the
 * per-move time budget is exhausted, then returns the best move found at the
 * last fully-completed depth.
 */
export class IterativeDeepeningStrategy implements Strategy {
  readonly name = 'Iterative Deepening';

  private readonly timeLimitMs: number;
  private deadline = 0;
  private readonly tt = new Map<string, TTEntry>();

  constructor(timeLimitMs = 2000) {
    this.timeLimitMs = timeLimitMs;
  }

  chooseMove(state: GameState, legalMoves: Move[]): Move {
    if (legalMoves.length === 1) return legalMoves[0];

    this.deadline = Date.now() + this.timeLimitMs;
    this.tt.clear();

    const me = state.currentPlayer;
    let bestMove = legalMoves[0];

    for (let depth = 1; ; depth++) {
      let alpha = -Infinity;
      const beta = Infinity;
      let depthBest = legalMoves[0];
      let completed = true;

      try {
        for (const move of legalMoves) {
          const child = applyMove(state, move);
          const value = -this.search(child, depth - 1, -beta, -alpha, me);
          if (value > alpha) {
            alpha = value;
            depthBest = move;
          }
        }
      } catch (err) {
        if (err instanceof TimeoutSignal) {
          completed = false;
        } else {
          throw err;
        }
      }

      if (completed) {
        bestMove = depthBest;
      }

      if (!completed || this.timeUp() || Math.abs(alpha) >= WIN_SCORE) {
        break;
      }
    }

    return bestMove;
  }

  private timeUp(): boolean {
    return Date.now() >= this.deadline;
  }

  /**
   * Negamax alpha-beta. Returns the value from the perspective of the side to
   * move in `state`. `me` is the maximizing player at the root, used only by
   * the evaluation function for a consistent sign convention.
   */
  private search(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    me: Player,
  ): number {
    if ((this.nodeCount++ & 1023) === 0 && this.timeUp()) {
      throw new TimeoutSignal();
    }

    const toMove = state.currentPlayer;
    const sign = toMove === me ? 1 : -1;
    const origAlpha = alpha;

    const key = hashState(state);
    const entry = this.tt.get(key);
    if (entry && entry.depth >= depth) {
      if (entry.type === NodeType.Exact) return entry.value;
      if (entry.type === NodeType.Lower && entry.value > alpha) alpha = entry.value;
      else if (entry.type === NodeType.Upper && entry.value < beta) beta = entry.value;
      if (alpha >= beta) return entry.value;
    }

    const legal = getLegalMoves(state);
    if (legal.length === 0) {
      // Side to move has lost.
      return -WIN_SCORE - depth;
    }

    if (depth <= 0) {
      return sign * evaluate(state.board, me);
    }

    let best = -Infinity;
    for (const move of legal) {
      const child = applyMove(state, move);
      const value = -this.search(child, depth - 1, -beta, -alpha, me);
      if (value > best) best = value;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }

    let type: NodeType;
    if (best <= origAlpha) type = NodeType.Upper;
    else if (best >= beta) type = NodeType.Lower;
    else type = NodeType.Exact;
    this.tt.set(key, { depth, value: best, type });

    return best;
  }

  private nodeCount = 0;
}

/**
 * Serializes the board plus side-to-move into a compact string usable as a
 * transposition-table key.
 */
function hashState(state: GameState): string {
  let s = state.currentPlayer === 'red' ? 'r' : 'b';
  const board = state.board;
  for (let row = 0; row < BOARD_SIZE; row++) {
    const rowArr = board[row];
    for (let col = 0; col < BOARD_SIZE; col++) {
      s += String(rowArr[col]);
    }
  }
  return s;
}

/**
 * Self-contained static board evaluation from `me`'s perspective.
 *
 * Combines a material differential (man = 100, king = 160) with small
 * advancement (men pushing toward promotion) and center-control bonuses.
 * Positive values favour `me`.
 */
function evaluate(board: Board, me: Player): number {
  const them = opponent(me);
  let score = 0;

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      if (piece === Piece.Empty) continue;
      const owner = pieceOwner(piece);
      if (owner === null) continue;

      let value = isKing(piece) ? 160 : 100;

      if (!isKing(piece)) {
        // Advancement: men gain value as they approach the far row.
        // Red moves up (row decreases), black moves down (row increases).
        const advancement =
          owner === 'red' ? BOARD_SIZE - 1 - row : row;
        value += advancement * 4;
      }

      // Center control bonus for the four central columns.
      if (col >= 2 && col <= 5) value += 3;
      if (col >= 3 && col <= 4) value += 3;

      score += owner === me ? value : -value;
    }
  }

  // Mobility-agnostic tie breaker keeps signs distinct for `them`.
  void them;
  return score;
}
