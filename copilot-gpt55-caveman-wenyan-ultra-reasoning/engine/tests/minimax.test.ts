import { describe, it } from 'vitest';
import { MinimaxStrategy } from '../strategies/minimax';
import { verifyStrategy } from './testHelpers';

describe('MinimaxStrategy', () => {
  it('implements Strategy and returns legal moves for forced jumps and endgames', () => {
    verifyStrategy(new MinimaxStrategy());
  });
});
