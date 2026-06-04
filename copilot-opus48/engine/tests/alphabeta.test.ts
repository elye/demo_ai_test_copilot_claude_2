import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  getLegalMoves,
  movesEqual,
  Piece,
  type Board,
  type GameState,
} from '../board.js';
import { AlphaBetaStrategy } from '../strategies/alphabeta.js';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => new Array<Piece>(8).fill(Piece.Empty));
}

describe('AlphaBetaStrategy', () => {
  it('returns a legal move on the initial state', () => {
    const strategy = new AlphaBetaStrategy(4);
    const state = createInitialState();
    const legal = getLegalMoves(state);

    const move = strategy.chooseMove(state, legal);

    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strategy = new AlphaBetaStrategy(4);

    expect(typeof strategy.name).toBe('string');
    expect(strategy.name.length).toBeGreaterThan(0);
    expect(typeof strategy.chooseMove).toBe('function');
  });

  it('takes a mandatory jump when one is available', () => {
    const board = emptyBoard();
    // Red man at (5,2); black man diagonally adjacent at (4,3) with the
    // landing square (3,4) empty -> red has a forced capture.
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.every((m) => m.isJump)).toBe(true);

    const strategy = new AlphaBetaStrategy(4);
    const move = strategy.chooseMove(state, legal);

    expect(move.isJump).toBe(true);
  });

  it('handles a sparse endgame without throwing', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedKing;
    board[2][5] = Piece.BlackKing;
    board[6][1] = Piece.RedMan;
    const state: GameState = { board, currentPlayer: 'red' };

    const legal = getLegalMoves(state);
    const strategy = new AlphaBetaStrategy(4);

    const move = strategy.chooseMove(state, legal);

    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });
});
