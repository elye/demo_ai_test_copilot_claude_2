import { describe, it, expect } from 'vitest';
import { RandomStrategy, evaluate } from '../strategies/random';
import { createInitialState, getLegalMoves } from '../board';
import { Board, Cell, GameState, Move, Piece } from '../types';

// Build an empty 8x8 board of nulls.
function emptyBoard(): Board {
  const board: Board = [];
  for (let row = 0; row < 8; row++) {
    const cells: Cell[] = [];
    for (let col = 0; col < 8; col++) cells.push(null);
    board.push(cells);
  }
  return board;
}

// Place a piece on a dark square; throws if the square is not playable.
function place(board: Board, row: number, col: number, piece: Piece): void {
  if ((row + col) % 2 !== 1) {
    throw new Error(`(${row},${col}) is not a dark/playable square`);
  }
  board[row][col] = piece;
}

function moveEquals(a: Move, b: Move): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

describe('RandomStrategy', () => {
  it('returns a legal move from the initial position', () => {
    const state = createInitialState();
    const legal = getLegalMoves(state);
    const move = new RandomStrategy(123).chooseMove(state);
    expect(legal.some((m) => moveEquals(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strat = new RandomStrategy();
    expect(typeof strat.name).toBe('string');
    expect(strat.name).toBe('Random');
    expect(typeof strat.chooseMove).toBe('function');

    const move = strat.chooseMove(createInitialState());
    expect(Array.isArray(move.from)).toBe(true);
    expect(Array.isArray(move.to)).toBe(true);
    expect(Array.isArray(move.captures)).toBe(true);
    expect(Array.isArray(move.path)).toBe(true);
  });

  it('throws when there are no legal moves', () => {
    // Empty board => no pieces => no moves for either side.
    const state: GameState = { board: emptyBoard(), turn: 'red' };
    expect(() => new RandomStrategy(1).chooseMove(state)).toThrow();
  });

  it('forced jump: chooses the only available jump (capture)', () => {
    // Red man at (5,2). Black man at (4,3). Landing square (3,4) empty.
    // Capturing is mandatory, so the only legal move is the jump.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.length).toBe(1);
    expect(legal[0].captures.length).toBeGreaterThan(0);

    const move = new RandomStrategy(7).chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
    expect(moveEquals(move, legal[0])).toBe(true);
  });

  it('endgame: returns the single legal move on a near-empty board', () => {
    // A lone red man at (5,0). Its only forward diagonal target is (4,1).
    // (Moving up-left from col 0 goes off-board, so exactly one move exists.)
    const board = emptyBoard();
    place(board, 5, 0, { color: 'red', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.length).toBe(1);

    const move = new RandomStrategy(42).chooseMove(state);
    expect(moveEquals(move, legal[0])).toBe(true);
  });

  it('is deterministic with a fixed seed across instances', () => {
    const seed = 999;
    const a = new RandomStrategy(seed);
    const b = new RandomStrategy(seed);

    // Play several plies, advancing both engines identically.
    let state = createInitialState();
    for (let i = 0; i < 10; i++) {
      const legal = getLegalMoves(state);
      if (legal.length === 0) break;
      const moveA = a.chooseMove(state);
      const moveB = b.chooseMove(state);
      expect(moveEquals(moveA, moveB)).toBe(true);
      // Advance to a new position via the index the move corresponds to.
      const idx = legal.findIndex((m) => moveEquals(m, moveA));
      state = { board: applyChosen(state.board, legal[idx]), turn: state.turn === 'red' ? 'black' : 'red' };
    }
  });
});

// Minimal local apply just to advance the determinism test through varied
// positions; faithful application is covered by the engine's own tests.
function applyChosen(board: Board, move: Move): Board {
  const next: Board = board.map((row) => row.map((c) => (c ? { ...c } : null)));
  const [fr, fc] = move.from;
  const piece = next[fr][fc];
  next[fr][fc] = null;
  for (const [cr, cc] of move.captures) next[cr][cc] = null;
  const [tr, tc] = move.to;
  next[tr][tc] = piece;
  return next;
}

describe('evaluate (kept for interface consistency, unused by Random)', () => {
  it('counts material from a color perspective', () => {
    const board = emptyBoard();
    place(board, 5, 0, { color: 'red', kind: 'man' });
    place(board, 4, 1, { color: 'black', kind: 'king' });
    const state: GameState = { board, turn: 'red' };
    expect(evaluate(state, 'red')).toBe(1 - 3);
    expect(evaluate(state, 'black')).toBe(3 - 1);
  });
});
