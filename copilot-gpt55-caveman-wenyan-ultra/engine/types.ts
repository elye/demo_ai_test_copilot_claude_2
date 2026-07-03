export type Player = 'red' | 'black';

export type Piece = {
  player: Player;
  king: boolean;
};

export type Position = {
  row: number;
  col: number;
};

export type Move = {
  from: Position;
  to: Position;
  path: Position[];
  captures: Position[];
};

export type BoardState = {
  cells: (Piece | null)[][];
};

export interface Strategy {
  name: string;
  selectMove(board: BoardState, player: Player): Move | null;
}

export type GameResult = {
  winner: Player | 'draw';
  moves: Move[];
  turns: number;
};