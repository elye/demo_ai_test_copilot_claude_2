// Core type definitions for the checkers engine.
// These types form the public contract that all AI strategies depend on.

/** The two sides. Black starts at the top (rows 0-2), Red at the bottom (rows 5-7). */
export type Color = 'red' | 'black';

/** A man moves diagonally forward only; a king moves diagonally in all directions. */
export type PieceKind = 'man' | 'king';

export interface Piece {
  color: Color;
  kind: PieceKind;
}

/** A single board cell: a piece or empty. */
export type Cell = Piece | null;

/**
 * The 8x8 board. Indexed `board[row][col]` with row 0 at the top.
 * Pieces only ever occupy dark squares, where (row + col) is odd.
 */
export type Board = Cell[][];

/** [row, col] coordinate pair. */
export type Coord = [number, number];

/**
 * A complete move. For a multi-jump, `to` is the final landing square,
 * `captures` lists every jumped piece in order, and `path` is the full
 * sequence of squares the moving piece visits (starting at `from`).
 */
export interface Move {
  from: Coord;
  to: Coord;
  captures: Coord[];
  path: Coord[];
}

/** Immutable snapshot of the game: board plus whose turn it is. */
export interface GameState {
  board: Board;
  turn: Color;
}

/**
 * The interface every AI strategy must implement.
 *
 * A strategy is handed the current immutable `GameState` and must return one
 * of the legal moves for `state.turn`. Implementations may call
 * `getLegalMoves(state)` from the engine to enumerate their options.
 */
export interface Strategy {
  /** Human-readable name shown in the UI and tournament table. */
  readonly name: string;
  /** Choose a legal move for the side to move in `state`. */
  chooseMove(state: GameState): Move;
}

/** Outcome of a played game. */
export interface GameResult {
  winner: Color | 'draw';
  moves: Move[];
  states: GameState[];
  reason: 'no-moves' | 'max-moves' | 'no-progress';
}
