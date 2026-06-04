import { IterativeDeepeningStrategy } from '../strategies/iterative-deepening';
import { BOARD_SIZE, createInitialState, getLegalMoves } from '../board';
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

describe('IterativeDeepeningStrategy', () => {
  it('implements the Strategy interface', () => {
    const s = new IterativeDeepeningStrategy(200);
    expect(typeof s.name).toBe('string');
    expect(s.name).toBe('Iterative Deepening');

    const state = createInitialState();
    const move = s.chooseMove(state);
    expect(move).toHaveProperty('from');
    expect(move).toHaveProperty('to');
    expect(Array.isArray(move.captures)).toBe(true);
    expect(Array.isArray(move.path)).toBe(true);
  });

  it('returns a legal move from the initial position with a short time limit', () => {
    const s = new IterativeDeepeningStrategy(200);
    const state = createInitialState();
    const move = s.chooseMove(state);
    const legal = getLegalMoves(state);
    expect(legal.some((m) => sameMove(m, move))).toBe(true);
  });

  it('respects the time budget (returns well under ~1.5s with a 200ms limit)', () => {
    const s = new IterativeDeepeningStrategy(200);
    const state = createInitialState();
    const start = Date.now();
    s.chooseMove(state);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(1500);
  });

  it('forced jump: chosen move has captures', () => {
    // Red man at [5,2], black man adjacent at [4,3], empty landing at [3,4].
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new IterativeDeepeningStrategy(200);
    const move = s.chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('endgame: picks a forced win-in-one', () => {
    // Red king can capture black's last piece, leaving black with no pieces ->
    // black has no legal moves -> red wins.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'king' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new IterativeDeepeningStrategy(300);
    const move = s.chooseMove(state);

    // The winning move captures the lone black piece.
    expect(move.captures.length).toBeGreaterThan(0);
    expect(getLegalMoves(state).some((m) => sameMove(m, move))).toBe(true);
  });

  it('transposition table is populated after a chooseMove call', () => {
    const s = new IterativeDeepeningStrategy(200);
    const state = createInitialState();
    expect(s.getTranspositionTableSize()).toBe(0);
    s.chooseMove(state);
    expect(s.getTranspositionTableSize()).toBeGreaterThan(0);
    expect(s.tt.size).toBeGreaterThan(0);
  });

  it('produces a deterministic best move across two calls on the same position', () => {
    const state = createInitialState();
    const a = new IterativeDeepeningStrategy(200).chooseMove(state);
    const b = new IterativeDeepeningStrategy(200).chooseMove(state);
    expect(sameMove(a, b)).toBe(true);
  });
});
