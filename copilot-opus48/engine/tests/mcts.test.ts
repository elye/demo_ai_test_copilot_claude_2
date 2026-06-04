import { describe, it, expect } from 'vitest';
import {
  BOARD_SIZE,
  Piece,
  createInitialState,
  getLegalMoves,
  movesEqual,
  type Board,
  type GameState,
} from '../board.js';
import { MCTSStrategy } from '../strategies/mcts.js';

function emptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    new Array<Piece>(BOARD_SIZE).fill(Piece.Empty),
  );
}

describe('MCTSStrategy', () => {
  it('returns a legal move on the initial state', () => {
    const strategy = new MCTSStrategy(50);
    const state = createInitialState();
    const legal = getLegalMoves(state);
    const move = strategy.chooseMove(state, legal);
    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strategy = new MCTSStrategy(50);
    expect(typeof strategy.name).toBe('string');
    expect(strategy.name).toBe('MCTS');
    expect(typeof strategy.chooseMove).toBe('function');
  });

  it('takes a mandatory jump (forced-capture edge case)', () => {
    const board = emptyBoard();
    // Red man at (5,2), black man diagonally adjacent at (4,3) with an empty
    // landing square at (3,4): red must jump.
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.length).toBeGreaterThan(0);
    expect(legal.every((m) => m.isJump)).toBe(true);

    const strategy = new MCTSStrategy(50);
    const move = strategy.chooseMove(state, legal);
    expect(move.isJump).toBe(true);
    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });

  it('returns a legal move in an endgame with few pieces', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedKing;
    board[2][5] = Piece.BlackKing;
    board[0][1] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };

    const legal = getLegalMoves(state);
    const strategy = new MCTSStrategy(50);
    expect(() => strategy.chooseMove(state, legal)).not.toThrow();
    const move = strategy.chooseMove(state, legal);
    expect(legal.some((m) => movesEqual(m, move))).toBe(true);
  });
});
