import { applyMove, getLegalMoves, opponent, serializeBoard } from '../board';
import type { BoardState, Move, Player, Strategy } from '../types';

type Entry = { depth: number; score: number };

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening';
  private readonly table = new Map<string, Entry>();

  constructor(private readonly timeLimitMs = 2000) {}

  selectMove(board: BoardState, player: Player): Move | null {
    const moves = getLegalMoves(board, player);
    if (moves.length === 0) return null;
    const deadline = Date.now() + this.timeLimitMs;
    let bestMove = moves[0];
    for (let depth = 1; Date.now() < deadline; depth += 1) {
      let alpha = Number.NEGATIVE_INFINITY;
      let currentBest = bestMove;
      for (const move of orderMoves(moves)) {
        if (Date.now() >= deadline) return bestMove;
        const score = search(applyMove(board, move), opponent(player), player, depth - 1, alpha, Number.POSITIVE_INFINITY, deadline, this.table);
        if (score > alpha) {
          alpha = score;
          currentBest = move;
        }
      }
      bestMove = currentBest;
      if (depth >= 12) break;
    }
    return bestMove;
  }
}

function search(board: BoardState, current: Player, root: Player, depth: number, alpha: number, beta: number, deadline: number, table: Map<string, Entry>): number {
  if (Date.now() >= deadline) return evaluateBoard(board, root);
  const key = `${current}:${depth}:${serializeBoard(board)}`;
  const cached = table.get(key);
  if (cached && cached.depth >= depth) return cached.score;
  const moves = orderMoves(getLegalMoves(board, current));
  if (depth === 0 || moves.length === 0) return evaluateBoard(board, root);
  const next = opponent(current);
  let value = current === root ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  for (const move of moves) {
    const score = search(applyMove(board, move), next, root, depth - 1, alpha, beta, deadline, table);
    if (current === root) {
      value = Math.max(value, score);
      alpha = Math.max(alpha, value);
    } else {
      value = Math.min(value, score);
      beta = Math.min(beta, value);
    }
    if (alpha >= beta) break;
  }
  table.set(key, { depth, score: value });
  return value;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length || right.path.length - left.path.length);
}

function evaluateBoard(board: BoardState, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.cells.length; row += 1) {
    for (let col = 0; col < board.cells[row].length; col += 1) {
      const piece = board.cells[row][col];
      if (!piece) continue;
      const center = 4 - (Math.abs(3.5 - row) + Math.abs(3.5 - col)) / 2;
      const advancement = piece.player === 'red' ? row : 7 - row;
      const backRowGuard = (!piece.king && ((piece.player === 'red' && row === 0) || (piece.player === 'black' && row === 7))) ? 0.4 : 0;
      const value = (piece.king ? 5 : 2) + center * 0.18 + advancement * 0.12 + backRowGuard;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

export const iterativeDeepeningStrategy = new IterativeDeepeningStrategy();