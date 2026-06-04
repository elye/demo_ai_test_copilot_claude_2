import { applyMove, generateMoves, opponent } from "../board";
import { Board } from "../board";
import { Cell, Move, Player, Strategy } from "../types";

const WIN = 1_000_000;
const KING_VALUE = 1.6;
const MAN_VALUE = 1.0;

/**
 * Minimax strategy — full-width minimax search to a fixed depth of 4.
 *
 * Self-contained material evaluation: men are worth 1, kings 1.6, scored from
 * the searching player's perspective.
 */
export class MinimaxStrategy implements Strategy {
  readonly name = "Minimax";
  private readonly depth = 4;

  /** Material balance from `forPlayer`'s point of view. */
  private evaluate(board: Board, forPlayer: Player): number {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const c = board.cells[i] as Cell;
      if (c === Cell.Empty) continue;
      const value =
        c === Cell.RedKing || c === Cell.BlackKing ? KING_VALUE : MAN_VALUE;
      const owner: Player =
        c === Cell.RedMan || c === Cell.RedKing ? "red" : "black";
      score += owner === forPlayer ? value : -value;
    }
    return score;
  }

  private search(
    board: Board,
    toMove: Player,
    rootPlayer: Player,
    depth: number,
  ): number {
    const moves = generateMoves(board, toMove);
    if (moves.length === 0) {
      // The side to move has lost.
      return toMove === rootPlayer ? -WIN - depth : WIN + depth;
    }
    if (depth === 0) {
      return this.evaluate(board, rootPlayer);
    }

    if (toMove === rootPlayer) {
      let best = -Infinity;
      for (const m of moves) {
        const v = this.search(
          applyMove(board, m),
          opponent(toMove),
          rootPlayer,
          depth - 1,
        );
        if (v > best) best = v;
      }
      return best;
    }

    let best = Infinity;
    for (const m of moves) {
      const v = this.search(
        applyMove(board, m),
        opponent(toMove),
        rootPlayer,
        depth - 1,
      );
      if (v < best) best = v;
    }
    return best;
  }

  chooseMove(board: Board, player: Player): Move {
    const moves = generateMoves(board, player);
    let best = moves[0];
    let bestScore = -Infinity;
    for (const m of moves) {
      const score = this.search(
        applyMove(board, m),
        opponent(player),
        player,
        this.depth - 1,
      );
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }
}

export default MinimaxStrategy;
