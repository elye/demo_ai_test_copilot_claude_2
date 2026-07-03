import { describe, expect, it } from 'vitest';
import { getLegalMoves, isLegalMove, makeBoard } from '../board';
import type { Strategy } from '../types';
import { AlphaBetaStrategy } from '../strategies/alphaBeta';

describe('AlphaBetaStrategy', () => {
  it('implements Strategy interface and returns a legal move', () => {
    const strategy: Strategy = new AlphaBetaStrategy(2);
    const board = makeBoard([{ row: 2, col: 1, player: 'red' }, { row: 5, col: 4, player: 'black' }]);
    expect(strategy.name).toBe('Alpha-Beta Pruning');
    expect(isLegalMove(board, 'red', strategy.selectMove(board, 'red'))).toBe(true);
  });

  it('handles forced jumps', () => {
    const strategy = new AlphaBetaStrategy(2);
    const board = makeBoard([{ row: 2, col: 1, player: 'red' }, { row: 3, col: 2, player: 'black' }]);
    const move = strategy.selectMove(board, 'red');
    expect(move?.captures).toHaveLength(1);
    expect(getLegalMoves(board, 'red')).toHaveLength(1);
  });

  it('handles endgame positions', () => {
    const strategy = new AlphaBetaStrategy(2);
    const board = makeBoard([{ row: 0, col: 1, player: 'black' }]);
    expect(strategy.selectMove(board, 'red')).toBeNull();
  });
});