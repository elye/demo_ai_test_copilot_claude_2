import { BoardState, PlayerColor, Move } from '../types';
import { Strategy } from '../strategy';
import { findLegalMoves, applyMove } from '../board';

/**
 * Board evaluation function inside the alpha-beta strategy file.
 * Features:
 * - Piece weight: pawn = 100, king = 175
 * - Center control bonus: central positions (rows 2-5, cols 2-5) receive +10 bounty.
 * - Back-row protection: pieces on the home row (row 7 for RED, row 0 for BLACK) receive +15 bonus.
 * - Pawn advancement: pawns that have advanced closer to promotion receive a small progression bonus (+5 per row advanced).
 * - Side safety: pieces on the edges (col 0 or col 7) cannot be captured, and thus get +10 bonus.
 */
export function evaluateBoard(board: BoardState, player: PlayerColor): number {
  let score = 0;
  const opponent: PlayerColor = player === 'RED' ? 'BLACK' : 'RED';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        let pieceValue = 0;
        if (piece.type === 'PAWN') {
          pieceValue = 100;

          // Pawn advancement progression bonus
          if (piece.color === 'RED') {
            pieceValue += (7 - r) * 5;
          } else {
            pieceValue += r * 5;
          }
        } else if (piece.type === 'KING') {
          pieceValue = 175;
        }

        // Center control: rows 2-5 and cols 2-5
        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) {
          pieceValue += 10;
        }

        // Back-row protection
        if (piece.color === 'RED' && r === 7) {
          pieceValue += 15;
        } else if (piece.color === 'BLACK' && r === 0) {
          pieceValue += 15;
        }

        // Side edge safety
        if (c === 0 || c === 7) {
          pieceValue += 10;
        }

        // Accumulate score
        if (piece.color === player) {
          score += pieceValue;
        } else if (piece.color === opponent) {
          score -= pieceValue;
        }
      }
    }
  }

  return score;
}

export class AlphaBetaStrategy implements Strategy {
  readonly name = 'Alpha-Beta';
  private depth: number;

  constructor(depth: number = 5) {
    this.depth = depth;
  }

  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    const depth = this.depth;
    const rootPlayer = turn;

    let bestMove: Move | null = null;
    let alpha = -Infinity;
    const beta = Infinity;

    // Optional optimization: Sort jumps to front if we are sorting.
    // However, legalMoves already contains only jumps if any jumps exist due to standard checkers rules.
    for (const move of legalMoves) {
      const nextBoard = applyMove(board, move);
      const nextPlayer: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

      // Perform Alpha-Beta search. Turn is now opponent's, so it is a minimizing level.
      const value = this.alphabeta(nextBoard, depth - 1, alpha, beta, false, nextPlayer, rootPlayer);
      if (value > alpha) {
        alpha = value;
        bestMove = move;
      }
    }

    if (!bestMove) {
      return legalMoves[0];
    }
    return bestMove;
  }

  private alphabeta(
    board: BoardState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    currentTurn: PlayerColor,
    rootPlayer: PlayerColor
  ): number {
    const opponentOfRoot: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

    // Fetch legal moves to see if target state is terminal (current player has no moves)
    const legalMoves = findLegalMoves(board, currentTurn);
    if (legalMoves.length === 0) {
      // Current turn player cannot move, so state is terminal: opponent wins!
      const winner = currentTurn === 'RED' ? 'BLACK' : 'RED';
      if (winner === rootPlayer) {
        return 1000000 - (this.depth - depth); // Prefer faster win
      } else {
        return -1000000 + (this.depth - depth); // Delay loss
      }
    }

    if (depth === 0) {
      return evaluateBoard(board, rootPlayer);
    }

    const nextTurn: PlayerColor = currentTurn === 'RED' ? 'BLACK' : 'RED';

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of legalMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.alphabeta(nextBoard, depth - 1, alpha, beta, false, nextTurn, rootPlayer);
        maxEval = Math.max(maxEval, evaluation);
        alpha = Math.max(alpha, evaluation);
        if (beta <= alpha) {
          break; // Beta cut-off
        }
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of legalMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.alphabeta(nextBoard, depth - 1, alpha, beta, true, nextTurn, rootPlayer);
        minEval = Math.min(minEval, evaluation);
        beta = Math.min(beta, evaluation);
        if (beta <= alpha) {
          break; // Alpha cut-off
        }
      }
      return minEval;
    }
  }
}
