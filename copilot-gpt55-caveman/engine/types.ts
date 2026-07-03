export type Player = 'red' | 'black';

export type Piece = {
  player: Player;
  king: boolean;
};

export type Square = Piece | null;
export type Board = Square[][];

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

export type GameStatus = 'playing' | 'red-win' | 'black-win' | 'draw';

export type GameState = {
  board: Board;
  currentPlayer: Player;
  moveNumber: number;
  status: GameStatus;
};

export type GameResult = {
  status: GameStatus;
  winner: Player | null;
  moves: Move[];
  finalBoard: Board;
};

export interface Strategy {
  name: string;
  chooseMove(state: GameState, player: Player): Move | null;
}