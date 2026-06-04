import type { Strategy } from '../strategy.js';
import type { GameState, Move, Player, PieceType, Board } from '../types.js';
import { getLegalMoves, applyMove, getOpponent, getPieceCounts } from '../board.js';

const PIECE_WEIGHT = 100;
const KING_WEIGHT = 300;
const CENTER_BONUS = 15;
const EXTENDED_CENTER_BONUS = 5;
const ADVANCEMENT_BONUS = 5;
const KING_CENTER_BONUS = 10;
const BACK_ROW_BONUS = 8;
const MOBILITY_BONUS = 3;
const CAPTURE_BONUS = 12;
const SEARCH_DEPTH = 5;

const CENTER_SQUARES: [number, number][] = [
  [3, 3], [3, 4], [4, 3], [4, 4],
];

const EXTENDED_CENTER_SQUARES: [number, number][] = [
  [2, 2], [2, 3], [2, 4], [2, 5],
  [3, 2], [3, 5],
  [4, 2], [4, 5],
  [5, 2], [5, 3], [5, 4], [5, 5],
];

function isCenter(row: number, col: number): boolean {
  return CENTER_SQUARES.some(([r, c]) => r === row && c === col);
}

function isExtendedCenter(row: number, col: number): boolean {
  return EXTENDED_CENTER_SQUARES.some(([r, c]) => r === row && c === col);
}

function evaluate(state: GameState, player: Player): number {
  const opponent = getOpponent(player);
  let score = 0;

  const board = state.board;
  const totalPieces = getPieceCounts(board);

  // Piece count
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;

      const isOwn = piece.player === player;
      const sign = isOwn ? 1 : -1;

      // Material value
      if (piece.type === 'king') {
        score += sign * KING_WEIGHT;
      } else {
        score += sign * PIECE_WEIGHT;
      }

      // Board control - center squares
      if (isCenter(row, col)) {
        score += sign * CENTER_BONUS;
      } else if (isExtendedCenter(row, col)) {
        score += sign * EXTENDED_CENTER_BONUS;
      }

      // Piece advancement (men only)
      if (piece.type === 'man') {
        if (piece.player === 'red') {
          // Red advances upward (row 7 -> row 0)
          score += sign * ((7 - row) * ADVANCEMENT_BONUS);
        } else {
          // Black advances downward (row 0 -> row 7)
          score += sign * (row * ADVANCEMENT_BONUS);
        }
      }

      // King positioning - kings in center get bonus
      if (piece.type === 'king') {
        if (isCenter(row, col)) {
          score += sign * KING_CENTER_BONUS;
        }
      }

      // Back row defense
      if (piece.type === 'man') {
        if (piece.player === 'red' && row === 7) {
          score += sign * BACK_ROW_BONUS;
        } else if (piece.player === 'black' && row === 0) {
          score += sign * BACK_ROW_BONUS;
        }
      }
    }
  }

  // Mobility
  const ownMoves = getLegalMoves(state);
  score += ownMoves.length * MOBILITY_BONUS;

  // Capture potential
  const ownCaptures = ownMoves.filter(m => m.jumps.length > 0);
  score += ownCaptures.length * CAPTURE_BONUS;

  return score;
}

function alphaBeta(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: boolean,
  player: Player,
): number {
  const currentPlayer = maximizingPlayer ? player : getOpponent(player);
  const moves = getLegalMoves(state);

  if (depth === 0 || moves.length === 0) {
    return evaluate(state, player);
  }

  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const newState = applyMove(state, move);
      const evalScore = alphaBeta(newState, depth - 1, alpha, beta, false, player);
      maxEval = Math.max(maxEval, evalScore);
      alpha = Math.max(alpha, evalScore);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const newState = applyMove(state, move);
      const evalScore = alphaBeta(newState, depth - 1, alpha, beta, true, player);
      minEval = Math.min(minEval, evalScore);
      beta = Math.min(beta, evalScore);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export class HeuristicStrategy implements Strategy {
  readonly name = 'Heuristic';

  pickMove(state: GameState, player: Player, legalMoves: Move[]): Move {
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    let bestMove = legalMoves[0];
    let bestScore = -Infinity;

    for (const move of legalMoves) {
      const newState = applyMove(state, move);
      const score = alphaBeta(newState, SEARCH_DEPTH - 1, -Infinity, Infinity, false, player);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }
}
