// Alpha-Beta Pruning Strategy for Checkers
import { BoardState, Move, Strategy } from '../types';
import { Board } from '../board';

export class AlphaBetaStrategy implements Strategy {
  name = 'Alpha-Beta (depth 6)';
  private maxDepth = 6;

  getMove(board: BoardState): Move {
    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    let bestMove = legalMoves[0];
    let bestScore = -Infinity;

    for (const move of legalMoves) {
      const newBoard = Board.makeMove(board, move);
      const score = this.alphaBeta(newBoard, 0, -Infinity, Infinity, false);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private alphaBeta(
    board: BoardState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean
  ): number {
    // Check for terminal states
    const winner = Board.getWinner(board);
    if (winner !== null) {
      const currentPlayer = board.currentPlayer === 0 ? 1 : 0; // The player who just moved
      return winner === currentPlayer ? 10000 : -10000;
    }

    // Check if we've reached max depth
    if (depth >= this.maxDepth) {
      return this.evaluateBoard(board);
    }

    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      // No legal moves available - current player loses
      return -10000;
    }

    if (isMaximizing) {
      let maxScore = -Infinity;
      for (const move of legalMoves) {
        const newBoard = Board.makeMove(board, move);
        const score = this.alphaBeta(newBoard, depth + 1, alpha, beta, false);
        maxScore = Math.max(maxScore, score);
        alpha = Math.max(alpha, score);
        // Alpha-beta pruning: if beta <= alpha, we can stop searching this branch
        if (beta <= alpha) {
          break;
        }
      }
      return maxScore;
    } else {
      let minScore = Infinity;
      for (const move of legalMoves) {
        const newBoard = Board.makeMove(board, move);
        const score = this.alphaBeta(newBoard, depth + 1, alpha, beta, true);
        minScore = Math.min(minScore, score);
        beta = Math.min(beta, score);
        // Alpha-beta pruning: if beta <= alpha, we can stop searching this branch
        if (beta <= alpha) {
          break;
        }
      }
      return minScore;
    }
  }

  private evaluateBoard(board: BoardState): number {
    let score = 0;

    // Evaluate from the perspective of player 0
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board.pieces[row][col];
        if (!piece) continue;

        let pieceValue = 0;

        // King pieces are worth more than pawns
        if (piece.type === 'king') {
          pieceValue = 5;
        } else {
          pieceValue = 1;
          // Pawns closer to promotion are worth more
          if (piece.player === 0) {
            // Player 0 moving down (toward row 7)
            pieceValue += (row / 8) * 0.5;
          } else {
            // Player 1 moving up (toward row 0)
            pieceValue += ((7 - row) / 8) * 0.5;
          }
        }

        // Board control - prefer pieces in center and advanced positions
        const distanceFromCenter = Math.abs(col - 3.5);
        const centerBonus = (4 - distanceFromCenter) * 0.1;
        pieceValue += centerBonus;

        if (piece.player === 0) {
          score += pieceValue;
        } else {
          score -= pieceValue;
        }
      }
    }

    return score;
  }
}
