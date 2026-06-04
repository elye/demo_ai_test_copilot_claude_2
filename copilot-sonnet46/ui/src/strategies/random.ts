import { GameState, Move, Strategy } from '../types';
import { getLegalMoves } from '../gameEngine';

export class RandomStrategy implements Strategy {
  name = 'Random';
  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    return moves[Math.floor(Math.random() * moves.length)];
  }
}
