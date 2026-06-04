import { RandomStrategy } from '../strategies/random';
import { createInitialState, getLegalMoves } from '../gameEngine';
import { GameState, Board } from '../types';

describe('RandomStrategy', () => {
  const strategy = new RandomStrategy();

  test('returns a legal move', () => {
    const state = createInitialState();
    const move = strategy.selectMove(state);
    const legalMoves = getLegalMoves(state);
    const found = legalMoves.some(
      m =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(found).toBe(true);
  });

  test('implements Strategy interface', () => {
    expect(typeof strategy.name).toBe('string');
    expect(typeof strategy.selectMove).toBe('function');
  });

  test('handles forced jumps', () => {
    const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    // Red man that can jump
    board[4][2] = { player: 'red', type: 'man' };
    // Black man to be jumped
    board[3][3] = { player: 'black', type: 'man' };
    // One black piece to avoid immediate win detection
    board[0][1] = { player: 'black', type: 'man' };

    const state: GameState = {
      board,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };

    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  test('handles endgame position', () => {
    const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    // One red piece with a valid move
    board[4][2] = { player: 'red', type: 'man' };
    // Several black pieces not blocking red's path
    board[0][0] = { player: 'black', type: 'man' };
    board[0][2] = { player: 'black', type: 'man' };
    board[0][4] = { player: 'black', type: 'man' };
    board[0][6] = { player: 'black', type: 'man' };

    const state: GameState = {
      board,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };

    const legalMoves = getLegalMoves(state);
    if (legalMoves.length > 0) {
      const move = strategy.selectMove(state);
      expect(move).toBeDefined();
    }
  });
});
