import { Player, GameState, Move, Board, Strategy } from '../types';
import { getLegalMoves, applyMoveToBoard } from '../gameEngine';

function opponent(p: Player): Player {
  return p === 'red' ? 'black' : 'red';
}

function evaluate(board: Board, player: Player): number {
  let score = 0;
  for (const row of board) {
    for (const piece of row) {
      if (!piece) continue;
      const value = piece.type === 'king' ? 3 : 1;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

function alphaBeta(
  board: Board,
  current: Player,
  forPlayer: Player,
  depth: number,
  alpha: number,
  beta: number
): number {
  const moves = getLegalMoves({ board, currentPlayer: current, moveHistory: [], winner: null, moveCount: 0 });

  if (depth === 0 || moves.length === 0) {
    return evaluate(board, forPlayer);
  }

  if (current === forPlayer) {
    let value = -Infinity;
    for (const move of moves) {
      const nextBoard = applyMoveToBoard(board, move);
      value = Math.max(value, alphaBeta(nextBoard, opponent(current), forPlayer, depth - 1, alpha, beta));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  } else {
    let value = Infinity;
    for (const move of moves) {
      const nextBoard = applyMoveToBoard(board, move);
      value = Math.min(value, alphaBeta(nextBoard, opponent(current), forPlayer, depth - 1, alpha, beta));
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return value;
  }
}

export class AlphaBetaStrategy implements Strategy {
  name = 'Alpha-Beta';

  selectMove(state: GameState): Move {
    const { board, currentPlayer } = state;
    const moves = getLegalMoves(state);

    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (const move of moves) {
      const nextBoard = applyMoveToBoard(board, move);
      const score = alphaBeta(nextBoard, opponent(currentPlayer), currentPlayer, 5, -Infinity, Infinity);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
