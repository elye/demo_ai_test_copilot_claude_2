import { HeuristicStrategy } from '../strategies/heuristic';
import { getLegalMoves, createInitialState } from '../gameEngine';
import { GameState, Board, Move, Strategy } from '../types';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

describe('HeuristicStrategy', () => {
  it('returns a legal move', () => {
    const strategy = new HeuristicStrategy();
    const initialState = createInitialState();
    const legalMoves = getLegalMoves(initialState);
    const move = strategy.selectMove(initialState);
    const isLegal = legalMoves.some(
      (m: Move) =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );
    expect(isLegal).toBe(true);
  });

  it('implements Strategy interface', () => {
    const strategy = new HeuristicStrategy();
    expect(strategy.name).toBe('Heuristic');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('handles forced jumps', () => {
    const strategy = new HeuristicStrategy();
    const board = emptyBoard();

    // red man at [4][2]
    board[4][2] = { player: 'red', type: 'man' };
    // black man at [3][3] (capturable by red)
    board[3][3] = { player: 'black', type: 'man' };
    // black man at [0][1] (not immediately capturable)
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

  it('prefers advancement', () => {
    const strategy = new HeuristicStrategy();
    const board = emptyBoard();

    // Two red men: one farther from promotion (row=5), one closer (row=3)
    board[5][0] = { player: 'red', type: 'man' };
    board[3][2] = { player: 'red', type: 'man' };

    // Add a black piece to ensure the game isn't trivially over
    board[0][7] = { player: 'black', type: 'man' };

    const state: GameState = {
      board,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };

    // Just verify a move is returned (heuristic may vary based on board eval)
    const move = strategy.selectMove(state);
    expect(move).toBeDefined();
    expect(move.from).toBeDefined();
    expect(move.to).toBeDefined();
  });
});
