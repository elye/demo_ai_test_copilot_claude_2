import { describe, it, expect } from 'vitest';
import { AlphaBetaStrategy } from '../strategies/alphabeta';
import { createInitialGameState, getLegalMoves } from '../board';
import { Player, PieceType } from '../types';

describe('AlphaBetaStrategy', () => {
  const strategy = new AlphaBetaStrategy();

  it('implements the Strategy interface', () => {
    expect(strategy.name).toBe('Alpha-Beta');
    expect(typeof strategy.pickMove).toBe('function');
  });

  it('returns a legal move from a standard initial position', () => {
    const state = createInitialGameState();
    const legalMoves = getLegalMoves(state);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(move);
  });

  it('handles forced jumps', () => {
    const state = createInitialGameState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));

    // Red at (4,3), Black at (3,2) — Red must jump
    state.board[4][3] = { type: PieceType.Man, player: Player.Red };
    state.board[3][2] = { type: PieceType.Man, player: Player.Black };
    state.currentPlayer = Player.Red;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);
    expect(legalMoves.every(m => m.jumps.length > 0)).toBe(true);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(move);
  });

  it('handles endgame positions with few pieces', () => {
    const state = createInitialGameState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));

    // One king each
    state.board[1][2] = { type: PieceType.King, player: Player.Red };
    state.board[6][5] = { type: PieceType.King, player: Player.Black };
    state.currentPlayer = Player.Red;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(move);
  });
});
