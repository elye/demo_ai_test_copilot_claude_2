import { describe, it, expect } from 'vitest';
import { MCTSStrategy } from '../strategies/mcts';
import { createInitialGameState, getLegalMoves } from '../board';
import { Player, PieceType } from '../types';

describe('MCTSStrategy', () => {
  it('implements the Strategy interface', () => {
    const strategy = new MCTSStrategy(50);
    expect(strategy.name).toBe('MCTS');
    expect(typeof strategy.pickMove).toBe('function');
  });

  it('returns a legal move from a standard initial position', () => {
    const strategy = new MCTSStrategy(50);
    const state = createInitialGameState();
    const legalMoves = getLegalMoves(state);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(legalMoves).toContainEqual(move);
  });

  it('handles forced jumps', () => {
    const strategy = new MCTSStrategy(50);
    const state = createInitialGameState();

    // Clear the board
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));

    // Set up a forced jump: Red at (4,3), Black at (3,2), landing at (2,1)
    state.board[4][3] = { type: PieceType.Man, player: Player.Red };
    state.board[3][2] = { type: PieceType.Man, player: Player.Black };
    state.currentPlayer = Player.Red;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);
    expect(legalMoves.every(m => m.jumps.length > 0)).toBe(true);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(legalMoves).toContainEqual(move);
    expect(move.jumps.length).toBeGreaterThan(0);
  });

  it('handles endgame positions with few pieces', () => {
    const strategy = new MCTSStrategy(50);
    const state = createInitialGameState();

    // Clear the board
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));

    // Endgame: Red king vs Black man
    state.board[5][2] = { type: PieceType.King, player: Player.Red };
    state.board[2][5] = { type: PieceType.Man, player: Player.Black };
    state.currentPlayer = Player.Red;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(legalMoves).toContainEqual(move);
  });
});
