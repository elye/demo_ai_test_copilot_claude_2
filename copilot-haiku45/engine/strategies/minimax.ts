import { BoardState, Move, Strategy } from '../types';
import { Board } from '../board';

export class MinimaxStrategy implements Strategy {
  name = 'Minimax (depth 4)';
  private maxDepth = 4;

  getMove(board: BoardState): Move {
    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    let bestMove = legalMoves[0];
    let bestScore = -Infinity;

    for (const move of legalMoves) {
      const newBoard = Board.makeMove(board, move);
      const score = this.minimax(newBoard, 0, false);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private minimax(board: BoardState, depth: number, isMaximizing: boolean): number {
    // Check for terminal states
    const winner = Board.getWinner(board);
    if (winner !== null) {
      // If current player lost, return a very negative score
      // If current player won, this shouldn't happen in normal flow
      // We evaluate from the perspective of the player who just moved
      // So if winner is known, penalize heavily for losing position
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
        const score = this.minimax(newBoard, depth + 1, false);
        maxScore = Math.max(maxScore, score);
      }
      return maxScore;
    } else {
      let minScore = Infinity;
      for (const move of legalMoves) {
        const newBoard = Board.makeMove(board, move);
        const score = this.minimax(newBoard, depth + 1, true);
        minScore = Math.min(minScore, score);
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
