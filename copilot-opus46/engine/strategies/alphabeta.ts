import type { Strategy } from '../strategy.js';
import type { GameState, Move, Player, PieceType, Board } from '../types.js';
import { getLegalMoves, applyMove, getOpponent, getPieceCounts } from '../board.js';

const MAX_DEPTH = 6;

export class AlphaBetaStrategy implements Strategy {
  readonly name = 'Alpha-Beta';

  pickMove(state: GameState, player: Player, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    const orderedMoves = this.orderMoves(legalMoves);
    let bestMove = orderedMoves[0];
    let bestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (const move of orderedMoves) {
      const newState = applyMove(state, move);
      const score = this.minimax(newState, MAX_DEPTH - 1, alpha, beta, false, player);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      alpha = Math.max(alpha, score);
    }

    return bestMove;
  }

  private minimax(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    maximizingPlayer: Player
  ): number {
    const moves = getLegalMoves(state);

    if (depth === 0 || moves.length === 0) {
      return this.evaluate(state, maximizingPlayer);
    }

    const orderedMoves = this.orderMoves(moves);

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of orderedMoves) {
        const newState = applyMove(state, move);
        const eval_ = this.minimax(newState, depth - 1, alpha, beta, false, maximizingPlayer);
        maxEval = Math.max(maxEval, eval_);
        alpha = Math.max(alpha, eval_);
        if (beta <= alpha) {
          break;
        }
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of orderedMoves) {
        const newState = applyMove(state, move);
        const eval_ = this.minimax(newState, depth - 1, alpha, beta, true, maximizingPlayer);
        minEval = Math.min(minEval, eval_);
        beta = Math.min(beta, eval_);
        if (beta <= alpha) {
          break;
        }
      }
      return minEval;
    }
  }

  private evaluate(state: GameState, player: Player): number {
    const opponent = getOpponent(player);
    const board = state.board;
    const size = board.length;

    let score = 0;

    const centerCols = [2, 3, 4, 5];
    const centerRows = [2, 3, 4, 5];

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const cell = board[row][col];
        if (!cell) continue;

        const isOwn = cell.player === player;
        const multiplier = isOwn ? 1 : -1;

        // Piece value: men=1, kings=3
        const pieceValue = cell.type === 'king' ? 3 : 1;
        score += multiplier * pieceValue;

        // Center control bonus
        if (centerRows.includes(row) && centerCols.includes(col)) {
          score += multiplier * 0.3;
        }

        // Back row defense (keeping pieces on back row)
        if (isOwn) {
          const backRow = player === 'red' ? 0 : size - 1;
          if (row === backRow && cell.type !== 'king') {
            score += 0.5;
          }
        } else {
          const backRow = opponent === 'red' ? 0 : size - 1;
          if (row === backRow && cell.type !== 'king') {
            score -= 0.5;
          }
        }

        // Piece advancement toward kinging
        if (cell.type !== 'king') {
          if (isOwn) {
            const advancement = player === 'red' ? row / (size - 1) : (size - 1 - row) / (size - 1);
            score += advancement * 0.4;
          } else {
            const advancement = opponent === 'red' ? row / (size - 1) : (size - 1 - row) / (size - 1);
            score -= advancement * 0.4;
          }
        }
      }
    }

    return score;
  }

  private orderMoves(moves: Move[]): Move[] {
    return [...moves].sort((a, b) => b.jumps.length - a.jumps.length);
  }
}
