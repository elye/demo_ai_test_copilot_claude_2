import { applyMove, generateMoves } from "../board";
import { Board } from "../board";
import { Cell, Move, Player, Strategy } from "../types";

/** Tunable weights for the four evaluation terms. */
const WEIGHTS = {
  pieceCount: 10,
  king: 8,
  control: 2,
  advancement: 1.5,
};

/**
 * Heuristic Evaluator strategy — a one-ply greedy player driven entirely by a
 * weighted evaluation function. It does not search; it simply picks the move
 * that maximises its own evaluation of the resulting position.
 *
 * The evaluation combines four self-contained terms:
 *  - piece count       (material)
 *  - kings             (king superiority)
 *  - board control     (central squares are worth more)
 *  - piece advancement  (men closer to promotion are worth more)
 */
export class HeuristicStrategy implements Strategy {
  readonly name = "Heuristic";

  /** Weighted evaluation from `forPlayer`'s perspective. */
  private evaluate(board: Board, forPlayer: Player): number {
    let pieceCount = 0;
    let kings = 0;
    let control = 0;
    let advancement = 0;

    for (let i = 0; i < 64; i++) {
      const c = board.cells[i] as Cell;
      if (c === Cell.Empty) continue;
      const row = i >> 3;
      const col = i & 7;
      const king = c === Cell.RedKing || c === Cell.BlackKing;
      const owner: Player =
        c === Cell.RedMan || c === Cell.RedKing ? "red" : "black";
      const sign = owner === forPlayer ? 1 : -1;

      pieceCount += sign;
      if (king) kings += sign;

      // Board control: central squares (cols/rows 2..5) are more valuable.
      const centrality =
        (col >= 2 && col <= 5 ? 1 : 0) + (row >= 2 && row <= 5 ? 1 : 0);
      control += sign * centrality;

      // Advancement: only men benefit from moving toward promotion.
      if (!king) {
        const advance = owner === "red" ? 7 - row : row; // 0..7
        advancement += sign * advance;
      }
    }

    return (
      WEIGHTS.pieceCount * pieceCount +
      WEIGHTS.king * kings +
      WEIGHTS.control * control +
      WEIGHTS.advancement * advancement
    );
  }

  chooseMove(board: Board, player: Player): Move {
    const moves = generateMoves(board, player);
    let best = moves[0];
    let bestScore = -Infinity;
    for (const m of moves) {
      const score = this.evaluate(applyMove(board, m), player);
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }
}

export default HeuristicStrategy;
