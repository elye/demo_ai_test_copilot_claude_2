import { describe, expect, it } from 'vitest';
import { getLegalMoves, isLegalMove } from '../checkers';
import { IterativeDeepeningStrategy } from '../strategies/iterativeDeepening';
import type { Board, GameState } from '../types';

describe('IterativeDeepeningStrategy', () => {
  it('implements Strategy and returns a legal move', () => {
    const strategy = new IterativeDeepeningStrategy(20, 3);
    const state = forcedJumpState();
    const move = strategy.chooseMove(state, 'red');
    expect(strategy.name).toBe('Iterative Deepening');
    expect(typeof strategy.chooseMove).toBe('function');
    expect(isLegalMove(state.board, 'red', move)).toBe(true);
  });

  it('handles forced jumps', () => {
    const strategy = new IterativeDeepeningStrategy(20, 3);
    const state = forcedJumpState();
    const move = strategy.chooseMove(state, 'red');
    expect(move?.captures).toHaveLength(1);
    expect(getLegalMoves(state.board, 'red').every((legal) => legal.captures.length > 0)).toBe(true);
  });

  it('handles endgame positions', () => {
    const strategy = new IterativeDeepeningStrategy(20, 3);
    const state = blockedEndgameState();
    expect(strategy.chooseMove(state, 'red')).toBeNull();
  });
});

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}

function forcedJumpState(): GameState {
  const board = emptyBoard();
  board[5][0] = { player: 'red', king: false };
  board[4][1] = { player: 'black', king: false };
  return { board, currentPlayer: 'red', moveNumber: 0, status: 'playing' };
}

function blockedEndgameState(): GameState {
  const board = emptyBoard();
  board[0][1] = { player: 'red', king: false };
  return { board, currentPlayer: 'red', moveNumber: 0, status: 'playing' };
}