import { describe, it, expect, beforeAll } from 'vitest';
import { IterativeDeepeningStrategy } from '../strategies/iterativeDeepening.js';
import { getLegalMoves, createInitialState } from '../board.js';
import { GameState, Board, PieceColor } from '../types.js';

function makeState(board: Board, player: PieceColor): GameState {
  return {
    board,
    currentPlayer: player,
    status: 'ongoing',
    moveCount: 0,
    history: [],
  };
}

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

beforeAll(() => {
  process.env.ID_TIME_MS = '200';
});

describe('IterativeDeepeningStrategy', () => {
  it('implements Strategy interface', () => {
    const strategy = new IterativeDeepeningStrategy();
    expect(strategy.name).toBe('Iterative Deepening');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move on the initial board', () => {
    const strategy = new IterativeDeepeningStrategy();
    const state = createInitialState();
    const move = strategy.selectMove(state);
    const legalMoves = getLegalMoves(state);
    const isLegal = legalMoves.some(
      m =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(isLegal).toBe(true);
  });

  it('prefers jump when available', () => {
    const strategy = new IterativeDeepeningStrategy();
    const board = emptyBoard();
    board[2][1] = { color: 'black', type: 'man' };
    board[3][2] = { color: 'red', type: 'man' };
    const state = makeState(board, 'black');
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('completes within time limit', () => {
    const strategy = new IterativeDeepeningStrategy();
    const state = createInitialState();
    const start = Date.now();
    strategy.selectMove(state);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(3000);
  });
});
