/**
 * Re-exports the engine types and pure functions needed by the UI.
 * The strategy classes are instantiated here so the UI doesn't need
 * dynamic imports for each file.
 */
export type { Board, GameState, Move, Piece, PieceColor, Position, Strategy } from '../../engine/types.js';
export { createInitialState, getLegalMoves, applyMove, cloneState } from '../../engine/board.js';
export { playGame } from '../../engine/gameLoop.js';

// Lazy strategy loader — imported dynamically at runtime
import { RandomStrategy } from '../../engine/strategies/random.js';
import { MinimaxStrategy } from '../../engine/strategies/minimax.js';
import { AlphaBetaStrategy } from '../../engine/strategies/alphaBeta.js';
import { MCTSStrategy } from '../../engine/strategies/mcts.js';
import { IterativeDeepeningStrategy } from '../../engine/strategies/iterativeDeepening.js';
import { HeuristicStrategy } from '../../engine/strategies/heuristic.js';

export const STRATEGY_NAMES = [
  'Random',
  'Minimax',
  'Alpha-Beta',
  'MCTS',
  'Iterative Deepening',
  'Heuristic',
] as const;

export type StrategyName = typeof STRATEGY_NAMES[number];

import type { Strategy } from '../../engine/types.js';

export function createStrategy(name: StrategyName): Strategy {
  switch (name) {
    case 'Random': return new RandomStrategy();
    case 'Minimax': return new MinimaxStrategy();
    case 'Alpha-Beta': return new AlphaBetaStrategy();
    case 'MCTS': return new MCTSStrategy();
    case 'Iterative Deepening': return new IterativeDeepeningStrategy();
    case 'Heuristic': return new HeuristicStrategy();
  }
}
