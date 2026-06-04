import { describe, it, expect } from 'vitest';
import { RandomStrategy } from '../strategies/random';
import { createInitialGameState, getLegalMoves } from '../board';
import { Player, PieceType } from '../types';
import type { GameState, Move } from '../types';

describe('RandomStrategy', () => {
  const strategy = new RandomStrategy();

  it('implements the Strategy interface', () => {
    expect(strategy.name).toBe('Random');
    expect(typeof strategy.pickMove).toBe('function');
  });

  it('returns a legal move from a standard initial position', () => {
    const state = createInitialGameState();
    const legalMoves = getLegalMoves(state, Player.Red);
    const move = strategy.pickMove(state, Player.Red, legalMoves);

    expect(legalMoves).toContainEqual(move);
  });

  it('handles forced jumps', () => {
    const state = createInitialGameState();
    // Set up a board where a jump is available:
    // Clear the board and place pieces to force a jump
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        state.board[row][col] = null;
      }
    }
    // Red piece at (4, 3), Black piece at (3, 4) — red can jump over black to (2, 5)
    state.board[4][3] = { player: Player.Red, type: PieceType.Man };
    state.board[3][4] = { player: Player.Black, type: PieceType.Man };

    const legalMoves = getLegalMoves(state, Player.Red);
    const move = strategy.pickMove(state, Player.Red, legalMoves);

    expect(legalMoves).toContainEqual(move);
    // When jumps are available, all legal moves should be jumps
    expect(move.jumps.length).toBeGreaterThan(0);
  });

  it('handles endgame positions with few pieces', () => {
    const state = createInitialGameState();
    // Clear the board
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        state.board[row][col] = null;
      }
    }
    // Place only a couple of pieces
    state.board[5][2] = { player: Player.Red, type: PieceType.King };
    state.board[0][1] = { player: Player.Black, type: PieceType.Man };

    const legalMoves = getLegalMoves(state, Player.Red);
    const move = strategy.pickMove(state, Player.Red, legalMoves);

    expect(legalMoves).toContainEqual(move);
  });
});
