// Game loop: plays two strategies against each other to completion.

import { applyMove, countPieces, createInitialState, getLegalMoves, opponent } from './board';
import { Color, GameResult, GameState, Move, Strategy } from './types';

export interface PlayOptions {
  /** Hard cap on plies to avoid infinite games. Default 200. */
  maxMoves?: number;
  /**
   * Number of consecutive non-capturing moves before declaring a draw
   * (40-move no-capture rule). Default 80 plies (40 per side).
   */
  noProgressLimit?: number;
  /** Which color the first strategy plays. Default 'red' (red moves first). */
  firstStrategyColor?: Color;
  /** Optional callback invoked after each applied move. */
  onMove?: (move: Move, state: GameState) => void;
}

/**
 * Play a full game between two strategies.
 *
 * `strategyA` plays `firstStrategyColor` (default red, which moves first).
 * Returns the result including the winner and full move/state history.
 */
export function playGame(
  strategyA: Strategy,
  strategyB: Strategy,
  options: PlayOptions = {},
): GameResult {
  const maxMoves = options.maxMoves ?? 200;
  const noProgressLimit = options.noProgressLimit ?? 80;
  const firstColor = options.firstStrategyColor ?? 'red';

  const byColor: Record<Color, Strategy> = {
    [firstColor]: strategyA,
    [opponent(firstColor)]: strategyB,
  } as Record<Color, Strategy>;

  let state = createInitialState();
  const moves: Move[] = [];
  const states: GameState[] = [state];
  let noProgress = 0;

  while (moves.length < maxMoves) {
    const legal = getLegalMoves(state);
    if (legal.length === 0) {
      // Side to move cannot move: they lose.
      return {
        winner: opponent(state.turn),
        moves,
        states,
        reason: 'no-moves',
      };
    }

    const strategy = byColor[state.turn];
    const move = strategy.chooseMove(state);

    // Track progress for the draw rule.
    if (move.captures.length > 0) noProgress = 0;
    else noProgress++;

    state = applyMove(state, move);
    moves.push(move);
    states.push(state);
    options.onMove?.(move, state);

    if (noProgress >= noProgressLimit) {
      return { winner: 'draw', moves, states, reason: 'no-progress' };
    }
  }

  // Move cap reached: decide by material, else draw.
  const counts = countPieces(state.board);
  let winner: Color | 'draw';
  if (counts.red > counts.black) winner = 'red';
  else if (counts.black > counts.red) winner = 'black';
  else winner = 'draw';
  return { winner, moves, states, reason: 'max-moves' };
}
