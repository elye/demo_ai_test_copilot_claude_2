import { describe, it, expect } from 'vitest';
import { HeuristicStrategy, evaluateBoard } from '../strategies/heuristic.js';
import { createInitialState, getLegalMoves } from '../board.js';
import type { Board, GameState, PieceColor } from '../types.js';

function makeState(board: Board, player: PieceColor): GameState {
  return {
    board,
    currentPlayer: player,
    status: 'ongoing',
    moveCount: 0,
    history: [],
  };
}

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

describe('HeuristicStrategy', () => {
  it('implements Strategy interface', () => {
    const strategy = new HeuristicStrategy();
    expect(strategy.name).toBe('Heuristic');
    expect(typeof strategy.selectMove).toBe('function');
  });

  it('returns a legal move on the initial board', () => {
    const strategy = new HeuristicStrategy();
    const state = createInitialState();
    const legalMoves = getLegalMoves(state);
    const selected = strategy.selectMove(state);

    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === selected.from.row &&
        m.from.col === selected.from.col &&
        m.to.row === selected.to.row &&
        m.to.col === selected.to.col
    );
    expect(isLegal).toBe(true);
  });

  it('evaluateBoard returns higher score when black has more pieces', () => {
    const boardBlackAdvantage = emptyBoard();
    // Black has 3 men, red has 1 man
    boardBlackAdvantage[1][0] = { color: 'black', type: 'man' };
    boardBlackAdvantage[1][2] = { color: 'black', type: 'man' };
    boardBlackAdvantage[1][4] = { color: 'black', type: 'man' };
    boardBlackAdvantage[6][1] = { color: 'red', type: 'man' };

    const boardRedAdvantage = emptyBoard();
    // Black has 1 man, red has 3 men
    boardRedAdvantage[1][0] = { color: 'black', type: 'man' };
    boardRedAdvantage[6][1] = { color: 'red', type: 'man' };
    boardRedAdvantage[6][3] = { color: 'red', type: 'man' };
    boardRedAdvantage[6][5] = { color: 'red', type: 'man' };

    const scoreBlackAdvantage = evaluateBoard(boardBlackAdvantage);
    const scoreRedAdvantage = evaluateBoard(boardRedAdvantage);

    expect(scoreBlackAdvantage).toBeGreaterThan(scoreRedAdvantage);
  });

  it('prefers a jump when available', () => {
    const strategy = new HeuristicStrategy();
    // Set up a forced jump for black:
    // Black man at (2,2), red man at (3,3), empty at (4,4)
    const board = emptyBoard();
    board[2][2] = { color: 'black', type: 'man' };
    board[3][3] = { color: 'red', type: 'man' };
    // (4,4) is empty — black can jump over red

    const state = makeState(board, 'black');
    const selected = strategy.selectMove(state);

    expect(selected.captures.length).toBeGreaterThan(0);
  });

  it('handles endgame — near win position', () => {
    const strategy = new HeuristicStrategy();
    // Black has 2 kings, red has 1 man
    const board = emptyBoard();
    board[3][3] = { color: 'black', type: 'king' };
    board[5][5] = { color: 'black', type: 'king' };
    board[6][2] = { color: 'red', type: 'man' };

    const state = makeState(board, 'black');
    const legalMoves = getLegalMoves(state);
    const selected = strategy.selectMove(state);

    const isLegal = legalMoves.some(
      (m) =>
        m.from.row === selected.from.row &&
        m.from.col === selected.from.col &&
        m.to.row === selected.to.row &&
        m.to.col === selected.to.col
    );
    expect(isLegal).toBe(true);
  });
});
