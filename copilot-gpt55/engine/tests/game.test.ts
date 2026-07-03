import { describe, expect, it } from 'vitest';
import { playGame } from '../game';
import { RandomStrategy } from '../strategies/random';

describe('game engine', () => {
  it('runs a full game to completion', () => {
    const result = playGame(new RandomStrategy(), new RandomStrategy(), { maxPlies: 260 });
    expect(result.winner).toMatch(/red|black|draw/);
    expect(result.finalState.winner).toBe(result.winner);
    expect(result.moves.length).toBeGreaterThan(0);
  });
});
