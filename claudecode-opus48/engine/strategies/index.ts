// Central registry of all AI strategies.
// The tournament runner and the UI both build players from this list so there
// is a single source of truth for which strategies exist and how to construct
// fresh instances.

import { Strategy } from '../types';
import { RandomStrategy } from './random';
import { MinimaxStrategy } from './minimax';
import { AlphaBetaStrategy } from './alpha-beta';
import { MCTSStrategy } from './mcts';
import { IterativeDeepeningStrategy } from './iterative-deepening';
import { HeuristicStrategy } from './heuristic';

export {
  RandomStrategy,
  MinimaxStrategy,
  AlphaBetaStrategy,
  MCTSStrategy,
  IterativeDeepeningStrategy,
  HeuristicStrategy,
};

/** A registry entry: a stable id, a display label, and a factory for fresh instances. */
export interface StrategyEntry {
  id: string;
  label: string;
  /** Build a brand-new strategy instance (fresh internal state, e.g. TT). */
  create: () => Strategy;
}

/**
 * All selectable strategies. Each `create()` returns a fresh instance so that
 * stateful strategies (transposition tables, PRNGs) don't leak state across
 * games or between the two players in a single match.
 *
 * Tournament/UI use lighter-weight settings than the headline spec for the
 * heavier searchers so matches finish in reasonable time; the defaults still
 * match the requested algorithms.
 */
export const STRATEGIES: StrategyEntry[] = [
  { id: 'random', label: 'Random', create: () => new RandomStrategy() },
  { id: 'minimax', label: 'Minimax (depth 4)', create: () => new MinimaxStrategy(4) },
  { id: 'alpha-beta', label: 'Alpha-Beta (depth 6)', create: () => new AlphaBetaStrategy(6) },
  { id: 'mcts', label: 'MCTS (1000 sims)', create: () => new MCTSStrategy(1000) },
  {
    id: 'iterative-deepening',
    label: 'Iterative Deepening (2s)',
    create: () => new IterativeDeepeningStrategy(2000),
  },
  { id: 'heuristic', label: 'Heuristic', create: () => new HeuristicStrategy() },
];

/** Look up a registry entry by id. */
export function getStrategyEntry(id: string): StrategyEntry | undefined {
  return STRATEGIES.find((s) => s.id === id);
}
