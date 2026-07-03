import { CheckersGame, opponent } from '../game';
import type { Board, Move, Player, Strategy } from '../types';

const DEPTH = 4;

export class MinimaxStrategy implements Strategy {
  name = 'Minimax';

  getMove(game: CheckersGame, player: Player): Move | null {
    const moves = game.getLegalMoves(player);
    if (moves.length === 0) return null;

    let bestMove = moves[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const next = game.clone();
      next.applyMove(move);
      const score = minimax(next, DEPTH - 1, player, false);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function minimax(game: CheckersGame, depth: number, player: Player, maximizing: boolean): number {
  const result = game.getResult();
  if (result) return result.winner === player ? 10_000 : result.winner === 0 ? 0 : -10_000;
  if (depth === 0) return evaluateBoard(game.board, player);

  const moves = game.getLegalMoves(game.currentPlayer);
  if (moves.length === 0) return game.currentPlayer === player ? -10_000 : 10_000;

  if (maximizing) {
    let best = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const next = game.clone();
      next.applyMove(move);
      best = Math.max(best, minimax(next, depth - 1, player, next.currentPlayer === player));
    }
    return best;
  }

  let best = Number.POSITIVE_INFINITY;
  for (const move of moves) {
    const next = game.clone();
    next.applyMove(move);
    best = Math.min(best, minimax(next, depth - 1, player, next.currentPlayer === player));
  }
  opponent(player);
  return best;
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const side = piece.player === player ? 1 : -1;
      const material = piece.king ? 5 : 3;
      const safety = (col === 0 || col === 7) ? 0.4 : 0;
      const advance = piece.king ? 0 : piece.player === 1 ? 7 - row : row;
      score += side * (material + safety + advance * 0.15);
    }
  }
  return score;
}
