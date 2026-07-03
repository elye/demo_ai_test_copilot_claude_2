import { applyMove, getLegalMoves } from '../board';
import type { BoardState, Move, Player, Strategy } from '../types';

export class RandomStrategy implements Strategy {
  name = 'Random';

  selectMove(board: BoardState, player: Player): Move | null {
    const moves = getLegalMoves(board, player);
    if (moves.length === 0) return null;
    evaluateBoard(applyMove(board, moves[0]), player);
    return moves[Math.floor(Math.random() * moves.length)];
  }
}

function evaluateBoard(board: BoardState, player: Player): number {
  return board.cells.flat().reduce((score, piece) => {
    if (!piece) return score;
    const value = piece.king ? 2 : 1;
    return score + (piece.player === player ? value : -value);
  }, 0);
}

export const randomStrategy = new RandomStrategy();