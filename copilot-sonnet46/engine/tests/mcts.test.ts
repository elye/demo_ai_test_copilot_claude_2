import { MCTSStrategy } from '../strategies/mcts';
import { getLegalMoves, createInitialState } from '../gameEngine';
import { GameState, Board, Move } from '../types';

jest.setTimeout(15000);

describe('MCTSStrategy', () => {
  const strategy = new MCTSStrategy();

  function emptyBoard(): Board {
    return Array.from({ length: 8 }, () => Array(8).fill(null));
  }

  test('returns a legal move', () => {
    const initialState = createInitialState();
    const move = strategy.selectMove(initialState);
    const legalMoves = getLegalMoves(initialState);
    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(isLegal).toBe(true);
  });

  test('implements Strategy interface', () => {
    expect(strategy.name).toBe('MCTS');
  });

  test('handles forced jumps', () => {
    const board = emptyBoard();
    board[4][2] = { player: 'red', type: 'man' };
    board[3][3] = { player: 'black', type: 'man' };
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

  test('returns a move in near-endgame', () => {
    const board = emptyBoard();
    board[6][0] = { player: 'red', type: 'man' };
    board[1][1] = { player: 'black', type: 'man' };
    board[1][3] = { player: 'black', type: 'man' };
    const state: GameState = {
      board,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };
    const move: Move = strategy.selectMove(state);
    expect(move).toBeDefined();
    expect(move.from).toBeDefined();
    expect(move.to).toBeDefined();
  });
});
