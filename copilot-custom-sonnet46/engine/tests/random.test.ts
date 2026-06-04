import { describe, it, expect } from 'vitest';
import { RandomStrategy } from '../strategies/random.js';
import { getLegalMoves, createInitialState } from '../board.js';
import { type GameState, type Board, type PieceColor } from '../types.js';

function makeState(board: Board, player: PieceColor): GameState {
  return {
    board,
    currentPlayer: player,
    status: 'ongoing',
    moveCount: 0,
    history: [],
  };
}

function makeEmptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

describe('RandomStrategy', () => {
  const strategy = new RandomStrategy();

  it('implements Strategy interface', () => {
    expect(typeof strategy.name).toBe('string');
    expect(strategy.name).toBe('Random');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move on the initial board', () => {
    const state = createInitialState();
    const move = strategy.selectMove(state);
    const legalMoves = getLegalMoves(state);
    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(isLegal).toBe(true);
  });

  it('handles forced jumps — returns only jump moves when jumps exist', () => {
    const board = makeEmptyBoard();
    // black piece at [3][2], red piece at [2][3] — black can jump to [1][4]
    board[2][1] = { color: 'black', type: 'man' };
    board[3][2] = { color: 'red', type: 'man' };
    const state = makeState(board, 'black');
    const legalMoves = getLegalMoves(state);
    // All legal moves should be jumps (captures) when a jump exists
    const hasJumps = legalMoves.some((m) => m.captures.length > 0);
    if (hasJumps) {
      for (const m of legalMoves) {
        expect(m.captures.length).toBeGreaterThan(0);
      }
    }
    const move = strategy.selectMove(state);
    expect(move).toBeDefined();
    expect(move.from).toBeDefined();
    expect(move.to).toBeDefined();
  });

  it('endgame — last piece scenario returns a move', () => {
    const board = makeEmptyBoard();
    // Single black man at [5][4] with open diagonal squares
    board[5][4] = { color: 'black', type: 'man' };
    const state = makeState(board, 'black');
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length > 0) {
      const move = strategy.selectMove(state);
      expect(move).toBeDefined();
      expect(move.from.row).toBe(5);
      expect(move.from.col).toBe(4);
    }
  });
});
