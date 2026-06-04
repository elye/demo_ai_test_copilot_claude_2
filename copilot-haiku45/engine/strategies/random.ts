// Skeleton - to be implemented by subagent
import { BoardState, Move, Strategy } from '../types';
import { Board } from '../board';

export class RandomStrategy implements Strategy {
  name = 'Random';

  getMove(board: BoardState): Move {
    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }
    return legalMoves[Math.floor(Math.random() * legalMoves.length)];
  }
}
