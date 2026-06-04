import { Board, Player, PieceType, Strategy, GameState, Move } from '../types';
import { getLegalMoves, applyMoveToBoard } from '../gameEngine';

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  const opponent: Player = player === 'red' ? 'black' : 'red';
  for (const row of board) {
    for (const piece of row) {
      if (!piece) continue;
      const value = piece.type === 'king' ? 3 : 1;
      if (piece.player === player) {
        score += value;
      } else if (piece.player === opponent) {
        score -= value;
      }
    }
  }
  return score;
}

function minimax(
  board: Board,
  depth: number,
  isMaximizing: boolean,
  player: Player,
  currentPlayer: Player
): number {
  const moves = getLegalMoves({ board, currentPlayer, moveHistory: [], winner: null, moveCount: 0 });

  if (depth === 0 || moves.length === 0) {
    return evaluateBoard(board, player);
  }

  const opponent: Player = currentPlayer === 'red' ? 'black' : 'red';

  if (isMaximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const newBoard = applyMoveToBoard(board, move);
      const val = minimax(newBoard, depth - 1, false, player, opponent);
      if (val > best) best = val;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const newBoard = applyMoveToBoard(board, move);
      const val = minimax(newBoard, depth - 1, true, player, opponent);
      if (val < best) best = val;
    }
    return best;
  }
}

export class MinimaxStrategy implements Strategy {
  name = 'Minimax';

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('No legal moves available');
    }

    const player = state.currentPlayer;
    const opponent: Player = player === 'red' ? 'black' : 'red';
    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (const move of moves) {
      const newBoard = applyMoveToBoard(state.board, move);
      const score = minimax(newBoard, 3, false, player, opponent);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
