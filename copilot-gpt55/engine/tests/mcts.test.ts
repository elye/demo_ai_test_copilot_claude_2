import { describe, expect, it } from 'vitest';
import { boardFromRows, createInitialState, createStateFromBoard, getLegalMoves, movesEqual } from '../board';
import { MCTSStrategy } from '../strategies/mcts';
import type { Strategy } from '../types';

describe('MCTSStrategy', () => {
  it('implements the Strategy interface and returns a legal move', () => {
    const strategy: Strategy = new MCTSStrategy(20, 12);
    const state = createInitialState();
    const move = strategy.chooseMove(state);
    expect(move).not.toBeNull();
    expect(getLegalMoves(state).some((legalMove) => movesEqual(legalMove, move!))).toBe(true);
  });

  it('handles forced jumps', () => {
    const strategy = new MCTSStrategy(20, 12);
    const state = createStateFromBoard(boardFromRows([
      '........',
      '........',
      '........',
      '........',
      '...b....',
      '..r.....',
      '........',
      '........',
    ]), 'red');
    expect(strategy.chooseMove(state)?.captures.length).toBeGreaterThan(0);
  });

  it('handles endgame positions', () => {
    const strategy = new MCTSStrategy(20, 12);
    const playable = createStateFromBoard(boardFromRows([
      '........',
      '........',
      '........',
      '...b....',
      '........',
      '..r.....',
      '........',
      '........',
    ]), 'red');
    const blocked = createStateFromBoard(boardFromRows([
      '..r.....',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ]), 'red');
    expect(strategy.chooseMove(playable)).not.toBeNull();
    expect(strategy.chooseMove(blocked)).toBeNull();
  });
});
