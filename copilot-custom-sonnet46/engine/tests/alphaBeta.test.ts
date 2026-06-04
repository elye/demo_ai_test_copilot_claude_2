import { describe, it, expect } from 'vitest';
import { AlphaBetaStrategy } from '../strategies/alphaBeta.js';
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

describe('AlphaBetaStrategy', () => {
  it('implements Strategy interface', () => {
    const strategy = new AlphaBetaStrategy();
    expect(strategy.name).toBe('Alpha-Beta');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move on the initial board', () => {
    const strategy = new AlphaBetaStrategy();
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

  it('prefers jump when forced', () => {
    const strategy = new AlphaBetaStrategy();
    const board = emptyBoard();
    // Black man at (3,2), red man at (2,3) — black can jump to (1,4)
    board[2][1] = { color: 'black', type: 'man' };
    board[3][2] = { color: 'red', type: 'man' };
    const state = makeState(board, 'black');
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('handles late-game position', () => {
    const strategy = new AlphaBetaStrategy();
    const board = emptyBoard();
    // 2 black men, 1 red man
    board[5][0] = { color: 'black', type: 'man' };
    board[5][4] = { color: 'black', type: 'man' };
    board[2][1] = { color: 'red', type: 'man' };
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
