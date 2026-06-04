import { Board } from './board';
import { BoardState, GameResult, Strategy } from './types';

export class GameEngine {
  static playGame(strategy0: Strategy, strategy1: Strategy, maxMoves = 500): GameResult {
    let board = Board.createInitialBoard();
    const strategies = [strategy0, strategy1];

    while (board.moveCount < maxMoves) {
      const winner = Board.getWinner(board);
      if (winner !== null) {
        return { winner, moveCount: board.moveCount };
      }

      const currentStrategy = strategies[board.currentPlayer];
      const legalMoves = Board.getLegalMoves(board);

      if (legalMoves.length === 0) {
        // Current player has no legal moves, loses
        const winner = board.currentPlayer === 0 ? 1 : 0;
        return { winner, moveCount: board.moveCount };
      }

      const move = currentStrategy.getMove(board);

      // Validate the move is legal
      const isLegal = legalMoves.some(
        m =>
          m.from.row === move.from.row &&
          m.from.col === move.from.col &&
          m.to.row === move.to.row &&
          m.to.col === move.to.col
      );

      if (!isLegal) {
        throw new Error(
          `Strategy ${currentStrategy.name} returned illegal move: ${JSON.stringify(move)}`
        );
      }

      board = Board.makeMove(board, move);
    }

    // Draw if game goes beyond max moves
    return { winner: null, moveCount: board.moveCount };
  }
}
