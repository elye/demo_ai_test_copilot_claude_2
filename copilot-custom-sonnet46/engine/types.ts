// Core types for the checkers game engine

export type PieceColor = 'red' | 'black';
export type PieceType = 'man' | 'king';

export interface Piece {
  color: PieceColor;
  type: PieceType;
}

export type Square = Piece | null;

/** 8x8 board: board[row][col] */
export type Board = Square[][];

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  /** Positions of captured pieces (empty = non-jump move) */
  captures: Position[];
}

export interface GameState {
  board: Board;
  currentPlayer: PieceColor;
  /** 'ongoing' | 'red' | 'black' | 'draw' */
  status: 'ongoing' | 'red' | 'black' | 'draw';
  moveCount: number;
  history: Move[];
}

export interface Strategy {
  name: string;
  selectMove(state: GameState): Move;
}
