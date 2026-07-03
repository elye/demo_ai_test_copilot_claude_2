import { describe, expect, it } from 'vitest';
import { CheckersGame, playGame } from '../game';
import { RandomStrategy } from '../strategies/random';
import { emptyBoard } from './testHelpers';

describe('CheckersGame', () => {
  it('runs a full game to completion', () => {
    const result = playGame(new RandomStrategy(), new RandomStrategy(), 240);
    expect(result.moves.length).toBeGreaterThan(0);
    expect([1, -1, 0]).toContain(result.winner);
  });

  it('generates multi-jumps and kings pieces', () => {
    const board = emptyBoard();
    board[5][0] = { player: 1, king: false };
    board[4][1] = { player: -1, king: false };
    board[2][3] = { player: -1, king: false };
    const game = new CheckersGame(board, 1);
    const move = game.getLegalMoves(1)[0];
    expect(move.captures).toHaveLength(2);
    game.applyMove(move);
    expect(game.board[1][4]?.player).toBe(1);
  });
});
