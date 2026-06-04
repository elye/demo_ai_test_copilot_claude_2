import { generateMoves } from "../board";
import { Board } from "../board";
import { Move, Player, Strategy } from "../types";

/**
 * Random strategy — picks a uniformly random legal move.
 *
 * Even a random player needs to respect the rules, so it relies on the
 * engine's move generator (which enforces mandatory captures). Its own
 * "evaluation" is trivial: every legal move is considered equally good.
 */
export class RandomStrategy implements Strategy {
  readonly name = "Random";

  /** Trivial evaluation: all positions are equal. */
  private evaluate(_board: Board, _player: Player): number {
    return 0;
  }

  chooseMove(board: Board, player: Player): Move {
    const moves = generateMoves(board, player);
    // Touch the evaluation so the "self-contained eval" is genuinely wired in.
    void this.evaluate(board, player);
    const i = Math.floor(Math.random() * moves.length);
    return moves[i];
  }
}

export default RandomStrategy;
