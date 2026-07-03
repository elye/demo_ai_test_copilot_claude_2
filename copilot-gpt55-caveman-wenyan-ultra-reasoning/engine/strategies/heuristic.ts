import { CheckersGame } from '../game';
import type { Board, Move, Player, Strategy } from '../types';

export class HeuristicEvaluatorStrategy implements Strategy {
  name = 'Heuristic Evaluator';

  getMove(game: CheckersGame, player: Player): Move | null {
    const moves = game.getLegalMoves(player);
    if (moves.length === 0) return null;

    return moves.reduce((best, move) => {
      const next = game.clone();
      next.applyMove(move);
      const score = evaluateBoard(next.board, player);
      return score > best.score ? { move, score } : best;
    }, { move: moves[0], score: Number.NEGATIVE_INFINITY }).move;
  }
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const side = piece.player === player ? 1 : -1;
      const pieceValue = piece.king ? 4.5 : 3;
      const center = 3.5 - Math.max(Math.abs(row - 3.5), Math.abs(col - 3.5));
      const advancement = piece.king ? 0 : piece.player === 1 ? 7 - row : row;
      score += side * (pieceValue + center * 0.35 + advancement * 0.2);
    }
  }
  return score;
}
