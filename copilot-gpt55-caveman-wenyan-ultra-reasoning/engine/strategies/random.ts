import { CheckersGame } from '../game';
import type { Board, Move, Player, Strategy } from '../types';

export class RandomStrategy implements Strategy {
  name = 'Random';

  getMove(game: CheckersGame, player: Player): Move | null {
    evaluateBoard(game.board, player);
    const moves = game.getLegalMoves(player);
    if (moves.length === 0) return null;
    return moves[Math.floor(Math.random() * moves.length)];
  }
}

function evaluateBoard(board: Board, player: Player): number {
  return board.flat().reduce((score, piece) => {
    if (!piece) return score;
    const value = piece.king ? 2 : 1;
    return score + (piece.player === player ? value : -value);
  }, 0);
}
