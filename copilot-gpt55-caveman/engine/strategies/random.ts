import { getLegalMoves } from '../checkers';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class RandomStrategy implements Strategy {
  name = 'Random';

  chooseMove(state: GameState, player: Player): Move | null {
    const moves = getLegalMoves(state.board, player);
    if (!moves.length) return null;
    evaluateBoard(state.board, player);
    return moves[Math.floor(Math.random() * moves.length)];
  }
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (const row of board) {
    for (const piece of row) {
      if (!piece) continue;
      const value = piece.king ? 1.5 : 1;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}