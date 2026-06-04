// Heuristic strategy: a greedy 1-ply weighted evaluator.
//
// For each legal move it applies the move and scores the resulting position
// from the moving side's perspective, picking the highest-scoring move. There
// is NO deep search — that's what distinguishes it from the minimax/alpha-beta
// strategies.
//
// Self-contained: imports only from the engine core (board + types).

import { Board, Color, GameState, Move, Strategy } from '../types';
import { applyMove, getLegalMoves, opponent, BOARD_SIZE } from '../board';

/** Tunable weights for the evaluation terms. */
export interface HeuristicWeights {
  /** Value of a man. */
  man: number;
  /** Value of a king (should exceed `man` significantly). */
  king: number;
  /** Bonus per piece occupying a central/strong square. */
  center: number;
  /** Bonus per man sitting on its own back rank (defensive). */
  backRank: number;
  /** Bonus per row of advancement a man has made toward promotion. */
  advancement: number;
  /** Magnitude returned for a terminal win/loss. */
  win: number;
}

export const DEFAULT_WEIGHTS: HeuristicWeights = {
  man: 100,
  king: 175,
  center: 8,
  backRank: 6,
  advancement: 4,
  win: 1_000_000,
};

/** The row a color's men promote on (red -> row 0, black -> row 7). */
function promotionRow(color: Color): number {
  return color === 'black' ? BOARD_SIZE - 1 : 0;
}

/** The back rank (home row) for a color. */
function backRankRow(color: Color): number {
  // Red's home is the bottom (row 7); black's home is the top (row 0).
  return color === 'red' ? BOARD_SIZE - 1 : 0;
}

/**
 * How many rows a man has advanced toward its promotion row.
 * 0 at the starting edge, up to BOARD_SIZE-1 at the promotion row.
 */
function advancement(color: Color, row: number): number {
  return color === 'red' ? BOARD_SIZE - 1 - row : row;
}

/** True for the four central squares region (strong, mobile squares). */
function isCentralSquare(row: number, col: number): boolean {
  return row >= 2 && row <= 5 && col >= 2 && col <= 5;
}

export class HeuristicStrategy implements Strategy {
  readonly name = 'Heuristic';
  private readonly weights: HeuristicWeights;

  constructor(weights: Partial<HeuristicWeights> = {}) {
    this.weights = { ...DEFAULT_WEIGHTS, ...weights };
  }

  /**
   * Weighted one-ply evaluation of `state` from `color`'s perspective.
   * Positive means good for `color`. Combines material (men + kings),
   * board control (center + back-rank defense) and man advancement.
   * Terminal positions return a large +/- value.
   */
  evaluate(state: GameState, color: Color): number {
    // Terminal: the side to move has no legal moves and therefore loses.
    if (getLegalMoves(state).length === 0) {
      return state.turn === color ? -this.weights.win : this.weights.win;
    }

    const w = this.weights;
    const board: Board = state.board;
    const foe = opponent(color);

    let myMen = 0;
    let myKings = 0;
    let foeMen = 0;
    let foeKings = 0;
    let positional = 0; // center + back-rank + advancement, from color's view

    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const cell = board[row][col];
        if (!cell) continue;

        const mine = cell.color === color;
        const sign = mine ? 1 : -1;

        if (cell.kind === 'king') {
          if (mine) myKings++;
          else foeKings++;
        } else {
          if (mine) myMen++;
          else foeMen++;
        }

        // Board control: central squares are strong for any piece.
        if (isCentralSquare(row, col)) {
          positional += sign * w.center;
        }

        if (cell.kind === 'man') {
          // Back-rank defense: a man holding its home row blocks promotion.
          if (row === backRankRow(cell.color)) {
            positional += sign * w.backRank;
          }
          // Advancement: men closer to their promotion row score higher.
          positional += sign * w.advancement * advancement(cell.color, row);
        }
      }
    }

    // Material, counting both totals and the difference vs the opponent. The
    // difference doubles the weight of an imbalance, rewarding trades that
    // gain material.
    const material =
      w.man * (myMen - foeMen) +
      w.king * (myKings - foeKings) +
      w.man * (myMen - foeMen) +
      w.king * (myKings - foeKings);

    return material + positional;
  }

  chooseMove(state: GameState): Move {
    const color = state.turn;
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('HeuristicStrategy.chooseMove: no legal moves available');
    }

    let bestMove = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const score = this.evaluate(next, color);
      // Strictly greater => deterministic tie-break keeps the first best move.
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}
