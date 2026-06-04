import { describe, test, expect } from 'vitest';
import { HeuristicEvaluatorStrategy, evaluateBoard, WEIGHTS } from '../strategies/heuristic';
import { BoardState, Move, PlayerColor } from '../types';
import { createInitialBoard, findLegalMoves, generatePieceId, applyMove } from '../board';

const createEmptyBoard = (): BoardState => 
  Array(8).fill(null).map(() => Array(8).fill(null));

describe('HeuristicEvaluatorStrategy', () => {
  test('it should implement the Strategy interface', () => {
    const strategy = new HeuristicEvaluatorStrategy();
    expect(strategy.name).toBe('Heuristic Evaluator');
    expect(typeof strategy.getMove).toBe('function');
  });

  test('it should select a move from the available legal moves', () => {
    const strategy = new HeuristicEvaluatorStrategy();
    const board = createInitialBoard();
    const turn: PlayerColor = 'RED';
    const legalMoves = findLegalMoves(board, turn);

    expect(legalMoves.length).toBeGreaterThan(0);

    const chosenMove = strategy.getMove(board, turn, legalMoves);
    expect(chosenMove).toBeDefined();
    expect(legalMoves).toContain(chosenMove);
  });

  test('it should throw an error if legalMoves list is empty', () => {
    const strategy = new HeuristicEvaluatorStrategy();
    expect(() => strategy.getMove(createInitialBoard(), 'RED', [])).toThrow('No legal moves available');
  });

  test('it should respect forced jumps from legalMoves', () => {
    const strategy = new HeuristicEvaluatorStrategy();
    const board = createEmptyBoard();
    
    // Put a RED king in the center and BLACK pieces around to jump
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

  test('it avoids moving into immediate Capture Vulnerability', () => {
    const strategy = new HeuristicEvaluatorStrategy();
    const board = createEmptyBoard();

    // RED Pawn at (5, 2) can move to (4, 1) or (4, 3)
    // If it moves to (4, 3), there is a BLACK Pawn at (2, 5) which can't jump it,
    // but what if there's a BLACK King at (2, 5) or similar?
    // Let's set up a clear trap:
    // RED King is at (4,3). It has options.
    // If it moves to (3,2), it can be jumped by BLACK Pawn at (2,1) landing at (4,3).
    // So moving to (3,2) is vulnerable. Move to (5,2) or (5,4) has no vulnerability.
    board[4][3] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    board[2][1] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    const chosenMove = strategy.getMove(board, 'RED', legalMoves);

    // The chosen move should NOT be (4,3) to (3,2)
    const isLosingMove = chosenMove.to.row === 3 && chosenMove.to.col === 2;
    expect(isLosingMove).toBe(false);
  });

  test('it prefers a kinging move over standard non-kinging move', () => {
    const strategy = new HeuristicEvaluatorStrategy();
    const board = createEmptyBoard();

    // RED Pawn 1 is at (1, 2) - can move to (0, 3) or (0, 1) which crowns it as KING (huge evaluation increase).
    // RED Pawn 2 is at (5, 6) - can move to (4, 5) or (4, 7).
    board[1][2] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    board[5][6] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    const chosenMove = strategy.getMove(board, 'RED', legalMoves);

    // It should prefer kinging candidate Pawn 1 and make it a king!
    expect(chosenMove.from.row).toBe(1);
    expect(chosenMove.to.row).toBe(0);
  });

  test('it prefers center control', () => {
    // Search with depth 1 to isolate the immediate heuristic preference
    const strategy = new HeuristicEvaluatorStrategy(1);
    const board = createEmptyBoard();

    // RED Pawn is at (5, 2). It can move to (4, 1) (edge columns, but not center rows 3-4 and cols 2-5)
    // or to (4, 3) (center square cols 2-5, rows 3-4).
    board[5][2] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };

    // Place a BLACK pawn at (0, 7) so the game is not immediately over (BLACK has legal moves)
    board[0][7] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    const legalMoves = findLegalMoves(board, 'RED');
    const chosenMove = strategy.getMove(board, 'RED', legalMoves);

    expect(chosenMove.to).toEqual({ row: 4, col: 3 });
  });
});

describe('Heuristic evaluateBoard Function', () => {
  test('evaluates base values and pawn advancement correctly', () => {
    const board = createEmptyBoard();

    // RED Pawn at row 7, col 0 (advancement = 0). Since col = 0, side bonus applies (+10). Since row = 7, back row bonus applies (+25).
    // Base pawn value (100) + 0 * rowAdvancement (0) + side bonus (10) + back row protection (25) = 135
    board[7][0] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };

    // BLACK Pawn at row 0, col 7 (advancement = 0). Since col = 7, side bonus applies (+10). Since row = 0, back row bonus applies (+25).
    // Base pawn value (100) + 0 * rowAdvancement (0) + side bonus (10) + back row protection (25) = 135
    board[0][7] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    expect(evaluateBoard(board, 'RED')).toBe(0); // Equal score, should be 0

    // Now advance RED Pawn to row 4, col 1
    const board2 = createEmptyBoard();
    // RED Pawn at (4,1):
    // Base value = 100
    // Advancement = (7 - 4) * 8 = 24
    // Inside Center? (rows 3-4, cols 2-5). Here row is 4, col is 1, so no.
    // Back row? No.
    // Side safety? col is 1, so no.
    // Defense? No friendly pieces behind it.
    // Vulnerabilities/Captures? None.
    // Total = 124
    board2[4][1] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    expect(evaluateBoard(board2, 'RED')).toBe(124);
  });

  test('evaluates center control correctly', () => {
    const board = createEmptyBoard();
    // RED Pawn at (3, 4) - Center square (r=3, c=4) on black square ((3+4)%2 === 1).
    // Base value = 100
    // Advancement = (7 - 3) * 8 = 32
    // Center control = +15
    // Total = 147
    board[3][4] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    expect(evaluateBoard(board, 'RED')).toBe(147);
  });

  test('evaluates back row protection correctly', () => {
    const board = createEmptyBoard();
    // RED Pawn at row 7, col 2:
    // Base value = 100
    // Advancement = (7 - 7) * 8 = 0
    // Back row protection = +25
    // Total = 125
    board[7][2] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    expect(evaluateBoard(board, 'RED')).toBe(125);
  });

  test('evaluates side edge safety correctly', () => {
    const board = createEmptyBoard();
    // RED King at row 5, col 0 (side column)
    // Base value = 175
    // Side safety bonus = +10
    // Total = 185
    board[5][0] = { id: generatePieceId(), color: 'RED', type: 'KING' };
    expect(evaluateBoard(board, 'RED')).toBe(185);
  });

  test('evaluates cooperative defense support correctly', () => {
    const board = createEmptyBoard();
    // RED Pawn at row 4, col 3. Supported by friendly RED Pawn diagonally behind at row 5, col 2.
    // RED Pawn 1: row 4, col 3
    //   - Base value = 100
    //   - Advancement = (7 - 4) * 8 = 24
    //   - Center Control = +15 (rows 3-4, cols 2-5)
    //   - Supported diagonal behind (5, 2): Yes (+5)
    //   - Total Pawn 1 = 144
    // RED Pawn 2: row 5, col 2
    //   - Base value = 100
    //   - Advancement = (7 - 5) * 8 = 16
    //   - Center Control = No (row is 5)
    //   - Supported diagonal behind (6, 1 / 6, 3): No
    //   - Total Pawn 2 = 116
    // Expected Total = 144 + 116 = 260
    board[4][3] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    board[5][2] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    expect(evaluateBoard(board, 'RED')).toBe(260);
  });

  test('evaluates immediate capture vulnerability and immediate opportunities', () => {
    const board = createEmptyBoard();

    // RED Pawn at (4,3). BLACK Pawn at (3,2).
    // Can BLACK jump RED landing at (5,4)?
    // Wait, BLACK Pawn moves downward (+1 row).
    // BLACK Pawn starts at (3,2), lands at (5,4) over RED Pawn at (4,3) if (5,4) is empty.
    // Yes! BLACK forward is +1. From 3 to 5 is +2. From 2 to 4 is +2. (4,3) is in between.
    // Lands at (5,4) which is empty. So RED pawn at (4,3) is vulnerable to capture!
    // AND RED pawn at (4,3) can also jump BLACK pawn at (3,2) landing at (2,1) if empty!
    // Let's verify these evaluations.
    board[4][3] = { id: generatePieceId(), color: 'RED', type: 'PAWN' };
    board[3][2] = { id: generatePieceId(), color: 'BLACK', type: 'PAWN' };

    // Let's compute RED Pawn (4,3):
    // Base = 100
    // Advancement = 3 * 8 = 24
    // Center control = +15
    // Vulnerable penalty? Opponent black pawn starts at (3,2), lands at (5,4) over our pawn at (4,3).
    // Opponent can step +1 dr. Land is (5,4), which is empty. Yes! RED Pawn is vulnerable (-30).
    // Our capture opportunity? Our pawn can jump BLACK pawn at (3,2) landing at (2,1).
    // Landing (2,1) is empty. Yes! Capture opportunity exists (+15).
    // Subtotal RED Pawn = 100 + 24 + 15 - 30 + 15 = 124

    // Let's compute BLACK Pawn (3,2):
    // Base = 100
    // Advancement = 3 * 8 = 24
    // Center control = +15
    // Vulnerable penalty? RED Pawn at (4,3) can jump to (2,1) over BLACK at (3,2).
    // RED can step -1 dr. Land is (2,1), empty. Yes! BLACK is vulnerable (-30).
    // Capture opportunity? BLACK can jump RED at (4,3) landing (5,4) empty. Yes! Opportunity exists (+15).
    // Subtotal BLACK Pawn = 100 + 24 + 15 - 30 + 15 = 124

    // Complete score should be 124 - 124 = 0.
    expect(evaluateBoard(board, 'RED')).toBe(0);
  });
});
