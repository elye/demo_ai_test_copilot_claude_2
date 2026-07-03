import { describe, it } from 'vitest';
import { IterativeDeepeningStrategy } from '../strategies/iterativeDeepening';
import { verifyStrategy } from './testHelpers';

describe('IterativeDeepeningStrategy', () => {
  it('implements Strategy and returns legal moves for forced jumps and endgames', () => {
    verifyStrategy(new IterativeDeepeningStrategy());
  });
});
