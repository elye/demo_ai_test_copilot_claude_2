// Iterative Deepening Strategy for Checkers with Transposition Table
import { BoardState, Move, Strategy } from '../types';
import { Board } from '../board';

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening (2s)';
  private timeLimit = 2000; // milliseconds
  private transpositionTable = new Map<string, { depth: number; score: number }>();

  getMove(board: BoardState): Move {
    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    // Clear transposition table for a new search
    this.transpositionTable.clear();

    let bestMove = legalMoves[0];
    let bestScore = -Infinity;
    const startTime = Date.now();

    // Iterative deepening: search to increasing depths
    for (let maxDepth = 1; maxDepth <= 20; maxDepth++) {
      // Check if we've exceeded time limit
      if (Date.now() - startTime > this.timeLimit) {
        break;
      }

      let depthBestMove = legalMoves[0];
      let depthBestScore = -Infinity;

      // Search all legal moves at current depth
      for (const move of legalMoves) {
        const newBoard = Board.makeMove(board, move);
        const score = this.alphaBeta(newBoard, 0, maxDepth, -Infinity, Infinity, false);

        if (score > depthBestScore) {
          depthBestScore = score;
          depthBestMove = move;
        }

        // Check time limit during move evaluation
        if (Date.now() - startTime > this.timeLimit) {
          return bestMove; // Return best move found so far if time is up
        }
      }

      // Update best move if we found a better one at this depth
      if (depthBestScore > bestScore) {
        bestScore = depthBestScore;
        bestMove = depthBestMove;
      }

      // Check if we've exceeded time limit before next iteration
      if (Date.now() - startTime > this.timeLimit) {
        break;
      }
    }

    return bestMove;
  }

  private alphaBeta(
    board: BoardState,
    depth: number,
    maxDepth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean
  ): number {
    const boardKey = this.boardToKey(board);
    
    // Check transposition table
    const cached = this.transpositionTable.get(boardKey);
    if (cached && cached.depth >= maxDepth - depth) {
      return cached.score;
    }

    // Check for terminal states
    const winner = Board.getWinner(board);
    if (winner !== null) {
      const currentPlayer = board.currentPlayer === 0 ? 1 : 0; // The player who just moved
      const score = winner === currentPlayer ? 10000 : -10000;
      this.transpositionTable.set(boardKey, { depth: maxDepth - depth, score });
      return score;
    }

    // Check if we've reached max depth
    if (depth >= maxDepth) {
      const score = this.evaluateBoard(board);
      this.transpositionTable.set(boardKey, { depth: maxDepth - depth, score });
      return score;
    }

    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      // No legal moves available - current player loses
      const score = -10000;
      this.transpositionTable.set(boardKey, { depth: maxDepth - depth, score });
      return score;
    }

    if (isMaximizing) {
      let maxScore = -Infinity;
      for (const move of legalMoves) {
        const newBoard = Board.makeMove(board, move);
        const score = this.alphaBeta(newBoard, depth + 1, maxDepth, alpha, beta, false);
        maxScore = Math.max(maxScore, score);
        alpha = Math.max(alpha, score);
        // Alpha-beta pruning: if beta <= alpha, we can stop searching this branch
        if (beta <= alpha) {
          break;
        }
      }
      this.transpositionTable.set(boardKey, { depth: maxDepth - depth, score: maxScore });
      return maxScore;
    } else {
      let minScore = Infinity;
      for (const move of legalMoves) {
        const newBoard = Board.makeMove(board, move);
        const score = this.alphaBeta(newBoard, depth + 1, maxDepth, alpha, beta, true);
        minScore = Math.min(minScore, score);
        beta = Math.min(beta, score);
        // Alpha-beta pruning: if beta <= alpha, we can stop searching this branch
        if (beta <= alpha) {
          break;
        }
      }
      this.transpositionTable.set(boardKey, { depth: maxDepth - depth, score: minScore });
      return minScore;
    }
  }

  private boardToKey(board: BoardState): string {
    // Convert board state to a string key for transposition table
    let key = '';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board.pieces[row][col];
        if (!piece) {
          key += '.';
        } else {
          // Encode piece as: player (0 or 1) + type (p for pawn, k for king)
          key += piece.player + (piece.type === 'pawn' ? 'p' : 'k');
        }
      }
    }
    key += '|' + board.currentPlayer;
    return key;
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
