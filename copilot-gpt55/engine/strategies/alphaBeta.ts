import { applyMove, getLegalMoves, opponent } from '../board';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class AlphaBetaStrategy implements Strategy {
  readonly name = 'Alpha-Beta Pruning';

  constructor(private readonly depth = 6) {}

  chooseMove(state: GameState): Move | null {
    const legalMoves = orderMoves(getLegalMoves(state));
    if (legalMoves.length === 0) {
      return null;
    }

    let bestMove = legalMoves[0];
    let alpha = Number.NEGATIVE_INFINITY;
    for (const move of legalMoves) {
      const score = alphaBeta(applyMove(state, move), this.depth - 1, alpha, Number.POSITIVE_INFINITY, false, state.currentPlayer);
      if (score > alpha) {
        alpha = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function alphaBeta(state: GameState, depth: number, alpha: number, beta: number, maximizing: boolean, rootPlayer: Player): number {
  if (depth === 0 || state.winner) {
    return evaluateState(state, rootPlayer);
  }

  const legalMoves = orderMoves(getLegalMoves(state));
  if (legalMoves.length === 0) {
    return state.currentPlayer === rootPlayer ? -20_000 : 20_000;
  }

  if (maximizing) {
    let value = Number.NEGATIVE_INFINITY;
    for (const move of legalMoves) {
      value = Math.max(value, alphaBeta(applyMove(state, move), depth - 1, alpha, beta, false, rootPlayer));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) {
        break;
      }
    }
    return value;
  }

  let value = Number.POSITIVE_INFINITY;
  for (const move of legalMoves) {
    value = Math.min(value, alphaBeta(applyMove(state, move), depth - 1, alpha, beta, true, rootPlayer));
    beta = Math.min(beta, value);
    if (alpha >= beta) {
      break;
    }
  }
  return value;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length);
}

function evaluateState(state: GameState, player: Player): number {
  if (state.winner === player) {
    return 20_000;
  }
  if (state.winner === opponent(player)) {
    return -20_000;
  }
  if (state.winner === 'draw') {
    return 0;
  }
  return evaluateBoard(state.board, player);
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        continue;
      }
      const centerBonus = 10 - Math.abs(3.5 - row) - Math.abs(3.5 - col);
      const backRankGuard = piece.kind === 'man' && ((piece.player === 'red' && row === 7) || (piece.player === 'black' && row === 0)) ? 12 : 0;
      const value = (piece.kind === 'king' ? 180 : 100) + centerBonus + backRankGuard;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}
