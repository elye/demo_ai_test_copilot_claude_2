import { applyMove, getLegalMoves, opponent, serializeMove } from '../checkers';
import type { Board, GameState, Move, Player, Strategy } from '../types';

type Entry = {
  depth: number;
  score: number;
};

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening';
  private readonly table = new Map<string, Entry>();

  constructor(private readonly timeLimitMs = 2000, private readonly maxDepth = 12) {}

  chooseMove(state: GameState, player: Player): Move | null {
    const moves = orderMoves(getLegalMoves(state.board, player));
    if (!moves.length) return null;
    const deadline = Date.now() + this.timeLimitMs;
    let bestMove = moves[0];

    for (let depth = 1; depth <= this.maxDepth; depth += 1) {
      let bestScore = -Infinity;
      for (const move of moves) {
        if (Date.now() >= deadline) return bestMove;
        const score = this.alphaBeta(applyMove(state.board, move), opponent(player), depth - 1, -Infinity, Infinity, player, deadline);
        if (score > bestScore) {
          bestScore = score;
          bestMove = move;
        }
      }
    }

    return bestMove;
  }

  private alphaBeta(board: Board, turn: Player, depth: number, alpha: number, beta: number, rootPlayer: Player, deadline: number): number {
    if (Date.now() >= deadline) return evaluateBoard(board, rootPlayer);
    const key = `${turn}:${depth}:${boardKey(board)}`;
    const cached = this.table.get(key);
    if (cached && cached.depth >= depth) return cached.score;

    const moves = orderMoves(getLegalMoves(board, turn));
    if (depth === 0 || !moves.length) {
      const score = evaluateBoard(board, rootPlayer) + terminalBonus(moves.length, turn, rootPlayer);
      this.table.set(key, { depth, score });
      return score;
    }

    let score: number;
    if (turn === rootPlayer) {
      score = -Infinity;
      for (const move of moves) {
        score = Math.max(score, this.alphaBeta(applyMove(board, move), opponent(turn), depth - 1, alpha, beta, rootPlayer, deadline));
        alpha = Math.max(alpha, score);
        if (alpha >= beta || Date.now() >= deadline) break;
      }
    } else {
      score = Infinity;
      for (const move of moves) {
        score = Math.min(score, this.alphaBeta(applyMove(board, move), opponent(turn), depth - 1, alpha, beta, rootPlayer, deadline));
        beta = Math.min(beta, score);
        if (alpha >= beta || Date.now() >= deadline) break;
      }
    }

    this.table.set(key, { depth, score });
    return score;
  }
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length || serializeMove(left).localeCompare(serializeMove(right)));
}

function terminalBonus(moveCount: number, turn: Player, rootPlayer: Player): number {
  if (moveCount > 0) return 0;
  return turn === rootPlayer ? -100000 : 100000;
}

function boardKey(board: Board): string {
  return board.map((row) => row.map((piece) => (piece ? `${piece.player[0]}${piece.king ? 'K' : 'M'}` : '__')).join('')).join('|');
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const advancement = piece.player === 'red' ? 7 - row : row;
      const centerControl = 4 - Math.abs(3.5 - row) - Math.abs(3.5 - col) / 2;
      const value = 100 + (piece.king ? 90 : advancement * 7) + centerControl * 5;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}