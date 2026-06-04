import { BoardState, Move, Strategy } from '../types';
import { Board } from '../board';

export class HeuristicStrategy implements Strategy {
  name = 'Heuristic Evaluator';

  getMove(board: BoardState): Move {
    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    // Evaluate all legal moves and return the best one
    let bestMove = legalMoves[0];
    let bestScore = this.evaluateMove(board, bestMove);

    for (let i = 1; i < legalMoves.length; i++) {
      const move = legalMoves[i];
      const score = this.evaluateMove(board, move);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private evaluateMove(board: BoardState, move: Move): number {
    // Apply the move to a temporary board
    const newBoard = Board.makeMove(board, move);

    // Bonus for captures
    let score = (move.captures?.length || 0) * 10;

    // Bonus for creating a king
    const movingPiece = board.pieces[move.from.row][move.from.col];
    if (movingPiece && movingPiece.type === 'pawn') {
      const isKinging =
        (movingPiece.player === 0 && move.to.row === 7) ||
        (movingPiece.player === 1 && move.to.row === 0);
      if (isKinging) {
        score += 8;
      }
    }

    // Bonus for advancing pawns (distance toward opponent's side)
    if (movingPiece && movingPiece.type === 'pawn') {
      const advancement =
        movingPiece.player === 0
          ? move.to.row - move.from.row
          : move.from.row - move.to.row;
      score += advancement * 0.5;
    }

    // Bonus for board position (evaluate the resulting board state)
    const boardScore = this.evaluateBoard(newBoard);
    score += boardScore;

    return score;
  }

  private evaluateBoard(board: BoardState): number {
    const currentPlayer = board.currentPlayer;
    const opponent = currentPlayer === 0 ? 1 : 0;

    let score = 0;

    // Count pieces and kings
    let currentPieces = 0;
    let currentKings = 0;
    let opponentPieces = 0;
    let opponentKings = 0;

    // Board control/centralization and advancement scores
    let currentCentralization = 0;
    let opponentCentralization = 0;
    let currentAdvancement = 0;
    let opponentAdvancement = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board.pieces[row][col];
        if (!piece) continue;

        // Count pieces
        if (piece.player === currentPlayer) {
          currentPieces++;
          if (piece.type === 'king') {
            currentKings++;
          }
          // Centralization: pieces in middle 4 columns are better
          if (col >= 2 && col <= 5) {
            currentCentralization += 0.2;
          }
          // Advancement: distance toward opponent
          if (piece.type === 'pawn') {
            currentAdvancement +=
              currentPlayer === 0 ? row / 8 : (7 - row) / 8;
          } else {
            // Kings get partial advancement bonus
            currentAdvancement +=
              currentPlayer === 0 ? row / 16 : (7 - row) / 16;
          }
        } else {
          opponentPieces++;
          if (piece.type === 'king') {
            opponentKings++;
          }
          // Centralization
          if (col >= 2 && col <= 5) {
            opponentCentralization += 0.2;
          }
          // Advancement
          if (piece.type === 'pawn') {
            opponentAdvancement +=
              opponent === 0 ? row / 8 : (7 - row) / 8;
          } else {
            opponentAdvancement +=
              opponent === 0 ? row / 16 : (7 - row) / 16;
          }
        }
      }
    }

    // Weighted evaluation
    // Piece count difference (weight: 1.0)
    score += (currentPieces - opponentPieces) * 1.0;

    // King count bonus (weight: 0.5)
    score += (currentKings - opponentKings) * 0.5;

    // Board control/centralization (weight: 0.2)
    score += (currentCentralization - opponentCentralization) * 0.2;

    // Advancement score (weight: 0.3)
    score += (currentAdvancement - opponentAdvancement) * 0.3;

    return score;
  }
}
