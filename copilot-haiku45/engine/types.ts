export type Player = 0 | 1; // 0 = player 1, 1 = player 2
export type PieceType = 'pawn' | 'king';

export interface Piece {
  player: Player;
  type: PieceType;
}

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  captures?: Position[]; // For multi-jumps
}

export interface BoardState {
  pieces: (Piece | null)[][];
  currentPlayer: Player;
  moveCount: number;
}

export interface GameResult {
  winner: Player | null; // null for draw
  moveCount: number;
}

export interface Strategy {
  name: string;
  getMove(board: BoardState): Move;
}
