import { describe, it, expect } from 'vitest';
import { CheckersGameEngine } from '../engine';
import { RandomStrategy } from '../strategies/random';

describe('CheckersGameEngine', () => {
  it('should initialize correctly with standard initial board', () => {
    const strategyRed = new RandomStrategy();
    const strategyBlack = new RandomStrategy();
    const engine = new CheckersGameEngine({ strategyRed, strategyBlack });

    const gameState = engine.getGameState();
    expect(gameState.winner).toBeNull();
    expect(gameState.turn).toBe('RED');
    expect(gameState.moveHistory.length).toBe(0);
    expect(gameState.board.length).toBe(8);
  });

  it('should play a full game to completion or draw', async () => {
    const strategyRed = new RandomStrategy();
    const strategyBlack = new RandomStrategy();
    
    // We set maxMoves to a small number (e.g. 50) for a fast test run, 
    // or let it run to completion with full 150 moves. 
    // Let's set it to 60 moves to be completely sure it terminates quickly.
    const engine = new CheckersGameEngine({ 
      strategyRed, 
      strategyBlack,
      maxMoves: 60 
    });

    const finalState = await engine.playToCompletion();
    
    expect(finalState.winner).not.toBeNull();
    expect(finalState.moveHistory.length).toBeGreaterThan(0);
    expect(
      finalState.winner === 'RED' || 
      finalState.winner === 'BLACK' || 
      finalState.winner === 'DRAW'
    ).toBe(true);
  });
});
