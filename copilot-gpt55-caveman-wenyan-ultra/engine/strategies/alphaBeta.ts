import { applyMove, getLegalMoves, opponent } from '../board';
import type { BoardState, Move, Player, Strategy } from '../types';

export class AlphaBetaStrategy implements Strategy {
  name = 'Alpha-Beta Pruning';

  constructor(private readonly depth = 6) {}

  selectMove(board: BoardState, player: Player): Move | null {
    const moves = orderMoves(getLegalMoves(board, player));
    if (moves.length === 0) return null;
    let bestMove = moves[0];
    let alpha = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const score = alphaBeta(applyMove(board, move), opponent(player), player, this.depth - 1, alpha, Number.POSITIVE_INFINITY);
      if (score > alpha) {
        alpha = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function alphaBeta(board: BoardState, current: Player, root: Player, depth: number, alpha: number, beta: number): number {
  const moves = orderMoves(getLegalMoves(board, current));
  if (depth === 0 || moves.length === 0) return evaluateBoard(board, root);
  const next = opponent(current);
  if (current === root) {
    let value = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      value = Math.max(value, alphaBeta(applyMove(board, move), next, root, depth - 1, alpha, beta));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  }
  let value = Number.POSITIVE_INFINITY;
  for (const move of moves) {
    value = Math.min(value, alphaBeta(applyMove(board, move), next, root, depth - 1, alpha, beta));
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return value;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length);
}

function evaluateBoard(board: BoardState, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.cells.length; row += 1) {
    for (let col = 0; col < board.cells[row].length; col += 1) {
      const piece = board.cells[row][col];
      if (!piece) continue;
      const center = 3.5 - Math.max(Math.abs(3.5 - row), Math.abs(3.5 - col));
      const advance = piece.player === 'red' ? row : 7 - row;
      const value = (piece.king ? 4 : 2) + center * 0.12 + advance * 0.07;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

export const alphaBetaStrategy = new AlphaBetaStrategy();