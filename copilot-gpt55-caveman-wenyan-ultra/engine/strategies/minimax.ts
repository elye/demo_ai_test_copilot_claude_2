import { applyMove, getLegalMoves, opponent } from '../board';
import type { BoardState, Move, Player, Strategy } from '../types';

export class MinimaxStrategy implements Strategy {
  name = 'Minimax';

  constructor(private readonly depth = 4) {}

  selectMove(board: BoardState, player: Player): Move | null {
    const moves = getLegalMoves(board, player);
    if (moves.length === 0) return null;
    let bestMove = moves[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const score = minimax(applyMove(board, move), opponent(player), player, this.depth - 1);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function minimax(board: BoardState, current: Player, root: Player, depth: number): number {
  const moves = getLegalMoves(board, current);
  if (depth === 0 || moves.length === 0) return evaluateBoard(board, root);
  const next = opponent(current);
  if (current === root) {
    let best = Number.NEGATIVE_INFINITY;
    for (const move of moves) best = Math.max(best, minimax(applyMove(board, move), next, root, depth - 1));
    return best;
  }
  let best = Number.POSITIVE_INFINITY;
  for (const move of moves) best = Math.min(best, minimax(applyMove(board, move), next, root, depth - 1));
  return best;
}

function evaluateBoard(board: BoardState, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.cells.length; row += 1) {
    for (const piece of board.cells[row]) {
      if (!piece) continue;
      const direction = piece.player === 'red' ? row : 7 - row;
      const value = (piece.king ? 3 : 1.5) + direction * 0.08;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

export const minimaxStrategy = new MinimaxStrategy();