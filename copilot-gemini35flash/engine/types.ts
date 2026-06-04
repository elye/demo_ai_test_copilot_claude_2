export type PlayerColor = 'RED' | 'BLACK';
export type PieceType = 'PAWN' | 'KING';

export interface Piece {
  id: string; // unique identifier for animations/dragging
  color: PlayerColor;
  type: PieceType;
}

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  path: Position[];       // [from, step1, step2, ... to]
  captures: Position[];   // list of captured positions corresponding to jumps in order
  isJump: boolean;
}

export type BoardState = (Piece | null)[][];

export interface GameState {
  board: BoardState;
  turn: PlayerColor;
  winner: PlayerColor | 'DRAW' | null;
  moveHistory: {
    player: PlayerColor;
    move: Move;
    notation: string;
  }[];
  drawCounter: number; // For some rule like 40 moves with no capture and no pawn move
}
