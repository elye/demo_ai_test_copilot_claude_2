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
import { HeuristicStrategy } from '../strategies/heuristic.js';

function emptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    new Array<Piece>(BOARD_SIZE).fill(Piece.Empty),
  );
}

describe('HeuristicStrategy', () => {
  it('returns a legal move on the initial state', () => {
    const strategy = new HeuristicStrategy();
    const state = createInitialState();
    const legal = getLegalMoves(state);

    const chosen = strategy.chooseMove(state, legal);

    expect(legal.some((m) => movesEqual(m, chosen))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strategy = new HeuristicStrategy();

    expect(typeof strategy.name).toBe('string');
    expect(strategy.name).toBe('Heuristic');
    expect(typeof strategy.chooseMove).toBe('function');
  });

  it('selects a jump when a capture is mandatory', () => {
    const board = emptyBoard();
    // Red man at (5,2) can jump a black man at (4,3) into empty (3,4).
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan;

    const state: GameState = { board, currentPlayer: 'red' };
    const legal = getLegalMoves(state);
    const strategy = new HeuristicStrategy();

    const chosen = strategy.chooseMove(state, legal);

    expect(chosen.isJump).toBe(true);
    expect(legal.some((m) => movesEqual(m, chosen))).toBe(true);
  });

  it('returns a legal move in an endgame with few pieces', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedKing;
    board[2][5] = Piece.BlackKing;
    board[1][4] = Piece.BlackMan;

    const state: GameState = { board, currentPlayer: 'red' };
    const legal = getLegalMoves(state);
    const strategy = new HeuristicStrategy();

    const chosen = strategy.chooseMove(state, legal);

    expect(legal.some((m) => movesEqual(m, chosen))).toBe(true);
  });

  it('prefers promoting a man into a king when otherwise equal', () => {
    const board = emptyBoard();
    // Red man one step from promotion at row 0. Promoting move lands on (0,3).
    board[1][2] = Piece.RedMan;

    const state: GameState = { board, currentPlayer: 'red' };
    const legal = getLegalMoves(state);
    const strategy = new HeuristicStrategy();

    const chosen = strategy.chooseMove(state, legal);

    // The chosen move should be the one that reaches the promotion row.
    expect(chosen.to.row).toBe(0);
    expect(legal.some((m) => movesEqual(m, chosen))).toBe(true);
  });
});
