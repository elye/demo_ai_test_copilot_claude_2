import { BoardState, PlayerColor, Move, PieceType, Piece } from '../types';
import { Strategy } from '../strategy';
import { findLegalMoves, applyMove, checkWinner } from '../board';

/**
 * Board evaluation function inside the minimax strategy file itself.
 * Features:
 * - Piece weight: pawn = 100, king = 175
 * - Center control bonus: central positions (rows 2-5, cols 2-5) receive +10 bounty to make the AI occupy the middle squares.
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
        } else if (piece.type === 'KING') {
          pieceValue = 175;
        }

        // Center control: rows 2-5 and cols 2-5
        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) {
          pieceValue += 10;
        }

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

export class MinimaxStrategy implements Strategy {
  readonly name = 'Minimax';
  private depth: number;

  constructor(depth: number = 4) {
    this.depth = depth;
  }

  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    const depth = this.depth;
    const rootPlayer = turn;

    let bestMove: Move | null = null;
    let bestValue = -Infinity;

    for (const move of legalMoves) {
      // Simulate move
      const nextBoard = applyMove(board, move);
      const nextPlayer: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';
      
      // Perform minimax search. Since we just made a turn for rootPlayer, 
      // the next level is minimizing (from the opponent's perspective).
      const value = this.minimax(nextBoard, depth - 1, false, nextPlayer, rootPlayer);
      if (value > bestValue) {
        bestValue = value;
        bestMove = move;
      }
    }

    if (!bestMove) {
      return legalMoves[0];
    }
    return bestMove;
  }

  private minimax(
    board: BoardState,
    depth: number,
    isMaximizing: boolean,
    currentTurn: PlayerColor,
    rootPlayer: PlayerColor
  ): number {
    const opponentOfRoot: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

    // Verify if there is a winner in the current simulated state
    const winner = checkWinner(board, currentTurn);
    if (winner) {
      if (winner === rootPlayer) {
        return 1000000 - (this.depth - depth); // Prefer faster win
      } else if (winner === opponentOfRoot) {
        return -1000000 + (this.depth - depth); // Delay unavoidable loss
      } else {
        return 0; // Draw
      }
    }

    if (depth === 0) {
      return evaluateBoard(board, rootPlayer);
    }

    const legalMoves = findLegalMoves(board, currentTurn);
    if (legalMoves.length === 0) {
      // Current player cannot move, so they lose!
      const winnerColor = currentTurn === 'RED' ? 'BLACK' : 'RED';
      if (winnerColor === rootPlayer) {
        return 1000000 - (this.depth - depth);
      } else {
        return -1000000 + (this.depth - depth);
      }
    }

    const nextTurn: PlayerColor = currentTurn === 'RED' ? 'BLACK' : 'RED';

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of legalMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.minimax(nextBoard, depth - 1, false, nextTurn, rootPlayer);
        maxEval = Math.max(maxEval, evaluation);
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of legalMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.minimax(nextBoard, depth - 1, true, nextTurn, rootPlayer);
        minEval = Math.min(minEval, evaluation);
      }
      return minEval;
    }
  }
}
