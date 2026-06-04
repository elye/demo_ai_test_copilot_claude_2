import { Strategy, StrategyFactory } from "../types";
import RandomStrategy from "./random";
import MinimaxStrategy from "./minimax";
import AlphaBetaStrategy from "./alphabeta";
import MctsStrategy from "./mcts";
import IterativeDeepeningStrategy from "./iterativeDeepening";
import HeuristicStrategy from "./heuristic";

/**
 * Central registry mapping a strategy's display name to a factory that creates
 * a fresh instance. Used by the tournament runner and the web UI.
 */
export const STRATEGIES: Record<string, StrategyFactory> = {
  Random: () => new RandomStrategy(),
  Minimax: () => new MinimaxStrategy(),
  "Alpha-Beta": () => new AlphaBetaStrategy(),
  MCTS: () => new MctsStrategy(),
  "Iterative Deepening": () => new IterativeDeepeningStrategy(),
  Heuristic: () => new HeuristicStrategy(),
};

/** All registered strategy names, in display order. */
export const strategyNames: string[] = Object.keys(STRATEGIES);

/** Create a strategy instance by name. Throws if the name is unknown. */
export function createStrategy(name: string): Strategy {
  const factory = STRATEGIES[name];
  if (!factory) throw new Error(`Unknown strategy: ${name}`);
  return factory();
}

export {
  RandomStrategy,
  MinimaxStrategy,
  AlphaBetaStrategy,
  MctsStrategy,
  IterativeDeepeningStrategy,
  HeuristicStrategy,
};
