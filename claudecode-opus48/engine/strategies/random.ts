// Random strategy: picks a uniformly random legal move.
//
// This file is self-contained and imports only from the engine core
// (../board, ../types). It must NOT import from any other strategy file.

import { getLegalMoves } from '../board';
import { Color, GameState, Move, Strategy } from '../types';

/**
 * A tiny seeded PRNG (mulberry32). Given a 32-bit seed it produces a
 * deterministic sequence of floats in [0, 1). Used so tests are reproducible.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Simple material-count board evaluation from `color`'s perspective.
 * Kings are worth more than men. Higher is better for `color`.
 *
 * NOTE: RandomStrategy does NOT use this for move selection — it is kept
 * here purely for interface consistency with the other strategy files.
 */
export function evaluate(state: GameState, color: Color): number {
  const MAN = 1;
  const KING = 3;
  let score = 0;
  for (const row of state.board) {
    for (const cell of row) {
      if (!cell) continue;
      const value = cell.kind === 'king' ? KING : MAN;
      score += cell.color === color ? value : -value;
    }
  }
  return score;
}

/**
 * Chooses a legal move uniformly at random.
 *
 * Pass a numeric `seed` to the constructor for deterministic, reproducible
 * behaviour (uses a mulberry32 PRNG). With no seed, falls back to Math.random.
 */
export class RandomStrategy implements Strategy {
  readonly name = 'Random';

  private readonly rng: () => number;

  constructor(seed?: number) {
    this.rng = seed === undefined ? Math.random : mulberry32(seed);
  }

  chooseMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('RandomStrategy.chooseMove: no legal moves available');
    }
    const index = Math.floor(this.rng() * moves.length);
    // Guard against the (theoretically impossible) rng() === 1 case.
    const safeIndex = Math.min(index, moves.length - 1);
    return moves[safeIndex];
  }
}
