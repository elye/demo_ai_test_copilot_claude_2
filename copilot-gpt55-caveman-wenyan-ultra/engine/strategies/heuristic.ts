import { applyMove, getLegalMoves } from '../board';
import type { BoardState, Move, Player, Strategy } from '../types';

export class HeuristicEvaluatorStrategy implements Strategy {
  name = 'Heuristic Evaluator';

  selectMove(board: BoardState, player: Player): Move | null {
    const moves = getLegalMoves(board, player);
    if (moves.length === 0) return null;
    return moves.reduce((best, move) => {
      const bestScore = evaluateBoard(applyMove(board, best), player) + best.captures.length * 1.5;
      const moveScore = evaluateBoard(applyMove(board, move), player) + move.captures.length * 1.5;
      return moveScore > bestScore ? move : best;
    }, moves[0]);
  }
}

function evaluateBoard(board: BoardState, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.cells.length; row += 1) {
    for (let col = 0; col < board.cells[row].length; col += 1) {
      const piece = board.cells[row][col];
      if (!piece) continue;
      const pieceCount = 3;
      const kingValue = piece.king ? 3 : 0;
      const boardControl = (3.5 - Math.abs(3.5 - row) + 3.5 - Math.abs(3.5 - col)) * 0.25;
      const advancement = piece.king ? 0.5 : (piece.player === 'red' ? row : 7 - row) * 0.35;
      const edgeSafety = col === 0 || col === 7 ? 0.35 : 0;
      const value = pieceCount + kingValue + boardControl + advancement + edgeSafety;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

export const heuristicEvaluatorStrategy = new HeuristicEvaluatorStrategy();