import { describe, it } from 'vitest';
import { MCTSStrategy } from '../strategies/mcts';
import { verifyStrategy } from './testHelpers';

describe('MCTSStrategy', () => {
  it('implements Strategy and returns legal moves for forced jumps and endgames', () => {
    verifyStrategy(new MCTSStrategy());
  });
});
