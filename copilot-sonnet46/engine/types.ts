export type Player = 'red' | 'black';

export type PieceType = 'man' | 'king';

export interface Piece {
  player: Player;
  type: PieceType;
}

export type Square = Piece | null;

export type Board = Square[][];

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  captures: Position[];
}

export interface GameState {
  board: Board;
  currentPlayer: Player;
  moveHistory: Move[];
  winner: Player | 'draw' | null;
  moveCount: number;
}

export interface Strategy {
  name: string;
  selectMove(state: GameState): Move;
}
