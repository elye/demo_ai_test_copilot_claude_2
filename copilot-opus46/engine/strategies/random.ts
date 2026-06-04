import type { Strategy } from '../strategy.js';
import type { GameState, Move, Player } from '../types.js';

export class RandomStrategy implements Strategy {
  readonly name = 'Random';

  pickMove(_state: GameState, _player: Player, legalMoves: Move[]): Move {
    const index = Math.floor(Math.random() * legalMoves.length);
    return legalMoves[index];
  }
}
