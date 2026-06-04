import { HeuristicStrategy } from '../strategies/heuristic';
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

describe('HeuristicStrategy', () => {
  it('implements the Strategy interface', () => {
    const s = new HeuristicStrategy();
    expect(typeof s.name).toBe('string');
    expect(s.name).toBe('Heuristic');

    const state = createInitialState();
    const move = s.chooseMove(state);
    expect(move).toHaveProperty('from');
    expect(move).toHaveProperty('to');
    expect(Array.isArray(move.captures)).toBe(true);
    expect(Array.isArray(move.path)).toBe(true);
  });

  it('returns a legal move from the initial position', () => {
    const s = new HeuristicStrategy();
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

    const s = new HeuristicStrategy();
    const move = s.chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it('evaluate: an extra king scores higher than the same position without it', () => {
    const s = new HeuristicStrategy();

    const withKing = emptyBoard();
    place(withKing, 3, 2, { color: 'red', kind: 'man' });
    place(withKing, 4, 5, { color: 'red', kind: 'king' });
    place(withKing, 1, 0, { color: 'black', kind: 'man' });

    const withoutKing = emptyBoard();
    place(withoutKing, 3, 2, { color: 'red', kind: 'man' });
    place(withoutKing, 1, 0, { color: 'black', kind: 'man' });

    const stateWith: GameState = { board: withKing, turn: 'red' };
    const stateWithout: GameState = { board: withoutKing, turn: 'red' };

    expect(s.evaluate(stateWith, 'red')).toBeGreaterThan(
      s.evaluate(stateWithout, 'red'),
    );
  });

  it('evaluate: prefers a man advanced toward promotion', () => {
    const s = new HeuristicStrategy();

    // Red man near its promotion row (row 0) is more advanced than one at start.
    const advanced = emptyBoard();
    place(advanced, 1, 2, { color: 'red', kind: 'man' });
    place(advanced, 0, 5, { color: 'black', kind: 'man' });

    const backward = emptyBoard();
    place(backward, 6, 3, { color: 'red', kind: 'man' });
    place(backward, 0, 5, { color: 'black', kind: 'man' });

    const advState: GameState = { board: advanced, turn: 'black' };
    const backState: GameState = { board: backward, turn: 'black' };

    expect(s.evaluate(advState, 'red')).toBeGreaterThan(
      s.evaluate(backState, 'red'),
    );
  });

  it('chooses a clearly winning capture', () => {
    // Red man can capture a black man; mandatory capture means only the jump
    // is legal, so the chosen move must win material.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'man' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    place(board, 1, 0, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new HeuristicStrategy();
    const move = s.chooseMove(state);
    expect(move.captures.length).toBeGreaterThan(0);
    expect(move.captures).toContainEqual([4, 3]);
  });

  it('endgame: picks a forced win-in-one', () => {
    // Near-empty board. Red king captures black's last piece, leaving black
    // with no pieces -> black has no legal moves -> red wins.
    const board = emptyBoard();
    place(board, 5, 2, { color: 'red', kind: 'king' });
    place(board, 4, 3, { color: 'black', kind: 'man' });
    const state: GameState = { board, turn: 'red' };

    const s = new HeuristicStrategy();
    const move = s.chooseMove(state);

    // The move must be the capture and must be legal.
    expect(move.captures.length).toBeGreaterThan(0);
    const legal = getLegalMoves(state);
    expect(legal.some((m) => sameMove(m, move))).toBe(true);
  });
});
