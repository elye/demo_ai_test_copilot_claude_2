import { describe, it } from 'vitest';
import { AlphaBetaStrategy } from '../strategies/alphaBeta';
import { verifyStrategy } from './testHelpers';

describe('AlphaBetaStrategy', () => {
  it('implements Strategy and returns legal moves for forced jumps and endgames', () => {
    verifyStrategy(new AlphaBetaStrategy());
  });
});
