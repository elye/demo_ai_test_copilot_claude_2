import { applyMove, getLegalMoves, opponent, serializeBoard } from '../board';
import type { Board, GameState, Move, Player, Strategy } from '../types';

interface TableEntry {
  depth: number;
  score: number;
}

export class IterativeDeepeningStrategy implements Strategy {
  readonly name = 'Iterative Deepening';
  private readonly table = new Map<string, TableEntry>();

  constructor(private readonly timeLimitMs = 2000, private readonly maxDepth = 8) {}

  chooseMove(state: GameState): Move | null {
    const legalMoves = orderMoves(getLegalMoves(state));
    if (legalMoves.length === 0) {
      return null;
    }
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    const deadline = Date.now() + this.timeLimitMs;
    let bestMove = legalMoves[0];

    for (let depth = 1; depth <= this.maxDepth && Date.now() < deadline; depth += 1) {
      let depthBestMove = bestMove;
      let alpha = Number.NEGATIVE_INFINITY;
      let completedDepth = true;

      for (const move of legalMoves) {
        if (Date.now() >= deadline) {
          completedDepth = false;
          break;
        }
        const score = alphaBeta(applyMove(state, move), depth - 1, alpha, Number.POSITIVE_INFINITY, false, state.currentPlayer, deadline, this.table);
        if (score > alpha) {
          alpha = score;
          depthBestMove = move;
        }
      }

      if (completedDepth) {
        bestMove = depthBestMove;
      }
    }

    return bestMove;
  }
}

function alphaBeta(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  rootPlayer: Player,
  deadline: number,
  table: Map<string, TableEntry>,
): number {
  if (Date.now() >= deadline || depth === 0 || state.winner) {
    return evaluateState(state, rootPlayer);
  }

  const key = `${serializeBoard(state.board)}|${state.currentPlayer}|${depth}|${maximizing ? 'max' : 'min'}`;
  const cached = table.get(key);
  if (cached && cached.depth >= depth) {
    return cached.score;
  }

  const legalMoves = orderMoves(getLegalMoves(state));
  if (legalMoves.length === 0) {
    return state.currentPlayer === rootPlayer ? -30_000 : 30_000;
  }

  let value: number;
  if (maximizing) {
    value = Number.NEGATIVE_INFINITY;
    for (const move of legalMoves) {
      value = Math.max(value, alphaBeta(applyMove(state, move), depth - 1, alpha, beta, false, rootPlayer, deadline, table));
      alpha = Math.max(alpha, value);
      if (alpha >= beta || Date.now() >= deadline) {
        break;
      }
    }
  } else {
    value = Number.POSITIVE_INFINITY;
    for (const move of legalMoves) {
      value = Math.min(value, alphaBeta(applyMove(state, move), depth - 1, alpha, beta, true, rootPlayer, deadline, table));
      beta = Math.min(beta, value);
      if (alpha >= beta || Date.now() >= deadline) {
        break;
      }
    }
  }

  table.set(key, { depth, score: value });
  return value;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length);
}

function evaluateState(state: GameState, player: Player): number {
  if (state.winner === player) {
    return 30_000;
  }
  if (state.winner === opponent(player)) {
    return -30_000;
  }
  if (state.winner === 'draw') {
    return 0;
  }
  return evaluateBoard(state.board, player);
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        continue;
      }
      const edgePenalty = col === 0 || col === 7 ? -8 : 0;
      const center = 12 - Math.abs(3.5 - row) * 2 - Math.abs(3.5 - col) * 2;
      const advancement = piece.kind === 'king' ? 0 : piece.player === 'red' ? (7 - row) * 6 : row * 6;
      const value = (piece.kind === 'king' ? 190 : 100) + center + advancement + edgePenalty;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}
