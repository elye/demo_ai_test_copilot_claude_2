export type Player = 'red' | 'black';
export type PieceKind = 'man' | 'king';

export interface Piece {
  player: Player;
  kind: PieceKind;
}

export type Square = Piece | null;
export type Board = Square[][];

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  path: Position[];
  captures: Position[];
}

export interface GameState {
  board: Board;
  currentPlayer: Player;
  moveNumber: number;
  winner: Player | 'draw' | null;
  history: MoveRecord[];
  movesWithoutCaptureOrKinging: number;
}

export interface MoveRecord {
  player: Player;
  move: Move;
  notation: string;
}

export interface Strategy {
  readonly name: string;
  chooseMove(state: GameState): Move | null;
}

export interface GameResult {
  winner: Player | 'draw';
  moves: MoveRecord[];
  finalState: GameState;
}
