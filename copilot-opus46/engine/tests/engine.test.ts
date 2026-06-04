import { describe, it, expect } from 'vitest';
import { createInitialGameState, getLegalMoves, applyMove } from '../board';
import { playGame } from '../game';
import { RandomStrategy } from '../strategies/random';
import { Player, PieceType } from '../types';

describe('Game Engine', () => {
  it('creates initial board with correct piece count', () => {
    const state = createInitialGameState();
    let redCount = 0;
    let blackCount = 0;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (piece) {
          if (piece.player === Player.Red) redCount++;
          else blackCount++;
        }
      }
    }
    expect(redCount).toBe(12);
    expect(blackCount).toBe(12);
  });

  it('generates legal moves for initial position', () => {
    const state = createInitialGameState();
    const moves = getLegalMoves(state);
    // Red has 7 possible opening moves (pieces on row 5 can move)
    expect(moves.length).toBe(7);
  });

  it('applies a move correctly', () => {
    const state = createInitialGameState();
    const moves = getLegalMoves(state);
    const newState = applyMove(state, moves[0]);
    expect(newState.currentPlayer).toBe(Player.Black);
    expect(newState.moveCount).toBe(1);
    expect(newState.board[moves[0].from.row][moves[0].from.col]).toBeNull();
    expect(newState.board[moves[0].to.row][moves[0].to.col]).not.toBeNull();
  });

  it('enforces forced jumps', () => {
    const state = createInitialGameState();
    // Set up a jump scenario
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[4][3] = { type: PieceType.Man, player: Player.Red };
    state.board[3][2] = { type: PieceType.Man, player: Player.Black };
    state.currentPlayer = Player.Red;

    const moves = getLegalMoves(state);
    // All moves should be jumps
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every(m => m.jumps.length > 0)).toBe(true);
  });

  it('kings a piece when reaching the opposite end', () => {
    const state = createInitialGameState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[1][0] = { type: PieceType.Man, player: Player.Red };
    state.currentPlayer = Player.Red;

    const moves = getLegalMoves(state);
    const moveToKing = moves.find(m => m.to.row === 0);
    expect(moveToKing).toBeDefined();

    const newState = applyMove(state, moveToKing!);
    expect(newState.board[0][moveToKing!.to.col]!.type).toBe(PieceType.King);
  });

  it('plays a full game (Random vs Random) to completion', async () => {
    const red = new RandomStrategy();
    const black = new RandomStrategy();
    const outcome = await playGame(red, black);
    expect(outcome).toBeDefined();
    expect(outcome.moves).toBeGreaterThan(0);
    expect(['red_wins', 'black_wins', 'draw']).toContain(outcome.result);
  });
});
