import type { Board, GameState, Move, Strategy } from '../types.js';
import { getLegalMoves, applyMove } from '../board.js';

function evaluateBoard(board: Board): number {
  let score = 0;
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      const square = board[row][col];
      if (!square) continue;
      const baseValue = square.type === 'king' ? 1.6 : 1;
      let positional = 0;
      if (square.type === 'man') {
        if (square.color === 'black') {
          positional = (row / 7) * 0.15;
        } else {
          positional = ((7 - row) / 7) * 0.15;
        }
      }
      // Center control bonus: columns 2-5 and rows 2-5
      const centerBonus = (col >= 2 && col <= 5 && row >= 2 && row <= 5) ? 0.05 : 0;
      const value = baseValue + positional + centerBonus;
      if (square.color === 'black') {
        score += value;
      } else {
        score -= value;
      }
    }
  }
  return score;
}

function alphaBeta(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean
): number {
  if (state.status !== 'ongoing') {
    if (state.status === 'black') return 1000;
    if (state.status === 'red') return -1000;
    return 0;
  }

  if (depth === 0) {
    return evaluateBoard(state.board);
  }

  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    return evaluateBoard(state.board);
  }

  if (isMaximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      best = Math.max(best, alphaBeta(next, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      best = Math.min(best, alphaBeta(next, depth - 1, alpha, beta, true));
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }
}

export class AlphaBetaStrategy implements Strategy {
  name = 'Alpha-Beta';
  private depth = 6;

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('No legal moves available');
    }

    const isMaximizing = state.currentPlayer === 'black';
    let bestMove = moves[0];
    let bestScore = isMaximizing ? -Infinity : Infinity;

    for (const move of moves) {
      const next = applyMove(state, move);
      const score = alphaBeta(next, this.depth - 1, -Infinity, Infinity, !isMaximizing);
      if (isMaximizing ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
