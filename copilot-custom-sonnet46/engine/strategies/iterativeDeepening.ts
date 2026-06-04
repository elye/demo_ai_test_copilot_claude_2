import { Board, GameState, Move, Strategy } from '../types.js';
import { getLegalMoves, applyMove } from '../board.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _proc: any = typeof globalThis !== 'undefined' && (globalThis as any).process ? (globalThis as any).process : null;
const TIME_LIMIT_MS: number = (_proc?.env?.ID_TIME_MS ? parseInt(_proc.env.ID_TIME_MS, 10) : null) ?? 2000;

function boardHash(state: GameState): string {
  const rows = state.board.map(row =>
    row.map(sq => {
      if (!sq) return '.';
      if (sq.color === 'black') return sq.type === 'king' ? 'B' : 'b';
      return sq.type === 'king' ? 'R' : 'r';
    }).join('')
  ).join('|');
  return rows + ':' + state.currentPlayer;
}

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening';
  private transpositionTable: Map<string, { score: number; depth: number }> = new Map();

  evaluateBoard(board: Board): number {
    let score = 0;
    for (let row = 0; row < board.length; row++) {
      for (let col = 0; col < board[row].length; col++) {
        const sq = board[row][col];
        if (!sq) continue;
        const value = sq.type === 'king' ? 1.7 : 1;
        // Advancement bonus
        let advancement = 0;
        if (sq.color === 'black') {
          advancement = row / (board.length - 1) * 0.3;
        } else {
          advancement = (board.length - 1 - row) / (board.length - 1) * 0.3;
        }
        // Back-rank defense bonus
        let defense = 0;
        if (sq.color === 'black' && row === 7) defense = 0.1;
        if (sq.color === 'red' && row === 0) defense = 0.1;

        const total = value + advancement + defense;
        if (sq.color === 'black') {
          score += total;
        } else {
          score -= total;
        }
      }
    }
    return score;
  }

  alphaBeta(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    startTime: number,
    timeLimit: number
  ): number {
    // Check time
    if (Date.now() - startTime >= timeLimit) {
      return this.evaluateBoard(state.board);
    }

    // Terminal states
    if (state.status === 'black') return 1000;
    if (state.status === 'red') return -1000;
    if (state.status === 'draw') return 0;

    if (depth === 0) {
      return this.evaluateBoard(state.board);
    }

    const key = boardHash(state);
    const cached = this.transpositionTable.get(key);
    if (cached && cached.depth >= depth) {
      return cached.score;
    }

    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      // No moves: current player loses
      return isMaximizing ? -1000 : 1000;
    }

    let best: number;
    if (isMaximizing) {
      best = -Infinity;
      for (const move of moves) {
        const next = applyMove(state, move);
        const score = this.alphaBeta(next, depth - 1, alpha, beta, false, startTime, timeLimit);
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
    } else {
      best = Infinity;
      for (const move of moves) {
        const next = applyMove(state, move);
        const score = this.alphaBeta(next, depth - 1, alpha, beta, true, startTime, timeLimit);
        best = Math.min(best, score);
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
    }

    this.transpositionTable.set(key, { score: best, depth });
    return best;
  }

  selectMove(state: GameState): Move {
    const timeLimit: number = (_proc?.env?.ID_TIME_MS ? parseInt(_proc.env.ID_TIME_MS, 10) : null) ?? TIME_LIMIT_MS;
    const startTime = Date.now();
    const moves = getLegalMoves(state);
    if (moves.length === 0) throw new Error('No legal moves available');

    // Fallback: random legal move
    let bestMove: Move = moves[Math.floor(Math.random() * moves.length)];
    const isMaximizing = state.currentPlayer === 'black';

    this.transpositionTable.clear();

    for (let depth = 1; depth <= 20; depth++) {
      if (Date.now() - startTime >= timeLimit) break;

      let bestScore = isMaximizing ? -Infinity : Infinity;
      let depthBest: Move = moves[0];

      for (const move of moves) {
        if (Date.now() - startTime >= timeLimit) break;
        const next = applyMove(state, move);
        const score = this.alphaBeta(
          next,
          depth - 1,
          -Infinity,
          Infinity,
          !isMaximizing,
          startTime,
          timeLimit
        );
        if (isMaximizing ? score > bestScore : score < bestScore) {
          bestScore = score;
          depthBest = move;
        }
      }

      if (Date.now() - startTime < timeLimit) {
        bestMove = depthBest;
      }
    }

    return bestMove;
  }
}
