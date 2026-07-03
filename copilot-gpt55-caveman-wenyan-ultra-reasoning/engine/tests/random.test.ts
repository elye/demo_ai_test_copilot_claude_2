import { describe, it } from 'vitest';
import { RandomStrategy } from '../strategies/random';
import { verifyStrategy } from './testHelpers';

describe('RandomStrategy', () => {
  it('implements Strategy and returns legal moves for forced jumps and endgames', () => {
    verifyStrategy(new RandomStrategy());
  });
});
