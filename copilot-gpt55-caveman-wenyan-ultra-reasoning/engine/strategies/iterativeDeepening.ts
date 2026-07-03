import { CheckersGame } from '../game';
import type { Board, Move, Player, Strategy } from '../types';

const TIME_LIMIT_MS = 2000;
const MAX_DEPTH = 8;

interface Entry {
  depth: number;
  score: number;
}

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening';

  getMove(game: CheckersGame, player: Player): Move | null {
    const moves = orderMoves(game.getLegalMoves(player));
    if (moves.length === 0) return null;

    const deadline = Date.now() + TIME_LIMIT_MS;
    const table = new Map<string, Entry>();
    let bestMove = moves[0];

    for (let depth = 1; depth <= MAX_DEPTH && Date.now() < deadline; depth += 1) {
      let depthBest = bestMove;
      let bestScore = Number.NEGATIVE_INFINITY;
      let alpha = Number.NEGATIVE_INFINITY;

      for (const move of moves) {
        if (Date.now() >= deadline) break;
        const next = game.clone();
        next.applyMove(move);
        const score = alphaBeta(next, depth - 1, player, alpha, Number.POSITIVE_INFINITY, deadline, table);
        if (score > bestScore) {
          bestScore = score;
          depthBest = move;
        }
        alpha = Math.max(alpha, bestScore);
      }

      if (Date.now() < deadline) bestMove = depthBest;
    }

    return bestMove;
  }
}

function alphaBeta(game: CheckersGame, depth: number, player: Player, alpha: number, beta: number, deadline: number, table: Map<string, Entry>): number {
  if (Date.now() >= deadline) return evaluateBoard(game.board, player);

  const result = game.getResult();
  if (result) return result.winner === player ? 10_000 + depth : result.winner === 0 ? 0 : -10_000 - depth;
  if (depth === 0) return evaluateBoard(game.board, player);

  const key = boardKey(game, player);
  const cached = table.get(key);
  if (cached && cached.depth >= depth) return cached.score;

  const moves = orderMoves(game.getLegalMoves(game.currentPlayer));
  if (moves.length === 0) return game.currentPlayer === player ? -10_000 : 10_000;

  let value: number;
  if (game.currentPlayer === player) {
    value = Number.NEGATIVE_INFINITY;
    for (const move of moves) {
      const next = game.clone();
      next.applyMove(move);
      value = Math.max(value, alphaBeta(next, depth - 1, player, alpha, beta, deadline, table));
      alpha = Math.max(alpha, value);
      if (alpha >= beta || Date.now() >= deadline) break;
    }
  } else {
    value = Number.POSITIVE_INFINITY;
    for (const move of moves) {
      const next = game.clone();
      next.applyMove(move);
      value = Math.min(value, alphaBeta(next, depth - 1, player, alpha, beta, deadline, table));
      beta = Math.min(beta, value);
      if (alpha >= beta || Date.now() >= deadline) break;
    }
  }

  table.set(key, { depth, score: value });
  return value;
}

function boardKey(game: CheckersGame, player: Player): string {
  const rows = game.board.map((row) => row.map((piece) => {
    if (!piece) return '.';
    return piece.player === 1 ? (piece.king ? 'W' : 'w') : (piece.king ? 'B' : 'b');
  }).join('')).join('/');
  return `${player}:${game.currentPlayer}:${rows}`;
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
      const material = piece.king ? 5.25 : 3;
      const center = 3.5 - Math.hypot(row - 3.5, col - 3.5) * 0.35;
      const advancement = piece.king ? 0 : piece.player === 1 ? 7 - row : row;
      score += side * (material + center * 0.3 + advancement * 0.18);
    }
  }
  return score;
}
