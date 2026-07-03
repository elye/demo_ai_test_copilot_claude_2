import { applyMove, getLegalMoves } from '../board';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class HeuristicEvaluatorStrategy implements Strategy {
  readonly name = 'Heuristic Evaluator';

  chooseMove(state: GameState): Move | null {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      return null;
    }

    return legalMoves
      .map((move) => ({ move, score: evaluateBoard(applyMove(state, move).board, state.currentPlayer) + move.captures.length * 12 }))
      .sort((left, right) => right.score - left.score)[0].move;
  }
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        continue;
      }

      const direction = piece.player === 'red' ? 1 : -1;
      const advancement = piece.kind === 'king' ? 0 : direction * (3.5 - row);
      const centerDistance = Math.abs(3.5 - row) + Math.abs(3.5 - col);
      const boardControl = 3.5 - centerDistance / 2;
      const value = 100 + (piece.kind === 'king' ? 75 : 0) + advancement * 8 + boardControl * 4;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}
