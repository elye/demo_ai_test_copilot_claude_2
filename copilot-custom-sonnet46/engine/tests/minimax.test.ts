import { describe, it, expect } from 'vitest';
import { MinimaxStrategy } from '../strategies/minimax.js';
import { getLegalMoves, createInitialState } from '../board.js';
import type { Board, GameState, PieceColor } from '../types.js';

function makeState(board: Board, player: PieceColor): GameState {
  return {
    board,
    currentPlayer: player,
    status: 'ongoing',
    moveCount: 0,
    history: [],
  };
}

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

describe('MinimaxStrategy', () => {
  it('implements Strategy interface', () => {
    const strategy = new MinimaxStrategy();
    expect(strategy.name).toBe('Minimax');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move on the initial board', () => {
    const strategy = new MinimaxStrategy();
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

  it('prefers jump move when available', () => {
    const strategy = new MinimaxStrategy();
    const board = emptyBoard();
    board[2][1] = { color: 'black', type: 'man' };
    board[3][2] = { color: 'red', type: 'man' };
    const state = makeState(board, 'black');
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('handles endgame — one move left', () => {
    const strategy = new MinimaxStrategy();
    const board = emptyBoard();
    // Place a single black man at row 6, col 1 — can advance to row 7, col 0 or row 7, col 2
    board[6][1] = { color: 'black', type: 'man' };
    const state = makeState(board, 'black');
    const legalMoves = getLegalMoves(state);
    expect(legalMoves.length).toBeGreaterThan(0);
    const move = strategy.selectMove(state);
    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(isLegal).toBe(true);
  });
});
