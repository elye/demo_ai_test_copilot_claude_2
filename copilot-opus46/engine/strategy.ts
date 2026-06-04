import { GameState, Move, Player } from './types.js';

export interface Strategy {
  readonly name: string;
  pickMove(state: GameState, player: Player, legalMoves: Move[]): Move | Promise<Move>;
}
