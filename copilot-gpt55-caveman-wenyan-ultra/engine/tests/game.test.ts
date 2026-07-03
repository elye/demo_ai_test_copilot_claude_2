import { describe, expect, it } from 'vitest';
import { createInitialBoard } from '../board';
import { playGame } from '../game';
import { RandomStrategy } from '../strategies/random';

describe('game engine', () => {
  it('runs a full game to completion', () => {
    const result = playGame(new RandomStrategy(), new RandomStrategy(), createInitialBoard(), 300);
    expect(['red', 'black', 'draw']).toContain(result.winner);
    expect(result.turns).toBeGreaterThan(0);
    expect(result.turns).toBeLessThanOrEqual(300);
  });
});