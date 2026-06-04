import { MinimaxStrategy } from '../strategies/minimax';
import { createInitialState, getLegalMoves } from '../gameEngine';
import { GameState, Board } from '../types';

describe('MinimaxStrategy', () => {
  const strategy = new MinimaxStrategy();

  it('implements Strategy interface', () => {
    expect(strategy.name).toBeDefined();
    expect(strategy.name).toBe('Minimax');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move', () => {
    const initialState = createInitialState();
    const legalMoves = getLegalMoves(initialState);
    const selectedMove = strategy.selectMove(initialState);

    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === selectedMove.from.row &&
        m.from.col === selectedMove.from.col &&
        m.to.row === selectedMove.to.row &&
        m.to.col === selectedMove.to.col
    );
    expect(isLegal).toBe(true);
  });

  function buildForcedJumpState(): GameState {
    const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    // Red man at [4][2]
    board[4][2] = { player: 'red', type: 'man' };
    // Black man at [3][3] (can be captured by red)
    board[3][3] = { player: 'black', type: 'man' };
    // Black king at [0][1] (so black has pieces on the board)
    board[0][1] = { player: 'black', type: 'king' };

    return {
      board,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };
  }

  it('handles forced jumps', () => {
    const state = buildForcedJumpState();
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('prefers capturing move', () => {
    const state = buildForcedJumpState();
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
    // The capture should land at [2][4]
    expect(move.from.row).toBe(4);
    expect(move.from.col).toBe(2);
    expect(move.to.row).toBe(2);
    expect(move.to.col).toBe(4);
  });
});
