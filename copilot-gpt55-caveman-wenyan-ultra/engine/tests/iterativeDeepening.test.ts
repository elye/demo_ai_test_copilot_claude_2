import { describe, expect, it } from 'vitest';
import { getLegalMoves, isLegalMove, makeBoard } from '../board';
import type { Strategy } from '../types';
import { IterativeDeepeningStrategy } from '../strategies/iterativeDeepening';

describe('IterativeDeepeningStrategy', () => {
  it('implements Strategy interface and returns a legal move', () => {
    const strategy: Strategy = new IterativeDeepeningStrategy(40);
    const board = makeBoard([{ row: 2, col: 1, player: 'red' }, { row: 5, col: 4, player: 'black' }]);
    expect(strategy.name).toBe('Iterative Deepening');
    expect(isLegalMove(board, 'red', strategy.selectMove(board, 'red'))).toBe(true);
  });

  it('handles forced jumps', () => {
    const strategy = new IterativeDeepeningStrategy(40);
    const board = makeBoard([{ row: 2, col: 1, player: 'red' }, { row: 3, col: 2, player: 'black' }]);
    const move = strategy.selectMove(board, 'red');
    expect(move?.captures).toHaveLength(1);
    expect(getLegalMoves(board, 'red')).toHaveLength(1);
  });

  it('handles endgame positions', () => {
    const strategy = new IterativeDeepeningStrategy(40);
    const board = makeBoard([{ row: 0, col: 1, player: 'black' }]);
    expect(strategy.selectMove(board, 'red')).toBeNull();
  });
});