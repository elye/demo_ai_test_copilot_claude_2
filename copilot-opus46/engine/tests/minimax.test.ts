import { describe, it, expect } from 'vitest';
import { MinimaxStrategy } from '../strategies/minimax';
import { createInitialGameState, getLegalMoves, applyMove } from '../board';
import { Player, PieceType, GameState, Board } from '../types';

describe('MinimaxStrategy', () => {
  const strategy = new MinimaxStrategy();

  it('implements the Strategy interface', () => {
    expect(strategy.name).toBe('Minimax');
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
    // Set up a board where Red has a forced jump
    const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    // Red piece at (4, 3) with Black piece at (3, 4) and empty landing at (2, 5)
    board[4][3] = { type: PieceType.Man, player: Player.Red };
    board[3][4] = { type: PieceType.Man, player: Player.Black };

    const state: GameState = {
      board,
      currentPlayer: Player.Red,
      moveHistory: [],
      moveCount: 0,
    };

    const legalMoves = getLegalMoves(state);
    // All legal moves should be jumps (forced capture rule)
    expect(legalMoves.length).toBeGreaterThan(0);
    expect(legalMoves.every(m => m.jumps.length > 0)).toBe(true);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(move.jumps.length).toBeGreaterThan(0);
    expect(legalMoves).toContainEqual(move);
  });

  it('handles endgame positions with few pieces', () => {
    // 2 Red kings vs 1 Black king
    const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    board[3][2] = { type: PieceType.King, player: Player.Red };
    board[5][4] = { type: PieceType.King, player: Player.Red };
    board[1][6] = { type: PieceType.King, player: Player.Black };

    const state: GameState = {
      board,
      currentPlayer: Player.Red,
      moveHistory: [],
      moveCount: 0,
    };

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);

    const move = strategy.pickMove(state, Player.Red, legalMoves);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(move);
  });
});
