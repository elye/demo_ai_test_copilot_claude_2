import { describe, test, expect } from 'vitest';
import { IterativeDeepeningStrategy, evaluateBoard } from '../strategies/iterative';
import { BoardState, PlayerColor } from '../types';
import { createInitialBoard, findLegalMoves, generatePieceId } from '../board';

const createEmptyBoard = (): BoardState => 
  Array(8).fill(null).map(() => Array(8).fill(null));

describe('IterativeDeepeningStrategy', () => {
  test('it should implement the Strategy interface', () => {
    const strategy = new IterativeDeepeningStrategy();
    expect(strategy.name).toBe('Iterative Deepening');
    expect(typeof strategy.getMove).toBe('function');
  });

  test('it should select a move from the available legal moves', () => {
    const strategy = new IterativeDeepeningStrategy();
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    expect(legalMoves.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it should throw an error if legalMoves list is empty', () => {
    const strategy = new IterativeDeepeningStrategy();
    expect(() => strategy.getMove(createInitialBoard(), 'RED', [])).toThrow('No legal moves available');
  });

  test('it should respect forced jumps from legalMoves', () => {
    const strategy = new IterativeDeepeningStrategy();
    const board = createEmptyBoard();

    // Put a RED king in the center and BLACK pawns around to jump
    board[4][4] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[3][3] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    expect(legalMoves.length).toBe(1);
    expect(legalMoves[0].isJump).toBe(true);

    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    expect(chosenMove).toBeDefined();
    expect(chosenMove).toEqual(legalMoves[0]);
  });

  test('it avoids a move that leads to immediate capture and prefers safety', () => {
    const strategy = new IterativeDeepeningStrategy();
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
    // Iterative Deepening should be smart enough not to walk into a capture!
    const isLosingMove = chosenMove.to.row === 3 && chosenMove.to.col === 2;
    expect(isLosingMove).toBe(false);
  });

  test('it properly respects time limit and aborts search early with a legal move', () => {
    const strategy = new IterativeDeepeningStrategy();
    const board = createInitialBoard();
    const legalMoves = findLegalMoves(board, 'RED');

    // Set a very tiny time limit: e.g., 1ms
    strategy.timeLimit = 1;

    const startTime = Date.now();
    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    const duration = Date.now() - startTime;

    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
    // The total time should be close to or slightly exceeding the limit but extremely fast (not spending 2000ms)
    expect(duration).toBeLessThan(100);
  });

  test('it utilizes and populates the transposition table cache', () => {
    const strategy = new IterativeDeepeningStrategy();
    // Make sure the table size is initially 0
    expect(strategy.getCacheSize()).toBe(0);

    const board = createInitialBoard();
    const legalMoves = findLegalMoves(board, 'RED');

    // Execute getMove
    strategy.getMove(board, 'RED', legalMoves);

    // Cache should be populated after search in some state nodes
    expect(strategy.getCacheSize()).toBeGreaterThan(0);

    // Call clearCache and make sure size goes to 0
    strategy.clearCache();
    expect(strategy.getCacheSize()).toBe(0);
  });
});

describe('Iterative evaluateBoard', () => {
  test('it scores pieces, center control, back-row, and edge safety correctly', () => {
    const board = createEmptyBoard();

    // Red Pawn at back-row (7, 0).
    // Base = 100
    // Advancement = (7 - 7) * 5 = 0
    // Center control = 0
    // Back-row = 20
    // Side safety = 10
    // Expected value = 130
    board[7][0] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };

    // Black Pawn at (2, 7)
    // Base = -100
    // Advancement = 2 * 5 = 10 -> -10
    // Center control = rows 2-5, cols 2-5 -> center control bonus applied (+15) but on side col 7 -> no center control
    // Back-row BLACK = row 0 -> no back-row
    // Side safety = 10 -> -10
    // Expected value = -120
    board[2][7] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    // Net score from RED's perspective: 130 - 120 = 10
    expect(evaluateBoard(board, 'RED')).toBe(10);
    expect(evaluateBoard(board, 'BLACK')).toBe(-10);
  });
});
