export enum PieceType {
  Man = 'man',
  King = 'king',
}

export enum Player {
  Red = 'red',
  Black = 'black',
}

export interface Piece {
  type: PieceType;
  player: Player;
}

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  jumps: Position[]; // positions of captured pieces
  isMultiJump?: boolean;
}

export type Board = (Piece | null)[][];

export interface GameState {
  board: Board;
  currentPlayer: Player;
  moveHistory: Move[];
  moveCount: number;
}

export enum GameResult {
  RedWins = 'red_wins',
  BlackWins = 'black_wins',
  Draw = 'draw',
}

export interface GameOutcome {
  result: GameResult;
  moves: number;
  reason: string;
}
