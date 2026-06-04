// Iterative-deepening alpha-beta strategy with a transposition table.
//
// Self-contained: imports only from the engine core (board + types). Does NOT
// import from any other file under engine/strategies/.
//
// Approach:
//  - chooseMove runs alpha-beta at depth 1, 2, 3, ... reusing the best move from
//    the last FULLY COMPLETED depth. It stops when the wall-clock time budget is
//    exhausted or maxDepth is reached. The clock is checked inside the search and
//    an in-progress depth is aborted (its partial result discarded).
//  - A transposition table (Map) caches { depth, value, flag, bestMove } keyed by
//    a string hash of board + turn. Entries are used to short-circuit re-search
//    (when stored at sufficient depth) and to order the previously-best move first.
//  - Move ordering tries the TT best move first, then captures, then the rest, to
//    maximize alpha-beta cut-offs.

import { Color, Coord, GameState, Move, Strategy } from '../types';
import { applyMove, getLegalMoves } from '../board';

const MAN_VALUE = 100;
const KING_VALUE = 175;
const WIN_SCORE = 1_000_000;

// Cap on transposition-table entries. The TT persists across every move of a
// game (one instance per game), so without a bound it grows without limit and
// exhausts the heap over a long match. When the cap is exceeded we clear it —
// a simple, allocation-cheap eviction that keeps memory bounded while still
// letting the table fill up and help within and across nearby moves.
const MAX_TT_ENTRIES = 500_000;

type TTFlag = 'exact' | 'lower' | 'upper';

interface TTEntry {
  depth: number;
  value: number;
  flag: TTFlag;
  bestMove?: Move;
}

/** Thrown internally to unwind the search stack when the time budget is hit. */
class TimeoutError extends Error {}

export class IterativeDeepeningStrategy implements Strategy {
  readonly name = 'Iterative Deepening';

  private readonly timeLimitMs: number;
  private readonly maxDepth: number;

  /** Transposition table. Exposed read-only so tests can assert it is populated. */
  readonly tt: Map<string, TTEntry> = new Map();

  private deadline = 0;

  constructor(timeLimitMs = 2000, maxDepth = 20) {
    this.timeLimitMs = timeLimitMs;
    this.maxDepth = maxDepth;
  }

  /** Test/inspection helper: number of stored transposition-table entries. */
  getTranspositionTableSize(): number {
    return this.tt.size;
  }

  /**
   * Static evaluation from the perspective of `color`. Positive favors `color`.
   * Material (kings weighted) plus a small positional term that rewards advancing
   * men and central kings. Terminal nodes (no legal moves for side to move) return
   * a large +/- value, adjusted slightly so faster wins / slower losses are
   * preferred.
   */
  evaluate(state: GameState, color: Color): number {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      // Side to move has no moves and therefore loses.
      return state.turn === color ? -WIN_SCORE : WIN_SCORE;
    }

    let score = 0;
    const board = state.board;
    const size = board.length;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = board[r][c];
        if (!cell) continue;
        let value = cell.kind === 'king' ? KING_VALUE : MAN_VALUE;

        // Small positional term.
        if (cell.kind === 'man') {
          // Reward advancement toward the promotion row.
          // Red moves up (toward row 0); black moves down (toward last row).
          const advance = cell.color === 'red' ? size - 1 - r : r;
          value += advance; // up to ~7 points, well below a man's value.
        } else {
          // Reward centralization for kings.
          const centerDist = Math.abs(r - (size - 1) / 2) + Math.abs(c - (size - 1) / 2);
          value += Math.max(0, 6 - centerDist);
        }

