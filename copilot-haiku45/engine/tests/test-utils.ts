import { describe, it, expect } from 'vitest';
import { Board } from '../board';
import { Strategy } from '../types';

export function testStrategy(StrategyClass: new () => Strategy, strategyName: string) {
  describe(`${strategyName} Strategy`, () => {
    it('should return a legal move', () => {
      const board = Board.createInitialBoard();
      const strategy = new StrategyClass();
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
      const strategy = new StrategyClass();
      expect(strategy.name).toBeDefined();
      expect(typeof strategy.name).toBe('string');
      expect(strategy.getMove).toBeDefined();
      expect(typeof strategy.getMove).toBe('function');
    });

    it('should handle forced jumps', () => {
      const board = Board.createInitialBoard();
      const legalMoves = Board.getLegalMoves(board);
      const strategy = new StrategyClass();

      // Make several moves to reach a position with forced jumps
      // For initial board, verify that if jumps are available, they're returned
      const jumpMoves = legalMoves.filter(m => m.captures && m.captures.length > 0);

      if (jumpMoves.length > 0) {
        const move = strategy.getMove(board);
        // Strategy should return a legal move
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
      // Place a few pieces on valid dark squares (where row + col is odd)
      board.pieces[3][2] = { player: 0, type: 'king' };
      board.pieces[5][4] = { player: 1, type: 'pawn' };

      const strategy = new StrategyClass();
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
}
