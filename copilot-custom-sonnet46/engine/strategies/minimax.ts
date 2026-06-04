import type { Board, GameState, Move, Strategy } from '../types.js';
import { getLegalMoves, applyMove } from '../board.js';

function evaluateBoard(board: Board): number {
  let score = 0;
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      const square = board[row][col];
      if (!square) continue;
      const baseValue = square.type === 'king' ? 1.5 : 1;
      let positional = 0;
      if (square.type === 'man') {
        if (square.color === 'black') {
          positional = (row / 7) * 0.1;
        } else {
          positional = ((7 - row) / 7) * 0.1;
        }
      }
      const value = baseValue + positional;
      if (square.color === 'black') {
        score += value;
      } else {
        score -= value;
      }
    }
  }
  return score;
}

function minimax(state: GameState, depth: number, isMaximizing: boolean): number {
  if (state.status !== 'ongoing') {
    if (state.status === 'black') return 1000;
    if (state.status === 'red') return -1000;
    return 0;
  }

  const moves = getLegalMoves(state);

  if (depth === 0 || moves.length === 0) {
    return evaluateBoard(state.board);
  }

  if (isMaximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      best = Math.max(best, minimax(next, depth - 1, false));
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      best = Math.min(best, minimax(next, depth - 1, true));
    }
    return best;
  }
}

export class MinimaxStrategy implements Strategy {
  name = 'Minimax';
  private depth = 4;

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
      const score = minimax(next, this.depth - 1, !isMaximizing);
      if (isMaximizing ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
