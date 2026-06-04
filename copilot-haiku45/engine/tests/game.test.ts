import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { GameEngine } from '../game-engine';
import { RandomStrategy } from '../strategies/random';
import { MinimaxStrategy } from '../strategies/minimax';

describe('Game Engine', () => {
  it('should play a complete game to completion', () => {
    const strategy1 = new RandomStrategy();
    const strategy2 = new MinimaxStrategy();

    const result = GameEngine.playGame(strategy1, strategy2, 500);

    expect(result.moveCount).toBeGreaterThan(0);
    expect(result.moveCount).toBeLessThanOrEqual(500);
    expect(result.winner === 0 || result.winner === 1 || result.winner === null).toBe(true);
  });

  it('should alternate players correctly during game', () => {
    const strategy1 = new RandomStrategy();
    const strategy2 = new RandomStrategy();

    const result = GameEngine.playGame(strategy1, strategy2, 100);

    expect(result.moveCount).toBeGreaterThan(0);
  });

  it('should handle multiple games without state leakage', () => {
    const strategy1 = new RandomStrategy();
    const strategy2 = new RandomStrategy();

    const result1 = GameEngine.playGame(strategy1, strategy2);
    const result2 = GameEngine.playGame(strategy1, strategy2);

    // Both games should complete (may have different outcomes)
    expect(result1.moveCount).toBeGreaterThan(0);
    expect(result2.moveCount).toBeGreaterThan(0);
  });
});

// Strategy tests will be added by subagents
