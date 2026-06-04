import { describe, it, expect } from 'vitest';
import { MCTSStrategy, evaluate } from '../strategies/mcts';
import { applyMove, createInitialState, getLegalMoves } from '../board';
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

describe('MCTSStrategy', () => {
  it('returns a legal move from the initial position', () => {
    const state = createInitialState();
    const legal = getLegalMoves(state);
    // Small sim count for speed.
    const move = new MCTSStrategy(50, 123).chooseMove(state);
    expect(legal.some((m) => moveEquals(m, move))).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strat = new MCTSStrategy(50, 1);
    expect(typeof strat.name).toBe('string');
    expect(strat.name).toBe('MCTS');
    expect(typeof strat.chooseMove).toBe('function');

    const move = strat.chooseMove(createInitialState());
    expect(Array.isArray(move.from)).toBe(true);
    expect(Array.isArray(move.to)).toBe(true);
    expect(Array.isArray(move.captures)).toBe(true);
    expect(Array.isArray(move.path)).toBe(true);
  });

  it('forced jump: returned move has captures', () => {
    // Red man at (5,2), black man at (4,3), landing (3,4) empty.
    // Capturing is mandatory, so the only legal move is the jump.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.every((m) => m.captures.length > 0)).toBe(true);

    const move = new MCTSStrategy(50, 7).chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('obvious win: captures the last enemy piece (single legal move)', () => {
    // Red man at (5,2) can jump the lone black man at (4,3) to land at (3,4),
    // removing black's only piece. After the jump black has no pieces and loses.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.length).toBe(1);
    expect(legal[0].captures.length).toBe(1);

    const move = new MCTSStrategy(50, 5).chooseMove(state);
    expect(moveEquals(move, legal[0])).toBe(true);

    // Sanity: after the move black has no pieces left.
    const after = applyMove(state, move);
    const blackLeft = after.board.flat().filter((c) => c && c.color === 'black').length;
    expect(blackLeft).toBe(0);
  });

  it('endgame: returns the single legal move on a near-empty board', () => {
    // Lone red man at (5,0). Only forward target is (4,1) (up-left is off-board).
    const board = emptyBoard();
    place(board, 5, 0, { color: 'red', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const legal = getLegalMoves(state);
    expect(legal.length).toBe(1);

    const move = new MCTSStrategy(50, 42).chooseMove(state);
    expect(moveEquals(move, legal[0])).toBe(true);
  });

  it('is deterministic with a fixed seed and sim count', () => {
    const state = createInitialState();
    const a = new MCTSStrategy(80, 2024).chooseMove(state);
    const b = new MCTSStrategy(80, 2024).chooseMove(state);
    expect(moveEquals(a, b)).toBe(true);
  });
});

describe('evaluate (material, used for rollout depth-cap scoring)', () => {
  it('counts material from a color perspective', () => {
    const board = emptyBoard();
    place(board, 5, 0, { color: 'red', kind: 'man' });
    place(board, 4, 1, { color: 'black', kind: 'king' });
    const state: GameState = { board, turn: 'red' };
    expect(evaluate(state, 'red')).toBe(1 - 1.5);
    expect(evaluate(state, 'black')).toBe(1.5 - 1);
  });
});
