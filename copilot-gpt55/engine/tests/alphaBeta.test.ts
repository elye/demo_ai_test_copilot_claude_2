import { describe, expect, it } from 'vitest';
import { boardFromRows, createInitialState, createStateFromBoard, getLegalMoves, movesEqual } from '../board';
import { AlphaBetaStrategy } from '../strategies/alphaBeta';
import type { Strategy } from '../types';

describe('AlphaBetaStrategy', () => {
  it('implements the Strategy interface and returns a legal move', () => {
    const strategy: Strategy = new AlphaBetaStrategy(2);
    const state = createInitialState();
    const move = strategy.chooseMove(state);
    expect(move).not.toBeNull();
    expect(getLegalMoves(state).some((legalMove) => movesEqual(legalMove, move!))).toBe(true);
  });

  it('handles forced jumps', () => {
    const strategy = new AlphaBetaStrategy(2);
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
    const strategy = new AlphaBetaStrategy(2);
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
