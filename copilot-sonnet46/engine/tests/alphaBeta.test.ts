import { AlphaBetaStrategy } from '../strategies/alphaBeta';
import { getLegalMoves } from '../gameEngine';
import { GameState, Board } from '../types';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

const initialState: GameState = {
  board: (() => {
    const board: Board = emptyBoard();
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 2 === 1) {
          board[row][col] = { player: 'black', type: 'man' };
        }
      }
    }
    for (let row = 5; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 2 === 1) {
          board[row][col] = { player: 'red', type: 'man' };
        }
      }
    }
    return board;
  })(),
  currentPlayer: 'red',
  moveHistory: [],
  winner: null,
  moveCount: 0,
};

describe('AlphaBetaStrategy', () => {
  it('returns a legal move', () => {
    const strategy = new AlphaBetaStrategy();
    const legalMoves = getLegalMoves(initialState);
    const selected = strategy.selectMove(initialState);
    const isLegal = legalMoves.some(
      m => m.from.row === selected.from.row && m.from.col === selected.from.col &&
           m.to.row === selected.to.row && m.to.col === selected.to.col
    );
    expect(isLegal).toBe(true);
  });

  it('implements Strategy interface', () => {
    const strategy = new AlphaBetaStrategy();
    expect(strategy.name).toBe('Alpha-Beta');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('handles forced jumps', () => {
    const board: Board = emptyBoard();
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

    const strategy = new AlphaBetaStrategy();
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('returns best of multiple moves — prefers jump over non-jump', () => {
    const board: Board = emptyBoard();
    // red man at [4][2] can jump black at [3][3]
    board[4][2] = { player: 'red', type: 'man' };
    board[3][3] = { player: 'black', type: 'man' };
    // red man at [6][6] cannot jump
    board[6][6] = { player: 'red', type: 'man' };

    const state: GameState = {
      board,
      currentPlayer: 'red',
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };

    const strategy = new AlphaBetaStrategy();
    const move = strategy.selectMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });
});
