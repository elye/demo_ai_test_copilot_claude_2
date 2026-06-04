import { describe, test, expect } from 'vitest';
import { MCTSStrategy, evaluateBoard } from '../strategies/mcts';
import { BoardState, PlayerColor } from '../types';
import { createInitialBoard, findLegalMoves, generatePieceId } from '../board';

const createEmptyBoard = (): BoardState => 
  Array(8).fill(null).map(() => Array(8).fill(null));

describe('MCTSStrategy', () => {
  test('it should implement the Strategy interface', () => {
    const strategy = new MCTSStrategy();
    expect(strategy.name).toBe('MCTS');
    expect(typeof strategy.getMove).toBe('function');
  });

  test('it should select a move from the available legal moves', () => {
    // Using small number of simulations for speed in tests
    const strategy = new MCTSStrategy({ simulationCount: 50 });
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    expect(legalMoves.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it should throw an error if legalMoves list is empty', () => {
    const strategy = new MCTSStrategy();
    expect(() => strategy.getMove(createEmptyBoard(), 'RED', [])).toThrow('No legal moves available');
  });

  test('it should respect forced jumps from legalMoves', () => {
    const strategy = new MCTSStrategy({ simulationCount: 50 });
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

  test('it operates successfully with a custom number of simulations', () => {
    // Verify that running with different simulation counts does not crash and works
    const strategy = new MCTSStrategy({ simulationCount: 200 });
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it returns immediately when only one legal move is available', () => {
    const strategy = new MCTSStrategy({ simulationCount: 1000 });
    const board = createEmptyBoard();
    
    // Position with exactly one available move for RED
    board[5][0] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    expect(legalMoves.length).toBe(1);

    // Should return instantly without running expensive simulations
    const startTime = Date.now();
    const chosenMove = strategy.getMove(board, 'RED', legalMoves);
    const duration = Date.now() - startTime;

    expect(chosenMove).toEqual(legalMoves[0]);
    expect(duration).toBeLessThan(50); // extremely fast since no simulations are run
  });
});

describe('MCTS evaluateBoard', () => {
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
