import { type Strategy, type GameState, type Move, type Board } from '../types.js';
import { getLegalMoves } from '../board.js';

export function evaluateBoard(board: Board): number {
  let score = 0;
  for (const row of board) {
    for (const square of row) {
      if (square === null) continue;
      if (square.color === 'black') score += 1;
      else score -= 1;
    }
  }
  return score;
}

export class RandomStrategy implements Strategy {
  name = 'Random';

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('No legal moves available');
    }
    const index = Math.floor(Math.random() * moves.length);
    return moves[index];
  }
}
