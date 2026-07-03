import type { Strategy } from '../types';
import { AlphaBetaStrategy } from './alphaBeta';
import { HeuristicEvaluatorStrategy } from './heuristicEvaluator';
import { IterativeDeepeningStrategy } from './iterativeDeepening';
import { MCTSStrategy } from './mcts';
import { MinimaxStrategy } from './minimax';
import { RandomStrategy } from './random';

export type StrategyKey = 'random' | 'minimax' | 'alphaBeta' | 'mcts' | 'iterativeDeepening' | 'heuristicEvaluator';

export const strategyLabels: Record<StrategyKey, string> = {
  random: 'Random',
  minimax: 'Minimax',
  alphaBeta: 'Alpha-Beta Pruning',
  mcts: 'Monte Carlo Tree Search',
  iterativeDeepening: 'Iterative Deepening',
  heuristicEvaluator: 'Heuristic Evaluator',
};

export function createStrategy(key: StrategyKey): Strategy {
  switch (key) {
    case 'random':
      return new RandomStrategy();
    case 'minimax':
      return new MinimaxStrategy();
    case 'alphaBeta':
      return new AlphaBetaStrategy();
    case 'mcts':
      return new MCTSStrategy();
    case 'iterativeDeepening':
      return new IterativeDeepeningStrategy();
    case 'heuristicEvaluator':
      return new HeuristicEvaluatorStrategy();
  }
}

export function createUiStrategy(key: StrategyKey): Strategy {
  switch (key) {
    case 'mcts':
      return new MCTSStrategy(250, 60);
    case 'iterativeDeepening':
      return new IterativeDeepeningStrategy(450);
    default:
      return createStrategy(key);
  }
}

export const strategyKeys = Object.keys(strategyLabels) as StrategyKey[];
