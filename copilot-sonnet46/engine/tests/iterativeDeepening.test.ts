import { IterativeDeepeningStrategy } from '../strategies/iterativeDeepening';
import { getLegalMoves, createInitialState } from '../gameEngine';
import { GameState, Board } from '../types';

describe('IterativeDeepeningStrategy', () => {
  let strategy: IterativeDeepeningStrategy;

  beforeEach(() => {
    strategy = new IterativeDeepeningStrategy();
  });

  test('implements Strategy interface', () => {
    expect(strategy.name).toBe('Iterative Deepening');
    expect(typeof strategy.selectMove).toBe('function');
  });

  test('returns a legal move', () => {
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
  }, 30000);

  test('handles forced jumps', () => {
    const emptyBoard: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
    emptyBoard[4][2] = { player: 'red', type: 'man' };
    emptyBoard[3][3] = { player: 'black', type: 'man' };
    emptyBoard[0][1] = { player: 'black', type: 'man' };

    const state: GameState = {
      board: emptyBoard,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };

    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  }, 30000);

  test('completes within time limit', () => {
    const initialState = createInitialState();
    const start = Date.now();
    strategy.selectMove(initialState);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(3000);
  }, 30000);
});
