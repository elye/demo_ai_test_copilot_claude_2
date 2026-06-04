// Alpha-Beta strategy: minimax search with alpha-beta pruning.
//
// This file is self-contained and imports only from the engine core
// (../board, ../types). It must NOT import from any other strategy file.

import { applyMove, getLegalMoves } from '../board';
import { Color, GameState, Move, Strategy } from '../types';

const MAN_VALUE = 1;
const KING_VALUE = 2.5;
// A score that dominates any material evaluation; used for terminal wins/losses.
const WIN_SCORE = 1_000_000;

/**
 * Static board evaluation from `color`'s perspective. Higher is better for
 * `color`. Material (men vs kings) plus a small positional term that rewards
 * advancing men toward promotion and centralisation.
 *
 * Terminal positions (the side to move has no legal moves) return a large
 * +/- value so the search prefers faster wins and slower losses.
 */
export function evaluate(state: GameState, color: Color): number {
  // Terminal check: the side to move cannot move => it loses.
  if (getLegalMoves(state).length === 0) {
    // The side to move (state.turn) has lost.
    return state.turn === color ? -WIN_SCORE : WIN_SCORE;
  }

  let score = 0;
  const board = state.board;
  const size = board.length;

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < board[row].length; col++) {
      const cell = board[row][col];
      if (!cell) continue;

      let value = cell.kind === 'king' ? KING_VALUE : MAN_VALUE;

      // Small positional bonus for men advancing toward promotion.
      if (cell.kind === 'man') {
        // Red moves up (toward row 0); black moves down (toward last row).
        const advancement =
          cell.color === 'red' ? (size - 1 - row) / (size - 1) : row / (size - 1);
        value += advancement * 0.3;
      }

      // Slight centralisation bonus (columns toward the middle are safer).
      const centerDist = Math.abs(col - (size - 1) / 2);
      value += (1 - centerDist / ((size - 1) / 2)) * 0.05;

      score += cell.color === color ? value : -value;
    }
  }

  return score;
}

/**
 * Minimax search with alpha-beta pruning, depth-limited.
 *
 * Constructor accepts an optional search depth (default 6). Move ordering
 * tries captures first to maximise pruning, which keeps depth-6 searches fast.
 */
export class AlphaBetaStrategy implements Strategy {
  readonly name = 'Alpha-Beta';

  private readonly depth: number;

  constructor(depth = 6) {
    this.depth = Math.max(1, Math.floor(depth));
  }

  chooseMove(state: GameState): Move {
    const moves = orderMoves(getLegalMoves(state));
    if (moves.length === 0) {
      throw new Error('AlphaBetaStrategy.chooseMove: no legal moves available');
    }

    const maximizingColor = state.turn;
    let bestMove = moves[0];
    let bestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (const move of moves) {
      const child = applyMove(state, move);
      const score = this.search(child, this.depth - 1, alpha, beta, maximizingColor);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (score > alpha) alpha = score;
      // No beta cutoff possible at the root (beta is Infinity), so we always
      // continue, but updating alpha still prunes the subtrees below.
    }

    return bestMove;
  }

  /**
   * Negamax-style alpha-beta from the perspective of `maximizingColor`.
   * Returns the value of `state` searched to `depth` ply.
   */
  private search(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    maximizingColor: Color,
  ): number {
    const moves = getLegalMoves(state);

    // Terminal: no moves => side to move has lost.
    if (moves.length === 0) {
      return state.turn === maximizingColor ? -WIN_SCORE - depth : WIN_SCORE + depth;
    }

    if (depth <= 0) {
      return evaluate(state, maximizingColor);
    }

    const ordered = orderMoves(moves);
    const maximizing = state.turn === maximizingColor;

    if (maximizing) {
      let best = -Infinity;
      for (const move of ordered) {
        const child = applyMove(state, move);
        const score = this.search(child, depth - 1, alpha, beta, maximizingColor);
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break; // beta cutoff
      }
      return best;
    } else {
      let best = Infinity;
      for (const move of ordered) {
        const child = applyMove(state, move);
        const score = this.search(child, depth - 1, alpha, beta, maximizingColor);
        if (score < best) best = score;
        if (best < beta) beta = best;
        if (alpha >= beta) break; // alpha cutoff
      }
      return best;
    }
  }
}

/**
 * Order moves to improve alpha-beta pruning: captures first (more captures
 * first), since they are usually the strongest replies and produce cutoffs
 * early. Returns a new array; does not mutate the input.
 */
function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => b.captures.length - a.captures.length);
}
