import { BoardState, PlayerColor, Move } from '../types';
import { Strategy } from '../strategy';

export function evaluateBoard(board: BoardState, player: PlayerColor): number {
  let score = 0;
  const opponent: PlayerColor = player === 'RED' ? 'BLACK' : 'RED';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        const value = piece.type === 'KING' ? 2.0 : 1.0;
        if (piece.color === player) {
          score += value;
        } else if (piece.color === opponent) {
          score -= value;
        }
      }
    }
  }

  return score;
}

export class RandomStrategy implements Strategy {
  readonly name = 'Random';

  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }
    const randomIndex = Math.floor(Math.random() * legalMoves.length);
    return legalMoves[randomIndex];
  }
}
