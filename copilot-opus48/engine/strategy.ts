import type { GameState, Move } from './board.js';

/**
 * Common interface implemented by every AI strategy.
 *
 * A strategy is given the current game state and the list of legal moves
 * (already filtered for mandatory captures by the engine). It must return one
 * of those moves. Strategies may import engine helpers from `board.ts`
 * (move generation, applyMove, evaluation primitives) but must NOT depend on
 * each other — each strategy is fully self-contained, including its own board
 * evaluation function.
 */
export interface Strategy {
  /** Human-readable, unique name shown in the UI and tournament table. */
  readonly name: string;

  /**
   * Choose a move to play.
   * @param state       Current game state (board + player to move).
   * @param legalMoves  Non-empty list of legal moves for the current player.
   * @returns           One of the moves from `legalMoves`.
   */
  chooseMove(state: GameState, legalMoves: Move[]): Move;
}
