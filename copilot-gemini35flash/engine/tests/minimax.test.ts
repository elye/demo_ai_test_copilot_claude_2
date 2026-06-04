import { describe, test, expect } from 'vitest';
import { MinimaxStrategy, evaluateBoard } from '../strategies/minimax';
import { BoardState, Move, PlayerColor } from '../types';
import { createInitialBoard, findLegalMoves, generatePieceId, applyMove } from '../board';

const createEmptyBoard = (): BoardState => 
  Array(8).fill(null).map(() => Array(8).fill(null));

describe('MinimaxStrategy', () => {
  test('it should implement the Strategy interface', () => {
    const strategy = new MinimaxStrategy();
    expect(strategy.name).toBe('Minimax');
    expect(typeof strategy.getMove).toBe('function');
  });

  test('it should select a move from the available legal moves', () => {
    const strategy = new MinimaxStrategy();
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    expect(legalMoves.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it should throw an error if legalMoves list is empty', () => {
    const strategy = new MinimaxStrategy();
    expect(() => strategy.getMove(createInitialBoard(), 'RED', [])).toThrow('No legal moves available');
  });

  test('it should respect forced jumps from legalMoves', () => {
    const strategy = new MinimaxStrategy();
    const board = createEmptyBoard();
    
    // Put a RED king in the center and BLACK pawns around to jump
    board[4][4] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[3][3] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    // Mandated jump should be detected by board rules
    expect(legalMoves.length).toBe(1);
    expect(legalMoves[0].isJump).toBe(true);

    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    expect(chosenMove).toBeDefined();
    expect(chosenMove).toEqual(legalMoves[0]);
  });

  test('it avoids a move that leads to immediate capture and prefers safety', () => {
    const strategy = new MinimaxStrategy();
    const board = createEmptyBoard();

    // RED King at (4, 3). BLACK Pawn at (2, 1).
    // From (4, 3), RED King has multiple moves.
    // If it moves to (3, 2), BLACK Pawn at (2, 1) can jump over (3, 2) to (4, 3), capturing the RED king and winning the game.
    // Therefore, moving to (3, 2) is a losing move.
    board[4][3] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[2][1] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    // Ensure both moving to (3, 2) and other squares are legal
    const movesTo32 = legalMoves.filter(m => m.to.row === 3 && m.to.col === 2);
    expect(movesTo32.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    // Minimax should be smart enough not to walk into a capture!
    const isLosingMove = chosenMove.to.row === 3 && chosenMove.to.col === 2;
    expect(isLosingMove).toBe(false);
  });

  test('it chooses a winning move (capturing opponent) when available', () => {
    const strategy = new MinimaxStrategy();
    const board = createEmptyBoard();

    // RED Pawn at (5, 4). BLACK Pawn at (4, 3).
    // RED of course has a forced jump to (3, 2) capturing BLACK at (4, 3).
    board[5][4] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    board[4][3] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    // There is exactly one jump move
    expect(legalMoves.length).toBe(1);
    expect(legalMoves[0].isJump).toBe(true);

    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    expect(chosenMove).toEqual(legalMoves[0]);
  });
});

describe('Minimax evaluateBoard', () => {
  test('it scores pieces and center control correctly', () => {
    const board = createEmptyBoard();

    // Pawn non-center
    board[0][1] = { id: generatePieceId(), color: 'RED', type: 'PAWN' }; // +100
    // King non-center
    board[7][0] = { id: generatePieceId(), color: 'BLACK', type: 'KING' }; // -175

    // Pawn in center (row 3, col 3)
    board[3][3] = { id: generatePieceId(), color: 'RED', type: 'PAWN' }; // +100 + 10 = +110

    // Expect score for RED: 100 - 175 + 110 = 35
    expect(evaluateBoard(board, 'RED')).toBe(35);
    expect(evaluateBoard(board, 'BLACK')).toBe(-35);
  });
});
