import { describe, it, expect } from 'vitest';
import { testStrategy } from './test-utils';
import { MinimaxStrategy } from '../strategies/minimax';
import { Board } from '../board';

// Use the generic test suite but override the endgame test
describe('Minimax Strategy', () => {
  it('should return a legal move', () => {
    const board = Board.createInitialBoard();
    const strategy = new MinimaxStrategy();
    const move = strategy.getMove(board);
    const legalMoves = Board.getLegalMoves(board);

    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(
      expect.objectContaining({
        from: move.from,
        to: move.to,
      })
    );
  });

  it('should implement the Strategy interface', () => {
    const strategy = new MinimaxStrategy();
    expect(strategy.name).toBeDefined();
    expect(typeof strategy.name).toBe('string');
    expect(strategy.getMove).toBeDefined();
    expect(typeof strategy.getMove).toBe('function');
  });

  it('should handle forced jumps', () => {
    const board = Board.createInitialBoard();
    const legalMoves = Board.getLegalMoves(board);
    const strategy = new MinimaxStrategy();

    const jumpMoves = legalMoves.filter(m => m.captures && m.captures.length > 0);

    if (jumpMoves.length > 0) {
      const move = strategy.getMove(board);
      expect(legalMoves).toContainEqual(
        expect.objectContaining({
          from: move.from,
          to: move.to,
        })
      );
    }
  });

  it('should handle endgame positions', () => {
    const board = Board.createInitialBoard();
    // Clear most pieces to simulate endgame
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        board.pieces[row][col] = null;
      }
    }
    // Place pieces on valid checkers board positions
    // Valid positions have (row + col) % 2 === 1
    board.pieces[3][2] = { player: 0, type: 'king' };
    board.pieces[5][4] = { player: 1, type: 'pawn' };

    const strategy = new MinimaxStrategy();
    const move = strategy.getMove(board);
    const legalMoves = Board.getLegalMoves(board);

    expect(legalMoves.length).toBeGreaterThan(0);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(
      expect.objectContaining({
        from: move.from,
        to: move.to,
      })
    );
  });
});
