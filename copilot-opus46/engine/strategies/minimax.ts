import { Strategy } from '../strategy.js';
import { GameState, Move, Player, PieceType, Board } from '../types.js';
import { getLegalMoves, applyMove, getOpponent, getPieceCounts } from '../board.js';

const MAX_DEPTH = 4;

export class MinimaxStrategy implements Strategy {
  readonly name = 'Minimax';

  pickMove(state: GameState, player: Player, legalMoves: Move[]): Move {
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    let bestMove = legalMoves[0];
    let bestScore = -Infinity;

    for (const move of legalMoves) {
      const newState = applyMove(state, move);
      const score = this.minimax(newState, MAX_DEPTH - 1, false, player, -Infinity, Infinity);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private minimax(
    state: GameState,
    depth: number,
    isMaximizing: boolean,
    maximizingPlayer: Player,
    alpha: number,
    beta: number
  ): number {
    const moves = getLegalMoves(state);

    if (depth === 0 || moves.length === 0) {
      return this.evaluate(state.board, maximizingPlayer);
    }

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const newState = applyMove(state, move);
        const eval_ = this.minimax(newState, depth - 1, false, maximizingPlayer, alpha, beta);
        maxEval = Math.max(maxEval, eval_);
        alpha = Math.max(alpha, eval_);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const newState = applyMove(state, move);
        const eval_ = this.minimax(newState, depth - 1, true, maximizingPlayer, alpha, beta);
        minEval = Math.min(minEval, eval_);
        beta = Math.min(beta, eval_);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  private evaluate(board: Board, maximizingPlayer: Player): number {
    const opponent = getOpponent(maximizingPlayer);
    let score = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (!piece) continue;

        const isOwn = piece.player === maximizingPlayer;
        const sign = isOwn ? 1 : -1;

        // Material value: men=1, kings=3
        const materialValue = piece.type === PieceType.King ? 3 : 1;
        score += sign * materialValue;

        // Positional advantage: center control
        const centerBonus = this.getCenterBonus(row, col);
        score += sign * centerBonus;

        // Piece advancement (only for men, not kings)
        if (piece.type === PieceType.Man) {
          const advancement = this.getAdvancement(row, piece.player);
          score += sign * advancement;
        }
      }
    }

    return score;
  }

  private getCenterBonus(row: number, col: number): number {
    // Center squares (rows 3-4, cols 2-5) get a bonus
    if (row >= 3 && row <= 4 && col >= 2 && col <= 5) {
      return 0.3;
    }
    // Near-center squares get a smaller bonus
    if (row >= 2 && row <= 5 && col >= 1 && col <= 6) {
      return 0.1;
    }
    return 0;
  }

  private getAdvancement(row: number, player: Player): number {
    // How far the piece has advanced toward promotion
    if (player === Player.Red) {
      // Red moves up (row 7 -> row 0)
      return (7 - row) * 0.05;
    } else {
      // Black moves down (row 0 -> row 7)
      return row * 0.05;
    }
  }
}
