import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  getLegalMoves,
  movesEqual,
  Piece,
  type Board,
  type GameState,
} from '../board.js';
import { MinimaxStrategy } from '../strategies/minimax.js';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => new Array<Piece>(8).fill(Piece.Empty));
}

describe('MinimaxStrategy', () => {
  it('returns a legal move on the initial state', () => {
    const state = createInitialState();
    const legal = getLegalMoves(state);
    const strategy = new MinimaxStrategy(2);
    const move = strategy.chooseMove(state, legal);
    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strategy = new MinimaxStrategy(2);
    expect(typeof strategy.name).toBe('string');
    expect(strategy.name).toBe('Minimax');
    expect(typeof strategy.chooseMove).toBe('function');
  });

  it('takes a mandatory jump (forced-jump edge case)', () => {
    const board = emptyBoard();
    // Red man at (5,2), black man at (4,3) -> red must jump to (3,4).
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };
    const legal = getLegalMoves(state);
    expect(legal.every((m) => m.isJump)).toBe(true);

    const strategy = new MinimaxStrategy(2);
    const move = strategy.chooseMove(state, legal);
    expect(move.isJump).toBe(true);
  });

  it('returns a legal move in an endgame with few pieces', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedKing;
    board[2][5] = Piece.BlackMan;
    board[1][4] = Piece.BlackKing;
    const state: GameState = { board, currentPlayer: 'red' };
    const legal = getLegalMoves(state);
    const strategy = new MinimaxStrategy(2);

    expect(() => strategy.chooseMove(state, legal)).not.toThrow();
    const move = strategy.chooseMove(state, legal);
    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });
});
