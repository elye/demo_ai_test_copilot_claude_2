import type { Strategy } from '../strategy.js';
import { RandomStrategy } from './random.js';
import { MinimaxStrategy } from './minimax.js';
import { AlphaBetaStrategy } from './alphabeta.js';
import { MCTSStrategy } from './mcts.js';
import { IterativeDeepeningStrategy } from './iterativeDeepening.js';
import { HeuristicStrategy } from './heuristic.js';

export {
  RandomStrategy,
  MinimaxStrategy,
  AlphaBetaStrategy,
  MCTSStrategy,
  IterativeDeepeningStrategy,
  HeuristicStrategy,
};

/** A factory entry: stable id + a constructor producing a fresh instance. */
export interface StrategyEntry {
  id: string;
  label: string;
  create: () => Strategy;
}

/**
 * Central registry of all available strategies. The UI and tournament runner
 * both consume this so the list stays in sync.
 */
export const STRATEGY_REGISTRY: StrategyEntry[] = [
  { id: 'random', label: 'Random', create: () => new RandomStrategy() },
  { id: 'minimax', label: 'Minimax (depth 4)', create: () => new MinimaxStrategy() },
  { id: 'alphabeta', label: 'Alpha-Beta (depth 6)', create: () => new AlphaBetaStrategy() },
  { id: 'mcts', label: 'MCTS (1000 sims)', create: () => new MCTSStrategy() },
  {
    id: 'iterative',
    label: 'Iterative Deepening (2s)',
    create: () => new IterativeDeepeningStrategy(),
  },
  { id: 'heuristic', label: 'Heuristic Evaluator', create: () => new HeuristicStrategy() },
];

export function getStrategyEntry(id: string): StrategyEntry | undefined {
  return STRATEGY_REGISTRY.find((s) => s.id === id);
}
