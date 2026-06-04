import {
  applyMove,
  getLegalMoves,
  isKing,
  pieceOwner,
  BOARD_SIZE,
  type Board,
  type GameState,
  type Move,
  type Player,
} from '../board.js';
import type { Strategy } from '../strategy.js';

const MAN_VALUE = 100;
const KING_VALUE = 160;
const WIN_SCORE = 1_000_000;

/**
 * Standard minimax search (no alpha-beta pruning) for the checkers engine.
 * The maximizing player is the side to move at the root.
 */
export class MinimaxStrategy implements Strategy {
  readonly name = 'Minimax';

  private readonly depth: number;

  constructor(depth = 4) {
    this.depth = depth;
  }

  chooseMove(state: GameState, legalMoves: Move[]): Move {
    const me = state.currentPlayer;
    let bestMove = legalMoves[0];
    let bestScore = -Infinity;

    for (const move of legalMoves) {
      const child = applyMove(state, move);
      const score = this.minimax(child, this.depth - 1, me);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private minimax(state: GameState, depth: number, me: Player): number {
    const legal = getLegalMoves(state);

    // Terminal: the side to move has no moves and has lost.
    if (legal.length === 0) {
      // state.currentPlayer is the loser. Prefer faster wins/slower losses
      // by factoring in the remaining depth.
      const loserIsMe = state.currentPlayer === me;
      return loserIsMe ? -(WIN_SCORE + depth) : WIN_SCORE + depth;
    }

    if (depth === 0) {
      return evaluate(state.board, me);
    }

    const maximizing = state.currentPlayer === me;
    let best = maximizing ? -Infinity : Infinity;

    for (const move of legal) {
      const child = applyMove(state, move);
      const score = this.minimax(child, depth - 1, me);
      if (maximizing) {
        if (score > best) best = score;
      } else {
        if (score < best) best = score;
      }
    }

    return best;
  }
}

/**
 * Self-contained board evaluation from `me`'s perspective: material differential
 * (man = 100, king = 160) plus a small advancement bonus for un-kinged men.
 */
function evaluate(board: Board, me: Player): number {
  let score = 0;

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      const owner = pieceOwner(piece);
      if (owner === null) continue;

      const king = isKing(piece);
      const base = king ? KING_VALUE : MAN_VALUE;

      let advancement = 0;
      if (!king) {
        // Red men advance toward row 0; black men toward row BOARD_SIZE - 1.
        const progress = owner === 'red' ? BOARD_SIZE - 1 - row : row;
        advancement = progress; // small bonus, ~0..7
      }

      const value = base + advancement;
      score += owner === me ? value : -value;
    }
  }

  return score;
}
