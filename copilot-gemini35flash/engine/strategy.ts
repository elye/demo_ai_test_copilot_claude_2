import { BoardState, PlayerColor, Move } from './types';

export interface Strategy {
  name: string;
  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Promise<Move> | Move;
}
