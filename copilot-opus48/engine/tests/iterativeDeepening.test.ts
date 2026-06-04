import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  getLegalMoves,
  movesEqual,
  opponent,
  Piece,
  BOARD_SIZE,
  type Board,
  type GameState,
} from '../board.js';
import { IterativeDeepeningStrategy } from '../strategies/iterativeDeepening.js';

function emptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    new Array<Piece>(BOARD_SIZE).fill(Piece.Empty),
  );
}

describe('IterativeDeepeningStrategy', () => {
  it('returns a legal move on the initial position', () => {
    const strategy = new IterativeDeepeningStrategy(200);
    const state = createInitialState();
    const legal = getLegalMoves(state);

    const move = strategy.chooseMove(state, legal);

    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strategy = new IterativeDeepeningStrategy(200);
    expect(typeof strategy.name).toBe('string');
    expect(strategy.name.length).toBeGreaterThan(0);
    expect(typeof strategy.chooseMove).toBe('function');
  });

  it('takes a mandatory jump when a capture is forced', () => {
    const board = emptyBoard();
    // Red man at (5,2), black man at (4,3) -> red must jump to (3,4).
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.every((m) => m.isJump)).toBe(true);

    const strategy = new IterativeDeepeningStrategy(200);
    const move = strategy.chooseMove(state, legal);

    expect(move.isJump).toBe(true);
    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('handles a sparse endgame position without throwing', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedKing;
    board[2][5] = Piece.BlackKing;
    board[1][4] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.length).toBeGreaterThan(0);

    const strategy = new IterativeDeepeningStrategy(200);
    const move = strategy.chooseMove(state, legal);

    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
    // Sanity: opponent of red is black.
    expect(opponent('red')).toBe('black');
  });
});
