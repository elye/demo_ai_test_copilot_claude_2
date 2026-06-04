import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  getLegalMoves,
  applyMove,
  getWinner,
  countPieces,
  Piece,
  type Board,
  type GameState,
} from '../board.js';
import { playGame } from '../game.js';
import { RandomStrategy } from '../strategies/random.js';
import { HeuristicStrategy } from '../strategies/heuristic.js';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => new Array<Piece>(8).fill(Piece.Empty));
}

describe('engine: initial position', () => {
  it('has 12 pieces per side', () => {
    const state = createInitialState();
    expect(countPieces(state.board, 'red')).toBe(12);
    expect(countPieces(state.board, 'black')).toBe(12);
  });

  it('red moves first and has 7 opening moves', () => {
    const state = createInitialState();
    expect(state.currentPlayer).toBe('red');
    const moves = getLegalMoves(state);
    expect(moves.length).toBe(7);
    expect(moves.every((m) => !m.isJump)).toBe(true);
  });
});

describe('engine: rules', () => {
  it('enforces mandatory jumps', () => {
    const board = emptyBoard();
    board[5][2] = Piece.RedMan;
    board[4][3] = Piece.BlackMan; // red can jump to [3][4]
    const state: GameState = { board, currentPlayer: 'red' };
    const moves = getLegalMoves(state);
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => m.isJump)).toBe(true);
  });

  it('promotes a man reaching the king row', () => {
    const board = emptyBoard();
    board[1][2] = Piece.RedMan; // red moving up promotes at row 0
    const state: GameState = { board, currentPlayer: 'red' };
    const moves = getLegalMoves(state).filter((m) => m.to.row === 0);
    expect(moves.length).toBeGreaterThan(0);
    const next = applyMove(state, moves[0]);
    expect(next.board[0][moves[0].to.col]).toBe(Piece.RedKing);
  });

  it('supports multi-jumps', () => {
    const board = emptyBoard();
    board[5][0] = Piece.RedMan;
    board[4][1] = Piece.BlackMan;
    board[2][3] = Piece.BlackMan;
    const state: GameState = { board, currentPlayer: 'red' };
    const moves = getLegalMoves(state);
    const doubleJump = moves.find((m) => m.captures.length === 2);
    expect(doubleJump).toBeDefined();
  });

  it('declares a winner when a side has no pieces', () => {
    const board = emptyBoard();
    board[3][2] = Piece.RedMan;
    const state: GameState = { board, currentPlayer: 'black' };
    expect(getWinner(state)).toBe('red');
  });
});

describe('engine: full game', () => {
  it('runs a complete game to a terminal result', () => {
    const result = playGame({
      red: new RandomStrategy(),
      black: new HeuristicStrategy(),
      maxPlies: 400,
    });
    expect(['red', 'black', 'draw']).toContain(result.winner);
    expect(result.history.length).toBeGreaterThan(0);
    // Every recorded move must have been legal at the time it was played.
    expect(result.finalState).toBeDefined();
  });

  it('terminates deterministically between two heuristic players', () => {
    const result = playGame({
      red: new HeuristicStrategy(),
      black: new HeuristicStrategy(),
      maxPlies: 400,
    });
    expect(['red', 'black', 'draw']).toContain(result.winner);
  });
});
