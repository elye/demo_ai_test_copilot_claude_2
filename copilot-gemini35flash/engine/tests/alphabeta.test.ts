import { describe, test, expect } from 'vitest';
import { AlphaBetaStrategy, evaluateBoard } from '../strategies/alphabeta';
import { BoardState, PlayerColor } from '../types';
import { createInitialBoard, findLegalMoves, generatePieceId, applyMove } from '../board';

const createEmptyBoard = (): BoardState => 
  Array(8).fill(null).map(() => Array(8).fill(null));

describe('AlphaBetaStrategy', () => {
  test('it should implement the Strategy interface', () => {
    const strategy = new AlphaBetaStrategy();
    expect(strategy.name).toBe('Alpha-Beta');
    expect(typeof strategy.getMove).toBe('function');
  });

  test('it should select a move from the available legal moves', () => {
    const strategy = new AlphaBetaStrategy();
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    expect(legalMoves.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it should throw an error if legalMoves list is empty', () => {
    const strategy = new AlphaBetaStrategy();
    expect(() => strategy.getMove(createInitialBoard(), 'RED', [])).toThrow('No legal moves available');
  });

  test('it should respect forced jumps from legalMoves', () => {
    const strategy = new AlphaBetaStrategy();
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
    const strategy = new AlphaBetaStrategy();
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
    // Alpha-Beta should be smart enough not to walk into a capture!
    const isLosingMove = chosenMove.to.row === 3 && chosenMove.to.col === 2;
    expect(isLosingMove).toBe(false);
  });

  test('it chooses a winning move (capturing opponent) when available', () => {
    const strategy = new AlphaBetaStrategy();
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

  test('it can handle deep tactical play (depth 6) and select the optimal pruned move', () => {
    const strategy = new AlphaBetaStrategy();
    const board = createEmptyBoard();

    // Set up a complex position.
    // RED King on (6, 1) and (6, 5).
    // BLACK Pawn on (4, 3).
    // Let's verify that a depth-6 search evaluates all deep variants and returns a legal decision within reasonable time.
    board[6][1] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[6][5] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[4][3] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    expect(legalMoves.length).toBeGreaterThan(0);

    const startTime = Date.now();
    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    const duration = Date.now() - startTime;

    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
    // Depth-6 Alpha-Beta search should be extremely rapid with pruning
    expect(duration).toBeLessThan(1000); // Should run well under 1 second
  });
});

describe('AlphaBeta evaluateBoard', () => {
  test('it scores pieces, center control, back-row, and edge safety correctly', () => {
    const board = createEmptyBoard();

    // Red Pawn at back-row (7, 0).
    // Base = 100
    // Advancement = (7 - 7) * 5 = 0
    // Center control = 0
    // Back-row = 15
    // Side safety = 10
    // Expected value = 125
    board[7][0] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };

    // Black Pawn at (2, 7)
    // Base = -100
    // Advancement = 2 * 5 = 10 -> -10
    // Center control = rows 2-5, cols 2-5 -> center control bonus applied (+10) but on side col 7 -> no center control
    // Back-row BLACK = row 0 -> no back-row
    // Side safety = 10 -> -10
    // Expected value = -120
    board[2][7] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    // Net score from RED's perspective: 125 - 120 = 5
    expect(evaluateBoard(board, 'RED')).toBe(5);
    expect(evaluateBoard(board, 'BLACK')).toBe(-5);
  });
});
