import {
  applyMove,
  countPieces,
  getLegalMoves,
  isKing,
  isRed,
  opponent,
  pieceOwner,
  BOARD_SIZE,
  type Board,
  type GameState,
  type Move,
  type Player,
} from '../board.js';
import type { Strategy } from '../strategy.js';

const WIN_SCORE = 1_000_000;
const MAN_VALUE = 100;
const KING_VALUE = 160;

/**
 * Minimax search with alpha-beta pruning.
 *
 * The root maximizing player is the side to move in the state passed to
 * {@link AlphaBetaStrategy.chooseMove}. Moves are ordered so that jumps are
 * explored first, which improves the effectiveness of pruning.
 */
export class AlphaBetaStrategy implements Strategy {
  readonly name = 'Alpha-Beta';

  private readonly depth: number;

  constructor(depth = 6) {
    this.depth = depth;
  }

  chooseMove(state: GameState, legalMoves: Move[]): Move {
    const me = state.currentPlayer;
    const ordered = orderMoves(legalMoves);

    let bestMove = ordered[0];
    let bestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (const move of ordered) {
      const next = applyMove(state, move);
      const score = this.search(next, this.depth - 1, alpha, beta, me);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }

    return bestMove;
  }

  /**
   * Negamax-style alpha-beta search returning a score from `me`'s perspective.
   */
  private search(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    me: Player,
  ): number {
    const legal = getLegalMoves(state);

    // Terminal: the side to move has no moves and therefore loses. Factor in
    // the remaining depth so faster wins/losses are preferred.
    if (legal.length === 0) {
      const loser = state.currentPlayer;
      return loser === me ? -(WIN_SCORE + depth) : WIN_SCORE + depth;
    }

    if (depth === 0) {
      return evaluate(state.board, me);
    }

    const ordered = orderMoves(legal);
    const maximizing = state.currentPlayer === me;

    if (maximizing) {
      let value = -Infinity;
      for (const move of ordered) {
        const next = applyMove(state, move);
        value = Math.max(value, this.search(next, depth - 1, alpha, beta, me));
        if (value > alpha) alpha = value;
        if (alpha >= beta) break;
      }
      return value;
    }

    let value = Infinity;
    for (const move of ordered) {
      const next = applyMove(state, move);
      value = Math.min(value, this.search(next, depth - 1, alpha, beta, me));
      if (value < beta) beta = value;
      if (alpha >= beta) break;
    }
    return value;
  }
}

/** Orders moves so that jumps are tried before simple moves. */
function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => Number(b.isJump) - Number(a.isJump));
}

/**
 * Static board evaluation from `me`'s perspective.
 *
 * Combines material (men and kings) with a small advancement/center bonus.
 * Self-contained: not shared with any other strategy file.
 */
function evaluate(board: Board, me: Player): number {
  const them = opponent(me);
  let score = (countMaterial(board, me) - countMaterial(board, them)) || 0;
  score += positional(board, me) - positional(board, them);
  // Tiny piece-count tiebreak keeps simplification when ahead sensible.
  score += (countPieces(board, me) - countPieces(board, them)) * 2;
  return score;
}

function countMaterial(board: Board, player: Player): number {
  let total = 0;
  for (const rowArr of board) {
    for (const piece of rowArr) {
      if (pieceOwner(piece) !== player) continue;
      total += isKing(piece) ? KING_VALUE : MAN_VALUE;
    }
  }
  return total;
}

/** Small advancement + center-control bonus from `player`'s perspective. */
function positional(board: Board, player: Player): number {
  let bonus = 0;
  const center = (BOARD_SIZE - 1) / 2;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      if (pieceOwner(piece) !== player) continue;

      // Advancement: men earn points for nearing the promotion row.
      if (!isKing(piece)) {
        const advance = isRed(piece) ? BOARD_SIZE - 1 - row : row;
        bonus += advance * 2;
      }

      // Center control: reward proximity to the middle columns.
      const centerDist = Math.abs(col - center);
      bonus += Math.round((center - centerDist));
    }
  }
  return bonus;
}
