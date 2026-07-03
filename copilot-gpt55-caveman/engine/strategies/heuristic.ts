import { applyMove, getLegalMoves } from '../checkers';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class HeuristicStrategy implements Strategy {
  name = 'Heuristic Evaluator';

  chooseMove(state: GameState, player: Player): Move | null {
    const moves = getLegalMoves(state.board, player);
    if (!moves.length) return null;
    return moves.reduce((best, move) => {
      const score = evaluateBoard(applyMove(state.board, move), player) + move.captures.length * 25;
      const bestScore = evaluateBoard(applyMove(state.board, best), player) + best.captures.length * 25;
      return score > bestScore ? move : best;
    }, moves[0]);
  }
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const direction = piece.player === 'red' ? board.length - 1 - row : row;
      const center = 3.5 - Math.abs(3.5 - col);
      const backRank = (piece.player === 'red' && row === 7) || (piece.player === 'black' && row === 0) ? 1 : 0;
      const value = 100 + (piece.king ? 75 : direction * 6) + center * 4 + backRank * 8;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}