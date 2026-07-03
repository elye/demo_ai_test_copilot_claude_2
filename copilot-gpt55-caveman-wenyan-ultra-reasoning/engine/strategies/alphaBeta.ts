import { CheckersGame } from '../game';
import type { Board, Move, Player, Strategy } from '../types';

const DEPTH = 6;

export class AlphaBetaStrategy implements Strategy {
  name = 'Alpha-Beta Pruning';

  getMove(game: CheckersGame, player: Player): Move | null {
    const moves = orderMoves(game.getLegalMoves(player));
    if (moves.length === 0) return null;

    let bestMove = moves[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    let alpha = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const next = game.clone();
      next.applyMove(move);
      const score = alphaBeta(next, DEPTH - 1, player, alpha, Number.POSITIVE_INFINITY);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      alpha = Math.max(alpha, bestScore);
    }
    return bestMove;
  }
}

function alphaBeta(game: CheckersGame, depth: number, player: Player, alpha: number, beta: number): number {
  const result = game.getResult();
  if (result) return result.winner === player ? 10_000 + depth : result.winner === 0 ? 0 : -10_000 - depth;
  if (depth === 0) return evaluateBoard(game.board, player);

  const moves = orderMoves(game.getLegalMoves(game.currentPlayer));
  if (moves.length === 0) return game.currentPlayer === player ? -10_000 : 10_000;

  if (game.currentPlayer === player) {
    let value = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const next = game.clone();
      next.applyMove(move);
      value = Math.max(value, alphaBeta(next, depth - 1, player, alpha, beta));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  }

  let value = Number.POSITIVE_INFINITY;
  for (const move of moves) {
    const next = game.clone();
    next.applyMove(move);
    value = Math.min(value, alphaBeta(next, depth - 1, player, alpha, beta));
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return value;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length);
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const side = piece.player === player ? 1 : -1;
      const material = piece.king ? 5.5 : 3;
      const center = (col >= 2 && col <= 5 && row >= 2 && row <= 5) ? 0.5 : 0;
      const backRank = !piece.king && ((piece.player === 1 && row === 7) || (piece.player === -1 && row === 0)) ? 0.25 : 0;
      score += side * (material + center + backRank);
    }
  }
  return score;
}
