import { describe, expect, it } from 'vitest';
import { playGame } from '../checkers';
import { RandomStrategy } from '../strategies/random';

describe('game engine', () => {
  it('runs a full game to completion', () => {
    const result = playGame(new RandomStrategy(), new RandomStrategy(), 80);
    expect(['red-win', 'black-win', 'draw']).toContain(result.status);
    expect(result.status).not.toBe('playing');
    expect(result.moves.length).toBeLessThanOrEqual(80);
  });
});