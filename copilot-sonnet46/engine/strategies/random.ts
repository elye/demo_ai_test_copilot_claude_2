import { Strategy, GameState, Move } from '../types';
import { getLegalMoves } from '../gameEngine';

export class RandomStrategy implements Strategy {
  name = 'Random';

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    return moves[Math.floor(Math.random() * moves.length)];
  }
}
