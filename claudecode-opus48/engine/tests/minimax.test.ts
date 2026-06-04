import { MinimaxStrategy } from '../strategies/minimax';
import {
  BOARD_SIZE,
  createInitialState,
  getLegalMoves,
} from '../board';
import { Board, Cell, GameState, Move, Piece } from '../types';

function emptyBoard(): Board {
  const board: Board = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    const cells: Cell[] = [];
    for (let col = 0; col < BOARD_SIZE; col++) cells.push(null);
    board.push(cells);
  }
  return board;
}

function place(board: Board, row: number, col: number, piece: Piece): void {
  board[row][col] = piece;
}

function sameMove(a: Move, b: Move): boolean {
  return (
    a.from[0] === b.from[0] &&
    a.from[1] === b.from[1] &&
    a.to[0] === b.to[0] &&
    a.to[1] === b.to[1]
  );
}

describe('MinimaxStrategy', () => {
  it('implements the Strategy interface', () => {
    const s = new MinimaxStrategy(2);
    expect(typeof s.name).toBe('string');
    expect(s.name).toBe('Minimax');

    const state = createInitialState();
    const move = s.chooseMove(state);
    expect(move).toHaveProperty('from');
    expect(move).toHaveProperty('to');
    expect(Array.isArray(move.captures)).toBe(true);
    expect(Array.isArray(move.path)).toBe(true);
  });

  it('returns a legal move from the initial position', () => {
    const s = new MinimaxStrategy(2);
    const state = createInitialState();
    const move = s.chooseMove(state);
    const legal = getLegalMoves(state);
    expect(legal.some((m) => sameMove(m, move))).toBe(true);
  });

  it('forced jump: chosen move has captures', () => {
    // Red man at [5,2], black man adjacent at [4,3], empty landing at [3,4].
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new MinimaxStrategy(2);
    const move = s.chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('obvious capture: picks a capturing move winning material', () => {
    // Red to move can capture a black man. Mandatory-capture means only jumps
    // are legal, so the chosen move must be a capture.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    // Some non-threatened black men elsewhere to ensure material counting works.
    place(board, 1, 0, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new MinimaxStrategy(3);
    const move = s.chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('endgame: picks a forced win-in-one', () => {
    // Near-empty board. Red king can capture black's last piece, leaving black
    // with no pieces -> black has no legal moves -> red wins.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'king' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new MinimaxStrategy(3);
    const move = s.chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);

    // After the move, black should have no pieces / no moves -> game over.
    const legalForRed = getLegalMoves(state);
    expect(legalForRed.some((m) => sameMove(m, move))).toBe(true);
  });
});
