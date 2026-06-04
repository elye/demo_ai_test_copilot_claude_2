import { describe, test, expect } from 'vitest';
import { RandomStrategy, evaluateBoard } from '../strategies/random';
import { BoardState, Move, PlayerColor } from '../types';
import { createInitialBoard, findLegalMoves, generatePieceId } from '../board';

const createEmptyBoard = (): BoardState => 
  Array(8).fill(null).map(() => Array(8).fill(null));

describe('RandomStrategy', () => {
  test('it should implement the Strategy interface', () => {
    const strategy = new RandomStrategy();
    expect(strategy.name).toBe('Random');
    expect(typeof strategy.getMove).toBe('function');
  });

  test('it should select a move from the available legal moves', () => {
    const strategy = new RandomStrategy();
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    expect(legalMoves.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it should throw an error if legalMoves list is empty', () => {
    const strategy = new RandomStrategy();
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';

    expect(() => strategy.getMove(board, turn, [])).toThrow('No legal moves available');
  });

  test('it should respect forced jumps from legalMoves', () => {
    // In checkers, moves are pre-filtered by board rules to mandate jumps if available.
    // Here, we provide only jump moves as the legalMoves input.
    const strategy = new RandomStrategy();
    const board = createEmptyBoard();
    
    // Put a RED king in the center and BLACK pawns around to jump
    board[4][4] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[3][3] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };
    board[3][5] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    // Ensure findLegalMoves is working and only contains two jump moves
    expect(legalMoves.length).toBe(2);
    expect(legalMoves.every(m => m.isJump)).toBe(true);

    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    expect(chosenMove).toBeDefined();
    expect(chosenMove.isJump).toBe(true);
    expect(legalMoves).toContain(chosenMove);
  });

  test('it handles endgame/single-move positions correctly', () => {
    const strategy = new RandomStrategy();
    const board = createEmptyBoard();
    
    // Only one legal simple move possible
    board[7][7] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    
    const legalMoves = findLegalMoves(board, 'RED');
    expect(legalMoves.length).toBe(1);

    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    expect(chosenMove).toEqual(legalMoves[0]);
  });
});

describe('evaluateBoard', () => {
  test('it should return 0 for an empty board', () => {
    const board = createEmptyBoard();
    expect(evaluateBoard(board, 'RED')).toBe(0);
    expect(evaluateBoard(board, 'BLACK')).toBe(0);
  });

  test('it should evaluate initial board state symmetrically as 0', () => {
    const board = createInitialBoard();
    expect(evaluateBoard(board, 'RED')).toBe(0);
    expect(evaluateBoard(board, 'BLACK')).toBe(0);
  });

  test('it should score pieces correctly based on color and type (pawn=1, king=2)', () => {
    const board = createEmptyBoard();

    // RED pieces
    board[0][1] = { id: generatePieceId(), color: 'RED', type: 'PAWN' }; // +1 for RED
    board[1][2] = { id: generatePieceId(), color: 'RED', type: 'KING' }; // +2 for RED

    // BLACK pieces
    board[7][6] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' }; // -1 for RED (+1 for BLACK)

    // For RED: 1 (pawn) + 2 (king) - 1 (black pawn) = 2
    expect(evaluateBoard(board, 'RED')).toBe(2);

    // For BLACK: 1 (pawn) - 1 (red pawn) - 2 (red king) = -2
    expect(evaluateBoard(board, 'BLACK')).toBe(-2);
  });
});
