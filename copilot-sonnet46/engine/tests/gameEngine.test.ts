import { createInitialState, getLegalMoves, applyMove, playGame } from '../gameEngine';
import { RandomStrategy } from '../strategies/random';
import { Square } from '../types';

describe('GameEngine', () => {
  test('initial state has correct piece count', () => {
    const state = createInitialState();
    const pieces = state.board.flat().filter(Boolean);
    expect(pieces.length).toBe(24);
  });

  test('getLegalMoves returns moves at start', () => {
    const state = createInitialState();
    const moves = getLegalMoves(state);
    expect(moves.length).toBeGreaterThan(0);
  });

  test('applyMove updates board correctly', () => {
    const state = createInitialState();
    const moves = getLegalMoves(state);
    const next = applyMove(state, moves[0]);
    expect(next.currentPlayer).toBe('black');
    expect(next.moveCount).toBe(1);
  });

  test('full game runs to completion', () => {
    const r1 = new RandomStrategy();
    const r2 = new RandomStrategy();
    const result = playGame(r1, r2, 200);
    expect(result.winner).not.toBeNull();
  }, 30000);

  test('kinging occurs when piece reaches opposite end', () => {
    // Manually create a state where a red piece is about to king
    const state = createInitialState();
    // Clear the board and set up a simple king scenario
    const board = state.board.map(row => row.map((): Square => null));
    board[1][1] = { player: 'red' as const, type: 'man' as const };
    board[5][5] = { player: 'black' as const, type: 'man' as const }; // keep a piece so black doesn't lose immediately
    const testState = { ...state, board, currentPlayer: 'red' as const };
    const moves = getLegalMoves(testState);
    const kingMove = moves.find(m => m.to.row === 0);
    if (kingMove) {
      const after = applyMove(testState, kingMove);
      expect(after.board[0][kingMove.to.col]?.type).toBe('king');
    }
  });
});
