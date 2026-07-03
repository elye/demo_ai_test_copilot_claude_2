import type { Strategy } from '../types';
import { AlphaBetaStrategy } from './alphaBeta';
import { HeuristicEvaluatorStrategy } from './heuristic';
import { IterativeDeepeningStrategy } from './iterativeDeepening';
import { MCTSStrategy } from './mcts';
import { MinimaxStrategy } from './minimax';
import { RandomStrategy } from './random';

export const strategyFactories: Record<string, () => Strategy> = {
  random: () => new RandomStrategy(),
  minimax: () => new MinimaxStrategy(),
  alphaBeta: () => new AlphaBetaStrategy(),
  mcts: () => new MCTSStrategy(),
  iterativeDeepening: () => new IterativeDeepeningStrategy(),
  heuristic: () => new HeuristicEvaluatorStrategy(),
};

export const strategyOptions = Object.entries(strategyFactories).map(([id, factory]) => ({
  id,
  name: factory().name,
}));

export { AlphaBetaStrategy } from './alphaBeta';
export { HeuristicEvaluatorStrategy } from './heuristic';
export { IterativeDeepeningStrategy } from './iterativeDeepening';
export { MCTSStrategy } from './mcts';
export { MinimaxStrategy } from './minimax';
export { RandomStrategy } from './random';
