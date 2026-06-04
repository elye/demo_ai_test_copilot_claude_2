import { BoardState, Move, Strategy, Player } from '../types';
import { Board } from '../board';

export class MCTSStrategy implements Strategy {
  name = 'MCTS (1000 sims)';
  private simulations = 1000;

  getMove(board: BoardState): Move {
    const legalMoves = Board.getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    let bestMove = legalMoves[0];
    let bestWinRate = -1;

    for (const move of legalMoves) {
      let wins = 0;
      for (let i = 0; i < this.simulations; i++) {
        const result = this.runSimulation(board, move);
        wins += result;
      }
      const winRate = wins / this.simulations;

      if (winRate > bestWinRate) {
        bestWinRate = winRate;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private runSimulation(board: BoardState, move: Move): number {
    const boardAfterMove = Board.makeMove(board, move);
    const originalPlayer = board.currentPlayer;

    const winner = this.playoutRandomly(boardAfterMove);

    if (winner === null) {
      return 0.5; // Draw
    } else if (winner === originalPlayer) {
      return 1; // Win for the player who made the move
    } else {
      return 0; // Loss
    }
  }

  private playoutRandomly(board: BoardState): Player | null {
    let currentBoard = board;

    while (true) {
      const winner = Board.getWinner(currentBoard);
      if (winner !== null) {
        return winner;
      }

      const legalMoves = Board.getLegalMoves(currentBoard);
      if (legalMoves.length === 0) {
        return currentBoard.currentPlayer === 0 ? 1 : 0;
      }

      const randomMove = legalMoves[Math.floor(Math.random() * legalMoves.length)];
      currentBoard = Board.makeMove(currentBoard, randomMove);
    }
  }
}
