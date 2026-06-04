import { describe, it, expect } from 'vitest';
import { IterativeDeepeningStrategy } from '../strategies/iterative-deepening';
import { createInitialGameState, getLegalMoves } from '../board';
import { Player, PieceType } from '../types';

describe('IterativeDeepeningStrategy', () => {
  it('implements the Strategy interface', () => {
    const strategy = new IterativeDeepeningStrategy();
    expect(strategy.name).toBe('Iterative Deepening');
    expect(typeof strategy.pickMove).toBe('function');
  });

  it('returns a legal move from the initial position', () => {
    const strategy = new IterativeDeepeningStrategy();
    const state = createInitialGameState();
    const legalMoves = getLegalMoves(state);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(move);
  });

  it('handles forced jumps', () => {
    const strategy = new IterativeDeepeningStrategy();
    const state = createInitialGameState();

    // Clear the board and set up forced jump
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[4][3] = { type: PieceType.Man, player: Player.Red };
    state.board[3][2] = { type: PieceType.Man, player: Player.Black };
    state.currentPlayer = Player.Red;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);
    expect(legalMoves.every(m => m.jumps.length > 0)).toBe(true);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(legalMoves).toContainEqual(move);
  });

  it('handles endgame positions with few pieces', () => {
    const strategy = new IterativeDeepeningStrategy();
    const state = createInitialGameState();

    // Clear board, set up endgame
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[0][1] = { type: PieceType.King, player: Player.Black };
    state.board[7][6] = { type: PieceType.King, player: Player.Red };
    state.currentPlayer = Player.Red;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(legalMoves).toContainEqual(move);
  });

  it('completes within the time limit', () => {
    const strategy = new IterativeDeepeningStrategy();
    const state = createInitialGameState();
    const legalMoves = getLegalMoves(state);

    const start = Date.now();
    strategy.pickMove(state, Player.Red, legalMoves);
    const elapsed = Date.now() - start;

    // Should complete within ~3 seconds (2s limit + overhead)
    expect(elapsed).toBeLessThan(3500);
  });
});
