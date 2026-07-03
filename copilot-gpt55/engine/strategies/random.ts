import { applyMove, getLegalMoves } from '../board';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class RandomStrategy implements Strategy {
  readonly name = 'Random';

  chooseMove(state: GameState): Move | null {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      return null;
    }
    const scoredMoves = legalMoves.map((move) => ({ move, score: evaluateBoard(applyMove(state, move).board, state.currentPlayer) }));
    const captureMoves = scoredMoves.filter(({ move }) => move.captures.length > 0);
    const pool = captureMoves.length > 0 ? captureMoves : scoredMoves;
    return pool[Math.floor(Math.random() * pool.length)].move;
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
      const value = piece.kind === 'king' ? 1.5 : 1;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}
