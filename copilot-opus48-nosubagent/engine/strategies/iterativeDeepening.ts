import { applyMove, generateMoves, opponent } from "../board";
import { Board } from "../board";
import { Cell, Move, Player, Strategy } from "../types";

const WIN = 1_000_000;
const TIME_LIMIT_MS = 2000;
const MAX_DEPTH = 64;

type Flag = "exact" | "lower" | "upper";

interface TtEntry {
  depth: number;
  value: number;
  flag: Flag;
}

class TimeUp extends Error {}

/**
 * Iterative Deepening strategy — alpha-beta with a transposition table,
 * deepening one ply at a time until a 2-second budget is exhausted.
 *
 * Self-contained evaluation: material plus mobility and advancement, scored
 * from the searching player's perspective.
 */
export class IterativeDeepeningStrategy implements Strategy {
  readonly name = "Iterative Deepening";
  private readonly timeLimitMs = TIME_LIMIT_MS;
  private tt = new Map<string, TtEntry>();
  private deadline = 0;

  /** Material + mobility + advancement, from `forPlayer`'s perspective. */
  private evaluate(board: Board, forPlayer: Player): number {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const c = board.cells[i] as Cell;
      if (c === Cell.Empty) continue;
      const row = i >> 3;
      const king = c === Cell.RedKing || c === Cell.BlackKing;
      const owner: Player =
        c === Cell.RedMan || c === Cell.RedKing ? "red" : "black";
      let value = king ? 18 : 10;
      if (!king) value += owner === "red" ? 7 - row : row;
      score += owner === forPlayer ? value : -value;
    }
    // Mobility: a small bonus per available move.
    const mobility =
      generateMoves(board, forPlayer).length -
      generateMoves(board, opponent(forPlayer)).length;
    return score + mobility;
  }

  private search(
    board: Board,
    toMove: Player,
    rootPlayer: Player,
    depth: number,
    alpha: number,
    beta: number,
  ): number {
    if ((performance.now?.() ?? Date.now()) > this.deadline) throw new TimeUp();

    const key = board.key(toMove);
    const cached = this.tt.get(key);
    if (cached && cached.depth >= depth) {
      if (cached.flag === "exact") return cached.value;
      if (cached.flag === "lower") alpha = Math.max(alpha, cached.value);
      else if (cached.flag === "upper") beta = Math.min(beta, cached.value);
      if (alpha >= beta) return cached.value;
    }

    const moves = generateMoves(board, toMove);
    if (moves.length === 0) {
      return toMove === rootPlayer ? -WIN - depth : WIN + depth;
    }
    if (depth === 0) return this.evaluate(board, rootPlayer);

    const origAlpha = alpha;
    let value: number;

    if (toMove === rootPlayer) {
      value = -Infinity;
      for (const m of moves) {
        value = Math.max(
          value,
          this.search(applyMove(board, m), opponent(toMove), rootPlayer, depth - 1, alpha, beta),
        );
        alpha = Math.max(alpha, value);
        if (alpha >= beta) break;
      }
    } else {
      value = Infinity;
      for (const m of moves) {
        value = Math.min(
          value,
          this.search(applyMove(board, m), opponent(toMove), rootPlayer, depth - 1, alpha, beta),
        );
        beta = Math.min(beta, value);
        if (alpha >= beta) break;
      }
    }

    const flag: Flag =
      value <= origAlpha ? "upper" : value >= beta ? "lower" : "exact";
    this.tt.set(key, { depth, value, flag });
    return value;
  }

  chooseMove(board: Board, player: Player): Move {
    const moves = generateMoves(board, player);
    if (moves.length === 1) return moves[0];

    this.tt.clear();
    this.deadline = (performance.now?.() ?? Date.now()) + this.timeLimitMs;

    let best = moves[0];

    for (let depth = 1; depth <= MAX_DEPTH; depth++) {
      let localBest = best;
      let localScore = -Infinity;
      let completed = true;

      try {
        let alpha = -Infinity;
        // Search the previous best move first for better pruning.
        const ordered = [best, ...moves.filter((m) => m !== best)];
        for (const m of ordered) {
          const score = this.search(
            applyMove(board, m),
            opponent(player),
            player,
            depth - 1,
            alpha,
            Infinity,
          );
          if (score > localScore) {
            localScore = score;
            localBest = m;
          }
          alpha = Math.max(alpha, score);
        }
      } catch (e) {
        if (e instanceof TimeUp) completed = false;
        else throw e;
      }

      if (completed) {
        best = localBest;
        // A forced win/loss is found; no point searching deeper.
        if (Math.abs(localScore) >= WIN) break;
      } else {
        break;
      }
    }

    return best;
  }
}

export default IterativeDeepeningStrategy;
