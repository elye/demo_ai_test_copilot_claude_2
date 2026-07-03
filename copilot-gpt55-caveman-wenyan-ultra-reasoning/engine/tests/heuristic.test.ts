import { describe, it } from 'vitest';
import { HeuristicEvaluatorStrategy } from '../strategies/heuristic';
import { verifyStrategy } from './testHelpers';

describe('HeuristicEvaluatorStrategy', () => {
  it('implements Strategy and returns legal moves for forced jumps and endgames', () => {
    verifyStrategy(new HeuristicEvaluatorStrategy());
  });
});