        score += cell.color === color ? value : -value;
      }
    }
    return score;
  }

  chooseMove(state: GameState): Move {
    const color = state.turn;
    const rootMoves = getLegalMoves(state);
    if (rootMoves.length === 0) {
      throw new Error('IterativeDeepeningStrategy.chooseMove: no legal moves available');
    }

    this.deadline = Date.now() + this.timeLimitMs;

    // Best move from the last fully-completed depth. Seed with the first legal
    // move so we always have a legal fallback even if depth 1 is interrupted.
    let bestMove: Move = rootMoves[0];

    for (let depth = 1; depth <= this.maxDepth; depth++) {
      try {
        const result = this.searchRoot(state, depth, color, bestMove);
        // Depth completed without timing out: commit its best move.
        bestMove = result;
      } catch (err) {
        if (err instanceof TimeoutError) {
          // Abort this depth; keep best move from previous completed depth.
          break;
        }
        throw err;
      }

      // If we are out of time after completing a depth, stop before starting the next.
      if (Date.now() >= this.deadline) break;
    }

    return bestMove;
  }

  /**
   * Root alpha-beta for a single iteration. Orders the previous-best move first,
   * then captures, then everything else. Returns the best move for `color`.
   */
  private searchRoot(
    state: GameState,
    depth: number,
    color: Color,
    previousBest: Move,
  ): Move {
    const moves = this.orderMoves(getLegalMoves(state), previousBest);

    let bestMove = moves[0];
    let bestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (const move of moves) {
      const next = applyMove(state, move);
      const score = -this.alphaBeta(next, depth - 1, -beta, -alpha, color);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (score > alpha) alpha = score;
    }

    // Record the root result in the TT.
    this.storeTT(state, depth, bestScore, 'exact', bestMove);
    return bestMove;
  }

  /**
   * Negamax alpha-beta. Returns the value from the perspective of the side to
   * move in `state`. `color` is the root maximizer (used only by evaluate, which
   * we negate appropriately).
   */
  private alphaBeta(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    color: Color,
  ): number {
    // Periodically check the clock; abort the whole search if out of time.
    if (Date.now() >= this.deadline) throw new TimeoutError();

    const alphaOrig = alpha;
    const key = this.hash(state);

    const entry = this.tt.get(key);
    let ttMove: Move | undefined;
    if (entry) {
      ttMove = entry.bestMove;
      if (entry.depth >= depth) {
        if (entry.flag === 'exact') return entry.value;
        if (entry.flag === 'lower' && entry.value > alpha) alpha = entry.value;
        else if (entry.flag === 'upper' && entry.value < beta) beta = entry.value;
        if (alpha >= beta) return entry.value;
      }
    }

    const moves = getLegalMoves(state);

    if (moves.length === 0) {
      // Side to move loses. evaluate returns from `color`'s perspective; convert
      // to the current side-to-move perspective for negamax.
      const v = this.evaluate(state, color);
      return state.turn === color ? v : -v;
    }

    if (depth <= 0) {
      const v = this.evaluate(state, color);
      return state.turn === color ? v : -v;
    }

    const ordered = this.orderMoves(moves, ttMove);

    let best = -Infinity;
    let bestMove: Move = ordered[0];
    for (const move of ordered) {
      const next = applyMove(state, move);
      const score = -this.alphaBeta(next, depth - 1, -beta, -alpha, color);
      if (score > best) {
        best = score;
        bestMove = move;
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) break; // cut-off
    }

    let flag: TTFlag;
    if (best <= alphaOrig) flag = 'upper';
    else if (best >= beta) flag = 'lower';
    else flag = 'exact';
    this.storeTT(state, depth, best, flag, bestMove);

    return best;
  }

  private storeTT(
    state: GameState,
    depth: number,
    value: number,
    flag: TTFlag,
    bestMove?: Move,
  ): void {
    const key = this.hash(state);
    const existing = this.tt.get(key);
    // Prefer deeper entries; otherwise overwrite.
    if (!existing || existing.depth <= depth) {
      // Bound memory: clear the table if it has grown past the cap.
      if (!existing && this.tt.size >= MAX_TT_ENTRIES) {
        this.tt.clear();
      }
      this.tt.set(key, { depth, value, flag, bestMove });
    }
  }

  /** TT move first, then captures (most captures first), then the rest. */
  private orderMoves(moves: Move[], preferred?: Move): Move[] {
    const scored = moves.map((m, i) => {
      let priority = 0;
      if (preferred && sameMove(m, preferred)) priority = 1_000_000;
      else priority = m.captures.length * 10;
      return { m, priority, i };
    });
    scored.sort((a, b) => b.priority - a.priority || a.i - b.i);
    return scored.map((s) => s.m);
  }

  /**
   * String hash of board + turn. Encodes every cell as a single character and
   * appends the side to move. Distinct positions produce distinct strings, which
   * is sufficient for an exact (collision-free within a search) transposition key.
   */
  private hash(state: GameState): string {
    const board = state.board;
    const size = board.length;
    let s = state.turn === 'red' ? 'r' : 'b';
    s += '|';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = board[r][c];
        if (!cell) {
          s += '.';
        } else if (cell.color === 'red') {
          s += cell.kind === 'king' ? 'R' : 'r';
        } else {
          s += cell.kind === 'king' ? 'B' : 'b';
        }
      }
    }
    return s;
  }
}

function sameMove(a: Move, b: Move): boolean {
  return (
    coordEq(a.from, b.from) &&
    coordEq(a.to, b.to) &&
    a.captures.length === b.captures.length
  );
}

function coordEq(a: Coord, b: Coord): boolean {
  return a[0] === b[0] && a[1] === b[1];
}
