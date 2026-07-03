import { expect } from 'vitest';
import { CheckersGame, movesEqual } from '../game';
import type { Board, Strategy } from '../types';

export function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}

export function forcedJumpGame(): CheckersGame {
  const board = emptyBoard();
  board[5][0] = { player: 1, king: false };
  board[4][1] = { player: -1, king: false };
  board[2][5] = { player: 1, king: false };
  return new CheckersGame(board, 1);
}

export function endgameGame(): CheckersGame {
  const board = emptyBoard();
  board[0][1] = { player: 1, king: false };
  return new CheckersGame(board, 1);
}

export function verifyStrategy(strategy: Strategy): void {
  expect(strategy.name.length).toBeGreaterThan(0);
  expect(typeof strategy.getMove).toBe('function');

  const game = forcedJumpGame();
  const move = strategy.getMove(game.clone(), 1);
  expect(move).not.toBeNull();
  expect(game.getLegalMoves(1).some((legal) => movesEqual(legal, move!))).toBe(true);
  expect(move!.captures.length).toBeGreaterThan(0);

  const endgameMove = strategy.getMove(endgameGame(), 1);
  expect(endgameMove).toBeNull();
}
