import { describe, it, expect, beforeAll } from 'vitest';
import { MCTSStrategy } from '../strategies/mcts.js';
import { getLegalMoves, createInitialState } from '../board.js';
import type { Board, GameState, PieceColor } from '../types.js';

beforeAll(() => {
  process.env.MCTS_SIMS = '50';
});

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

describe('MCTSStrategy', () => {
  it('implements Strategy interface', () => {
    const strategy = new MCTSStrategy();
    expect(strategy.name).toBe('MCTS');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move on the initial board', () => {
    const strategy = new MCTSStrategy();
    const state = createInitialState();
    const move = strategy.selectMove(state);
    const legalMoves = getLegalMoves(state);
    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(isLegal).toBe(true);
  });

  it('prefers capturing when forced', () => {
    const strategy = new MCTSStrategy();
    const board = emptyBoard();
    board[2][1] = { color: 'black', type: 'man' };
    board[3][2] = { color: 'red', type: 'man' };
    const state = makeState(board, 'black');
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('handles near-endgame position', () => {
    const strategy = new MCTSStrategy();
    const board = emptyBoard();
    board[0][0] = { color: 'black', type: 'king' };
    board[0][2] = { color: 'black', type: 'man' };
    board[7][7] = { color: 'red', type: 'man' };
    const state = makeState(board, 'black');
    const move = strategy.selectMove(state);
    expect(move).toBeDefined();
    expect(move.from).toBeDefined();
    expect(move.to).toBeDefined();
  });
});
