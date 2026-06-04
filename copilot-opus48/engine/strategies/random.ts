import {
  type GameState,
  type Move,
  type Player,
  Piece,
  BOARD_SIZE,
  isKing,
  pieceOwner,
} from '../board.js';
import type { Strategy } from '../strategy.js';

/**
 * RandomStrategy picks a uniformly random legal move.
 *
 * Although selection is random, this file is fully self-contained and includes
 * a simple material-count board evaluation function (men = 1, kings = 2) from
 * the current player's perspective, as required by the strategy contract.
 */
export class RandomStrategy implements Strategy {
  readonly name = 'Random';

  chooseMove(_state: GameState, legalMoves: Move[]): Move {
    const index = Math.floor(Math.random() * legalMoves.length);
    return legalMoves[index];
  }

  /**
   * Material evaluation from the current player's perspective.
   * Men are worth 1 and kings are worth 2. Positive favours the current player.
   */
  private evaluate(state: GameState): number {
    const me: Player = state.currentPlayer;
    let score = 0;
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const piece = state.board[row][col];
        if (piece === Piece.Empty) continue;
        const owner = pieceOwner(piece);
        if (owner === null) continue;
        const value = isKing(piece) ? 2 : 1;
        score += owner === me ? value : -value;
      }
    }
    return score;
  }
}
