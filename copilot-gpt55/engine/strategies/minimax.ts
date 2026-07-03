import { applyMove, getLegalMoves, opponent } from '../board';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class MinimaxStrategy implements Strategy {
  readonly name = 'Minimax';

  constructor(private readonly depth = 4) {}

  chooseMove(state: GameState): Move | null {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      return null;
    }

    let bestMove = legalMoves[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const move of legalMoves) {
      const score = minimax(applyMove(state, move), this.depth - 1, false, state.currentPlayer);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function minimax(state: GameState, depth: number, maximizing: boolean, rootPlayer: Player): number {
  if (depth === 0 || state.winner) {
    return evaluateState(state, rootPlayer);
  }

  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) {
    return state.currentPlayer === rootPlayer ? -10_000 : 10_000;
  }

  if (maximizing) {
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const move of legalMoves) {
      bestScore = Math.max(bestScore, minimax(applyMove(state, move), depth - 1, false, rootPlayer));
    }
    return bestScore;
  }

  let bestScore = Number.POSITIVE_INFINITY;
  for (const move of legalMoves) {
    bestScore = Math.min(bestScore, minimax(applyMove(state, move), depth - 1, true, rootPlayer));
  }
  return bestScore;
}

function evaluateState(state: GameState, player: Player): number {
  if (state.winner === player) {
    return 10_000;
  }
  if (state.winner === opponent(player)) {
    return -10_000;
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
      const baseValue = piece.kind === 'king' ? 170 : 100;
      const mobilityLane = col > 0 && col < 7 ? 8 : -4;
      const advancement = piece.kind === 'king' ? 0 : piece.player === 'red' ? (7 - row) * 4 : row * 4;
      const value = baseValue + mobilityLane + advancement;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}
