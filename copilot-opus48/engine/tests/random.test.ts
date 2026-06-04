import { describe, it, expect } from 'vitest';
import {
  type Board,
  type GameState,
  Piece,
  BOARD_SIZE,
  createInitialState,
  getLegalMoves,
  movesEqual,
} from '../board.js';
import { RandomStrategy } from '../strategies/random.js';

function emptyBoard(): Board {
  const board: Board = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    board.push(new Array<Piece>(BOARD_SIZE).fill(Piece.Empty));
  }
  return board;
}

describe('RandomStrategy', () => {
  it('returns a legal move from the initial position', () => {
    const strategy = new RandomStrategy();
    const state = createInitialState();
    const legalMoves = getLegalMoves(state);
    const move = strategy.chooseMove(state, legalMoves);
    expect(legalMoves.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strategy = new RandomStrategy();
    expect(typeof strategy.name).toBe('string');
    expect(typeof strategy.chooseMove).toBe('function');
  });

  it('handles a forced-jump edge case', () => {
    const board = emptyBoard();
    // Red man at (5,2), black man at (4,3), empty landing at (3,4).
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };
    const legalMoves = getLegalMoves(state);
    const strategy = new RandomStrategy();
    const move = strategy.chooseMove(state, legalMoves);
    expect(move.isJump).toBe(true);
    expect(move.captures.length).toBeGreaterThanOrEqual(1);
  });

  it('handles an endgame position without throwing', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedMan;
    board[2][5] = Piece.BlackKing;
    const state: GameState = { board, currentPlayer: 'red' };
    const legalMoves = getLegalMoves(state);
    const strategy = new RandomStrategy();
    const move = strategy.chooseMove(state, legalMoves);
    expect(legalMoves.some((m) => movesEqual(m, move))).toBe(true);
  });
});
