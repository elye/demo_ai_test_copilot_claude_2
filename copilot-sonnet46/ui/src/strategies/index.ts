import { Strategy } from '../types';
import { RandomStrategy } from './random';
import { MinimaxStrategy } from './minimax';
import { AlphaBetaStrategy } from './alphaBeta';
import { MCTSStrategy } from './mcts';
import { IterativeDeepeningStrategy } from './iterativeDeepening';
import { HeuristicStrategy } from './heuristic';

export const STRATEGIES: Record<string, () => Strategy> = {
  Random: () => new RandomStrategy(),
  Minimax: () => new MinimaxStrategy(),
  'Alpha-Beta': () => new AlphaBetaStrategy(),
  MCTS: () => new MCTSStrategy(),
  'Iterative Deepening': () => new IterativeDeepeningStrategy(),
  Heuristic: () => new HeuristicStrategy(),
};

export const STRATEGY_NAMES = Object.keys(STRATEGIES);
