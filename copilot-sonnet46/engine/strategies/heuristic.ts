import { GameState, Move, Strategy, Board, Player, Position } from '../types';
import { getLegalMoves, applyMoveToBoard } from '../gameEngine';

function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      const isKing = piece.type === 'king';
      const pieceValue = 3 + (isKing ? 2 : 0);
      const sign = piece.player === player ? 1 : -1;

      let value = pieceValue;

      // Board control: center 4 squares (rows 3-4, cols 3-4)
      if (row >= 3 && row <= 4 && col >= 3 && col <= 4) {
        value += 0.5;
      }

      // Piece advancement
      if (piece.player === 'red') {
        value += 0.1 * (7 - row);
      } else {
        value += 0.1 * row;
      }

      // Edge safety
      if (col === 0 || col === 7) {
        value += 0.3;
      }

      score += sign * value;
    }
  }
  return score;
}

function alphaBeta(
  board: Board,
  currentPlayer: Player,
  maximizingPlayer: Player,
  depth: number,
  alpha: number,
  beta: number,
  moveHistory: Move[]
): number {
  const state: GameState = {
    board,
    currentPlayer,
    moveHistory,
    winner: null,
    moveCount: moveHistory.length,
  };

  const moves = getLegalMoves(state);

  if (depth === 0 || moves.length === 0) {
    if (moves.length === 0) {
      return currentPlayer === maximizingPlayer ? -Infinity : Infinity;
    }
    return evaluateBoard(board, maximizingPlayer);
  }

  if (currentPlayer === maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const newBoard = applyMoveToBoard(board, move);
      const evalScore = alphaBeta(
        newBoard,
        opponent(currentPlayer),
        maximizingPlayer,
        depth - 1,
        alpha,
        beta,
        [...moveHistory, move]
      );
      maxEval = Math.max(maxEval, evalScore);
      alpha = Math.max(alpha, evalScore);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const newBoard = applyMoveToBoard(board, move);
      const evalScore = alphaBeta(
        newBoard,
        opponent(currentPlayer),
        maximizingPlayer,
        depth - 1,
        alpha,
        beta,
        [...moveHistory, move]
      );
      minEval = Math.min(minEval, evalScore);
      beta = Math.min(beta, evalScore);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export class HeuristicStrategy implements Strategy {
  name = 'Heuristic';
  private readonly depth = 6;

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('No legal moves available');
    }

    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (const move of moves) {
      const newBoard = applyMoveToBoard(state.board, move);
      const score = alphaBeta(
        newBoard,
        opponent(state.currentPlayer),
        state.currentPlayer,
        this.depth - 1,
        -Infinity,
        Infinity,
        [...state.moveHistory, move]
      );
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
