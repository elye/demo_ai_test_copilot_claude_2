import { applyMove, generateMoves, opponent } from "../board";
import { Board } from "../board";
import { Cell, Move, Player, Strategy } from "../types";

const WIN = 1_000_000;

/**
 * Alpha-Beta strategy — minimax with alpha-beta pruning to a depth of 6.
 *
 * Self-contained evaluation: material plus a small positional term that
 * rewards advancing men and centralised kings, which sharpens the deeper
 * search relative to plain material counting.
 */
export class AlphaBetaStrategy implements Strategy {
  readonly name = "Alpha-Beta";
  private readonly depth = 6;

  /** Positional evaluation from `forPlayer`'s perspective. */
  private evaluate(board: Board, forPlayer: Player): number {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const c = board.cells[i] as Cell;
      if (c === Cell.Empty) continue;
      const row = i >> 3;
      const col = i & 7;
      const king = c === Cell.RedKing || c === Cell.BlackKing;
      const owner: Player =
        c === Cell.RedMan || c === Cell.RedKing ? "red" : "black";

      let value = king ? 16 : 10;
      if (!king) {
        // Reward advancement toward the promotion row.
        const advance = owner === "red" ? 7 - row : row;
        value += advance; // 0..7 bonus
      } else {
        // Reward central kings.
        const centerDist = Math.abs(3.5 - col) + Math.abs(3.5 - row);
        value += Math.round(4 - centerDist);
      }
      score += owner === forPlayer ? value : -value;
    }
    return score;
  }

  private search(
    board: Board,
    toMove: Player,
    rootPlayer: Player,
    depth: number,
    alpha: number,
    beta: number,
  ): number {
    const moves = generateMoves(board, toMove);
    if (moves.length === 0) {
      return toMove === rootPlayer ? -WIN - depth : WIN + depth;
    }
    if (depth === 0) {
      return this.evaluate(board, rootPlayer);
    }

    if (toMove === rootPlayer) {
      let value = -Infinity;
      for (const m of moves) {
        value = Math.max(
          value,
          this.search(
            applyMove(board, m),
            opponent(toMove),
            rootPlayer,
            depth - 1,
            alpha,
            beta,
          ),
        );
        alpha = Math.max(alpha, value);
        if (alpha >= beta) break; // beta cutoff
      }
      return value;
    }

    let value = Infinity;
    for (const m of moves) {
      value = Math.min(
        value,
        this.search(
          applyMove(board, m),
          opponent(toMove),
          rootPlayer,
          depth - 1,
          alpha,
          beta,
        ),
      );
      beta = Math.min(beta, value);
      if (alpha >= beta) break; // alpha cutoff
    }
    return value;
  }

  chooseMove(board: Board, player: Player): Move {
    const moves = generateMoves(board, player);
    let best = moves[0];
    let bestScore = -Infinity;
    let alpha = -Infinity;
    for (const m of moves) {
      const score = this.search(
        applyMove(board, m),
        opponent(player),
        player,
        this.depth - 1,
        alpha,
        Infinity,
      );
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
      alpha = Math.max(alpha, score);
    }
    return best;
  }
}

export default AlphaBetaStrategy;
