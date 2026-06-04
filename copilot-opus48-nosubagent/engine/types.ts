/**
 * Core type definitions for the checkers engine.
 *
 * The board is an 8x8 grid. Only the 32 dark squares — those where
 * (row + col) is odd — are playable. Positions are stored as a single
 * index in the range [0, 63] computed as `row * 8 + col`.
 */

/** The two sides. Red starts at the bottom and moves up; black moves down. */
export type Player = "red" | "black";

/** Encoded cell contents stored in the board's typed array. */
export const enum Cell {
  Empty = 0,
  RedMan = 1,
  RedKing = 2,
  BlackMan = 3,
  BlackKing = 4,
}

/** A single board position expressed as a row/column pair. */
export interface Coord {
  row: number;
  col: number;
}

/**
 * A fully resolved move. For a simple move `captures` is empty and `path`
 * contains only the destination. For (multi-)jumps, `path` lists every
 * landing square in order and `captures` lists every jumped square.
 */
export interface Move {
  /** Origin square index (0-63). */
  from: number;
  /** Final destination square index (0-63). */
  to: number;
  /** Indices of all pieces captured by this move (empty for simple moves). */
  captures: number[];
  /** Landing squares in order (for multi-jumps); always ends at `to`. */
  path: number[];
}

export type GameReason = "no-moves" | "move-limit" | "no-progress";

export interface GameResult {
  /** Winning side, or `null` for a draw. */
  winner: Player | null;
  reason: GameReason;
  /** Number of plies played. */
  moves: number;
}

/** Forward reference to the Board class (declared in board.ts). */
export interface BoardLike {
  readonly cells: Int8Array;
  get(row: number, col: number): Cell;
  getIdx(idx: number): Cell;
  clone(): BoardLike;
}

/**
 * The interface every AI strategy must implement. A strategy is given the
 * current board and the side to move, and must return one legal `Move`.
 */
export interface Strategy {
  /** Human-readable strategy name (shown in the UI and tournament table). */
  readonly name: string;
  /** Choose a legal move for `player` on `board`. */
  chooseMove(board: import("./board").Board, player: Player): Move;
}

/** Factory used by the strategy registry. */
export type StrategyFactory = () => Strategy;
