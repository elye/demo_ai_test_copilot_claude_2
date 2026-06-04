import { describe, it, expect } from 'vitest';
import { HeuristicStrategy } from '../strategies/heuristic';
import { createInitialGameState, getLegalMoves } from '../board';
import { Player, PieceType } from '../types';

describe('HeuristicStrategy', () => {
  const strategy = new HeuristicStrategy();

  it('implements the Strategy interface', () => {
    expect(strategy.name).toBe('Heuristic');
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

    // Black at (3,2) can jump Red at (4,3)
    state.board[3][2] = { type: PieceType.Man, player: Player.Black };
    state.board[4][3] = { type: PieceType.Man, player: Player.Red };
    state.currentPlayer = Player.Black;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);
    expect(legalMoves.every(m => m.jumps.length > 0)).toBe(true);

    const move = strategy.pickMove(state, Player.Black, legalMoves);
    expect(move).toBeDefined();
    expect(move.jumps.length).toBeGreaterThan(0);
  });

  it('handles endgame positions with few pieces', () => {
    const state = createInitialGameState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));

    // One king each
    state.board[2][3] = { type: PieceType.King, player: Player.Black };
    state.board[5][4] = { type: PieceType.King, player: Player.Red };
    state.currentPlayer = Player.Black;

    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);

    const move = strategy.pickMove(state, Player.Black, legalMoves);
    expect(move).toBeDefined();
    expect(legalMoves).toContainEqual(move);
  });

  it('prefers capturing moves when available', () => {
    const state = createInitialGameState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));

    // Black at (2,1) can jump Red at (3,2)
    state.board[2][1] = { type: PieceType.Man, player: Player.Black };
    state.board[3][2] = { type: PieceType.Man, player: Player.Red };
    state.currentPlayer = Player.Black;

    const legalMoves = getLegalMoves(state);
    // Since jumps are forced, all legal moves should be jumps
    expect(legalMoves.every(m => m.jumps.length > 0)).toBe(true);

    const move = strategy.pickMove(state, Player.Black, legalMoves);
    expect(move.jumps.length).toBeGreaterThan(0);
  });
});
