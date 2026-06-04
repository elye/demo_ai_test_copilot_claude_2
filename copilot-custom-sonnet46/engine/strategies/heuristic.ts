import { getLegalMoves, applyMove } from '../board.js';
import type { Board, GameState, Move, Strategy } from '../types.js';

export function evaluateBoard(board: Board): number {
  let pieceScore = 0;
  let advancementScore = 0;
  let centerScore = 0;
  let backRankScore = 0;
  let kingSafetyScore = 0;
  let mobilityScore = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = board[row][col];
      if (!square) continue;

      const isBlack = square.color === 'black';
      const isKing = square.type === 'king';
      const sign = isBlack ? 1 : -1;

      // 1. Piece count
      pieceScore += sign * (isKing ? 2 : 1);

      // 2. Piece advancement (only for men)
      if (!isKing) {
        const advancement = isBlack ? row / 7 : (7 - row) / 7;
        advancementScore += sign * advancement;
      }

      // 3. Board control / center
      if (col >= 2 && col <= 5 && row >= 2 && row <= 5) {
        centerScore += sign * 1;
      }

      // 4. Back-rank guard
      if (isBlack && row === 7) {
        backRankScore += 1;
      } else if (!isBlack && row === 0) {
        backRankScore -= 1;
      }

      // 5. King safety
      if (isKing) {
        const distFromEdge = Math.min(row, 7 - row, col, 7 - col);
        kingSafetyScore += sign * distFromEdge;
      }

      // 6. Mobility approximation — count empty diagonal neighbors
      const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      let emptyDiagonals = 0;
      for (const [dr, dc] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === null) {
          emptyDiagonals++;
        }
      }
      mobilityScore += sign * emptyDiagonals;
    }
  }

  return (
    3.0 * pieceScore +
    0.5 * advancementScore +
    0.3 * centerScore +
    0.4 * backRankScore +
    0.2 * kingSafetyScore +
    0.1 * mobilityScore
  );
}

export class HeuristicStrategy implements Strategy {
  name = 'Heuristic';

  private alphaBeta(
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
      return isMaximizing ? -1000 : 1000;
    }

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const nextState = applyMove(state, move);
        const evalScore = this.alphaBeta(nextState, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const nextState = applyMove(state, move);
        const evalScore = this.alphaBeta(nextState, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('No legal moves available');
    }

    const isBlack = state.currentPlayer === 'black';
    const isMaximizing = isBlack;

    let bestMove = moves[0];
    let bestScore = isMaximizing ? -Infinity : Infinity;

    for (const move of moves) {
      const nextState = applyMove(state, move);
      const score = this.alphaBeta(nextState, 3, -Infinity, Infinity, !isMaximizing);

      if (isMaximizing ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
