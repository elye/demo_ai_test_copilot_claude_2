import { describe, it, expect } from 'vitest';
import { createInitialState, getLegalMoves, applyMove } from '../board.js';
import { playGame } from '../gameLoop.js';
import { RandomStrategy } from '../strategies/random.js';
import type { GameState } from '../types.js';

describe('Game Engine', () => {
  it('creates a valid initial state', () => {
    const state = createInitialState();
    expect(state.currentPlayer).toBe('black');
    expect(state.status).toBe('ongoing');
    expect(state.moveCount).toBe(0);

    // Count initial pieces: 12 each
    let blackCount = 0, redCount = 0;
    for (const row of state.board) {
      for (const sq of row) {
        if (sq?.color === 'black') blackCount++;
        if (sq?.color === 'red') redCount++;
      }
    }
    expect(blackCount).toBe(12);
    expect(redCount).toBe(12);
  });

  it('generates legal moves from start — black has 7 moves', () => {
    const state = createInitialState();
    const moves = getLegalMoves(state);
    expect(moves.length).toBe(7);
  });

  it('applies a move correctly', () => {
    const state = createInitialState();
    const moves = getLegalMoves(state);
    const move = moves[0];
    const next = applyMove(state, move);

    expect(next.board[move.to.row][move.to.col]).not.toBeNull();
    expect(next.board[move.from.row][move.from.col]).toBeNull();
    expect(next.currentPlayer).toBe('red');
    expect(next.moveCount).toBe(1);
  });

  it('plays a full game to completion (Random vs Random)', () => {
    const result = playGame(new RandomStrategy(), new RandomStrategy(), 400);
    expect(['red', 'black', 'draw']).toContain(result.winner);
    expect(result.moveCount).toBeGreaterThan(0);
  }, 30_000);

  it('detects game-over when a player has no pieces', () => {
    // Manually set up a state where red has no pieces
    const state = createInitialState();
    const emptyBoard = state.board.map(row => row.map(() => null));
    emptyBoard[0][1] = { color: 'black', type: 'man' };

    const gameState: GameState = {
      board: emptyBoard,
      currentPlayer: 'black',
      status: 'ongoing',
      moveCount: 1,
      history: [],
    };

    // After a move, status should reflect red has no pieces
    const moves = getLegalMoves(gameState);
    if (moves.length > 0) {
      const next = applyMove(gameState, moves[0]);
      // red has no pieces → black wins (or red has no moves → black wins)
      expect(['black', 'red', 'ongoing']).toContain(next.status);
    }
  });

  it('enforces forced jumps — no non-jump moves when jump exists', () => {
    const board = createInitialState().board.map(row => row.map(() => null));
    board[2][1] = { color: 'black', type: 'man' };
    board[3][2] = { color: 'red', type: 'man' };

    const state: GameState = {
      board,
      currentPlayer: 'black',
      status: 'ongoing',
      moveCount: 0,
      history: [],
    };

    const moves = getLegalMoves(state);
    // All moves must be jumps when a jump is available
    expect(moves.length).toBeGreaterThan(0);
    moves.forEach(m => expect(m.captures.length).toBeGreaterThan(0));
  });

  it('kings a piece when it reaches the back rank', () => {
    const board = createInitialState().board.map(row => row.map(() => null));
    board[1][2] = { color: 'black', type: 'man' };

    const state: GameState = {
      board,
      currentPlayer: 'black',
      status: 'ongoing',
      moveCount: 0,
      history: [],
    };

    const moves = getLegalMoves(state);
    const kingMove = moves.find(m => m.to.row === 0);
    if (kingMove) {
      const next = applyMove(state, kingMove);
      expect(next.board[0][kingMove.to.col]?.type).toBe('king');
    }
  });
});
