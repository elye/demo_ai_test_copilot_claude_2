export type Player = 1 | -1;

export interface Position {
  row: number;
  col: number;
}

export interface Piece {
  player: Player;
  king: boolean;
}

export type Board = (Piece | null)[][];

export interface Move {
  from: Position;
  to: Position;
  path: Position[];
  captures: Position[];
}

export interface Strategy {
  name: string;
  getMove(game: import('./game').CheckersGame, player: Player): Move | null;
}

export interface GameResult {
  winner: Player | 0;
  reason: 'win' | 'draw' | 'move-limit';
  moves: Move[];
}
