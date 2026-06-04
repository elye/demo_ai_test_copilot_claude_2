import { GameState, Strategy } from './types.js';
import { applyMove, createInitialState, getLegalMoves } from './board.js';

export interface GameResult {
  winner: 'red' | 'black' | 'draw';
  moveCount: number;
  finalState: GameState;
}

/**
 * Play a full game between two strategies.
 * @param redStrategy  Strategy for the red player
 * @param blackStrategy Strategy for the black player
 * @param maxMoves  Safety cap to prevent infinite games (default 300)
 */
export function playGame(
  blackStrategy: Strategy,
  redStrategy: Strategy,
  maxMoves = 300,
): GameResult {
  let state: GameState = createInitialState();

  while (state.status === 'ongoing' && state.moveCount < maxMoves) {
    const strategy = state.currentPlayer === 'black' ? blackStrategy : redStrategy;
    const moves = getLegalMoves(state);

    if (moves.length === 0) break;

    const chosen = strategy.selectMove(state);
    state = applyMove(state, chosen);
  }

  const winner: GameResult['winner'] =
    state.status === 'ongoing' ? 'draw' : state.status;

  return { winner, moveCount: state.moveCount, finalState: state };
}
