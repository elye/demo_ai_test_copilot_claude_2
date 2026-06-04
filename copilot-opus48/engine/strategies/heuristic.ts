import {
  BOARD_SIZE,
  Piece,
  applyMove,
  isKing,
  pieceOwner,
  type Board,
  type GameState,
  type Move,
  type Player,
} from '../board.js';
import type { Strategy } from '../strategy.js';

/**
 * Named weights for the weighted evaluation function. All values are expressed
 * from the perspective of the player being evaluated and combined linearly.
 */
const WEIGHTS = {
  /** Value of an own man (and penalty for an opponent man). */
  man: 100,
  /** Value of an own king — weighted higher than a man. */
  king: 175,
  /** Bonus per central square occupied (board control). */
  centralControl: 12,
  /** Bonus scaled by how far a man has advanced toward its promotion row. */
  advancement: 8,
} as const;

/**
 * Returns true when (row, col) is one of the central squares used for the
 * board-control term. The central 4x4 block exerts the most influence.
 */
function isCentralSquare(row: number, col: number): boolean {
  return row >= 2 && row <= 5 && col >= 2 && col <= 5;
}

/**
 * Advancement score for a man: 0 at its starting edge, growing as it nears its
 * promotion row. Red promotes at row 0; black promotes at row 7.
 */
function advancementScore(player: Player, row: number): number {
  return player === 'red' ? BOARD_SIZE - 1 - row : row;
}

/**
 * Weighted board evaluation from `player`'s perspective. Higher is better.
 * Considers piece count, kings (weighted higher), board control (central
 * squares), and piece advancement toward the promotion row.
 */
function evaluate(board: Board, player: Player): number {
  let score = 0;

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      if (piece === Piece.Empty) continue;

      const owner = pieceOwner(piece);
      if (owner === null) continue;

      const sign = owner === player ? 1 : -1;
      const king = isKing(piece);

      // (1) piece count + (2) kings weighted higher than men.
      score += sign * (king ? WEIGHTS.king : WEIGHTS.man);

      // (3) board control: bonus for central squares.
      if (isCentralSquare(row, col)) {
        score += sign * WEIGHTS.centralControl;
      }

      // (4) advancement: only men benefit from nearing their promotion row.
      if (!king) {
        score += sign * WEIGHTS.advancement * advancementScore(owner, row);
      }
    }
  }

  return score;
}

/**
 * Greedy one-ply strategy: applies each legal move, scores the resulting board
 * with a weighted evaluation from the current player's perspective, and picks
 * the highest-scoring move (ties broken randomly).
 */
export class HeuristicStrategy implements Strategy {
  readonly name = 'Heuristic';

  chooseMove(state: GameState, legalMoves: Move[]): Move {
    const player = state.currentPlayer;

    let best: Move[] = [];
    let bestScore = Number.NEGATIVE_INFINITY;

    for (const move of legalMoves) {
      const next = applyMove(state, move);
      const score = evaluate(next.board, player);

      if (score > bestScore) {
        bestScore = score;
        best = [move];
      } else if (score === bestScore) {
        best.push(move);
      }
    }

    // Break ties randomly among the equally-best moves.
    return best[Math.floor(Math.random() * best.length)];
  }
}
