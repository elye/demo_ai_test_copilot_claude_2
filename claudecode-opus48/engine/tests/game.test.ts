// Engine-level tests: rules sanity and a full game running to completion.

import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  getLegalMoves,
  applyMove,
  getWinner,
  countPieces,
} from '../board';
import { playGame } from '../game';
import { RandomStrategy } from '../strategies/random';
import { HeuristicStrategy } from '../strategies/heuristic';
import { Board, Cell, GameState } from '../types';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array<Cell>(8).fill(null));
}

describe('engine rules', () => {
  it('starts with 12 pieces per side and 7 opening moves for red', () => {
    const state = createInitialState();
    const counts = countPieces(state.board);
    expect(counts.red).toBe(12);
    expect(counts.black).toBe(12);
    expect(state.turn).toBe('red');
    expect(getLegalMoves(state).length).toBe(7);
  });

  it('promotes a man to king upon reaching the far row', () => {
    const board = emptyBoard();
    // Red man one step from promotion (red promotes on row 0).
    board[1][2] = { color: 'red', kind: 'man' };
    const state: GameState = { board, turn: 'red' };
    const moves = getLegalMoves(state);
    const promo = moves.find((m) => m.to[0] === 0);
    expect(promo).toBeDefined();
    const next = applyMove(state, promo!);
    expect(next.board[promo!.to[0]][promo!.to[1]]).toEqual({ color: 'red', kind: 'king' });
  });

  it('enforces mandatory captures', () => {
    const board = emptyBoard();
    board[4][3] = { color: 'red', kind: 'man' };
    board[3][2] = { color: 'black', kind: 'man' }; // jumpable: red jumps to [2][1]
    board[5][6] = { color: 'red', kind: 'man' }; // could move simply, but jump is mandatory
    const state: GameState = { board, turn: 'red' };
    const moves = getLegalMoves(state);
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => m.captures.length > 0)).toBe(true);
  });

  it('finds multi-jumps as a single move', () => {
    const board = emptyBoard();
    board[5][0] = { color: 'red', kind: 'man' };
    board[4][1] = { color: 'black', kind: 'man' };
    board[2][3] = { color: 'black', kind: 'man' };
    const state: GameState = { board, turn: 'red' };
    const moves = getLegalMoves(state);
    const doubleJump = moves.find((m) => m.captures.length === 2);
    expect(doubleJump).toBeDefined();
    const next = applyMove(state, doubleJump!);
    // Both black pieces are captured.
    expect(countPieces(next.board).black).toBe(0);
  });

  it('reports a winner when the side to move has no legal moves', () => {
    const board = emptyBoard();
    board[0][1] = { color: 'red', kind: 'king' };
    const state: GameState = { board, turn: 'black' }; // black has no pieces
    expect(getWinner(state)).toBe('red');
  });
});

describe('full game', () => {
  it('runs a Random vs Random game to completion', () => {
    const result = playGame(new RandomStrategy(1), new RandomStrategy(2));
    expect(['red', 'black', 'draw']).toContain(result.winner);
    expect(result.moves.length).toBeGreaterThan(0);
    // History is consistent: states = moves + 1 (initial).
    expect(result.states.length).toBe(result.moves.length + 1);
    // Every recorded move was legal in the state preceding it.
    for (let i = 0; i < result.moves.length; i++) {
      const legal = getLegalMoves(result.states[i]);
      const m = result.moves[i];
      expect(
        legal.some(
          (l) =>
            l.from[0] === m.from[0] &&
            l.from[1] === m.from[1] &&
            l.to[0] === m.to[0] &&
            l.to[1] === m.to[1],
        ),
      ).toBe(true);
    }
  });

  it('runs a Heuristic vs Random game to completion', () => {
    const result = playGame(new HeuristicStrategy(), new RandomStrategy(7));
    expect(['red', 'black', 'draw']).toContain(result.winner);
    expect(result.reason).toBeDefined();
  });
});
