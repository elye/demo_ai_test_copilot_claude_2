// Plain minimax strategy (no alpha-beta pruning) for the checkers engine.
//
// Self-contained: imports only from the engine core (board + types).

import { Color, GameState, Move, Strategy } from '../types';
import { applyMove, getLegalMoves } from '../board';

const MAN_VALUE = 1;
const KING_VALUE = 1.5;
const WIN_SCORE = 1_000_000;

export class MinimaxStrategy implements Strategy {
  readonly name = 'Minimax';
  private readonly depth: number;

  constructor(depth = 4) {
    this.depth = depth;
  }

  /**
   * Material evaluation from the perspective of `color`.
   * Men weighted at 1, kings at 1.5. Positive favors `color`.
   * At terminal nodes returns a large +/- value for a win/loss.
   */
  evaluate(state: GameState, color: Color): number {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      // Side to move has no moves and therefore loses.
      return state.turn === color ? -WIN_SCORE : WIN_SCORE;
    }

    let score = 0;
    for (const row of state.board) {
      for (const cell of row) {
        if (!cell) continue;
        const value = cell.kind === 'king' ? KING_VALUE : MAN_VALUE;
        score += cell.color === color ? value : -value;
      }
    }
    return score;
  }

  chooseMove(state: GameState): Move {
    const color = state.turn;
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('MinimaxStrategy.chooseMove: no legal moves available');
    }

    let bestMove = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const score = this.minimax(next, this.depth - 1, color);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }

  /**
   * Plain minimax. `color` is the player we maximize for (the original side
   * to move). At each node we determine whether the side to move equals
   * `color` (maximizing) or not (minimizing).
   */
  private minimax(state: GameState, depth: number, color: Color): number {
    const moves = getLegalMoves(state);
    if (depth <= 0 || moves.length === 0) {
      return this.evaluate(state, color);
    }

    const maximizing = state.turn === color;
    let best = maximizing ? -Infinity : Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const score = this.minimax(next, depth - 1, color);
      if (maximizing) {
        if (score > best) best = score;
      } else {
        if (score < best) best = score;
      }
    }
    return best;
  }
}
