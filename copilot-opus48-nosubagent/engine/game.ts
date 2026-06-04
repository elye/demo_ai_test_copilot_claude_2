import { applyMove, generateMoves, opponent } from "./board";
import { Board } from "./board";
import { GameReason, GameResult, Move, Player, Strategy } from "./types";

export interface PlayGameOptions {
  /** Hard cap on plies before declaring a draw. */
  maxMoves?: number;
  /**
   * Number of consecutive non-capture, non-king-promoting plies after which
   * the game is declared a draw (the "40-move rule", i.e. 40 per side).
   */
  noProgressLimit?: number;
  /** Optional callback fired after every applied move. */
  onMove?: (move: Move, board: Board, player: Player, ply: number) => void;
}

export interface GameRecord extends GameResult {
  /** The full move list, in order. */
  history: Move[];
  /** The final board position. */
  board: Board;
}

const DEFAULT_MAX_MOVES = 400;
const DEFAULT_NO_PROGRESS = 80;

/**
 * Play a single game between two strategies. `red` moves first.
 *
 * The loser is the side with no legal move on its turn. Games that hit the
 * move cap or the no-progress limit are draws.
 */
export function playGame(
  red: Strategy,
  black: Strategy,
  options: PlayGameOptions = {},
): GameRecord {
  const maxMoves = options.maxMoves ?? DEFAULT_MAX_MOVES;
  const noProgressLimit = options.noProgressLimit ?? DEFAULT_NO_PROGRESS;

  let board = Board.initial();
  let current: Player = "red";
  const history: Move[] = [];
  let noProgress = 0;

  while (true) {
    const legal = generateMoves(board, current);
    if (legal.length === 0) {
      return finish(opponent(current), "no-moves", history, board);
    }

    const strategy = current === "red" ? red : black;
    const chosen = strategy.chooseMove(board, current);
    const move = reconcile(chosen, legal);

    const beforeKings = countKings(board);
    board = applyMove(board, move);
    history.push(move);
    options.onMove?.(move, board, current, history.length);

    const promoted = countKings(board) > beforeKings;
    if (move.captures.length > 0 || promoted) noProgress = 0;
    else noProgress++;

    if (noProgress >= noProgressLimit) {
      return finish(null, "no-progress", history, board);
    }
    if (history.length >= maxMoves) {
      return finish(null, "move-limit", history, board);
    }

    current = opponent(current);
  }
}

function finish(
  winner: Player | null,
  reason: GameReason,
  history: Move[],
  board: Board,
): GameRecord {
  return { winner, reason, moves: history.length, history, board };
}

/**
 * Guard against a misbehaving strategy: ensure the returned move is actually
 * one of the legal moves. If not, fall back to the first legal move so the
 * game can always make progress.
 */
function reconcile(chosen: Move, legal: Move[]): Move {
  for (const m of legal) {
    if (m.from === chosen.from && m.to === chosen.to) return m;
  }
  return legal[0];
}

function countKings(board: Board): number {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const c = board.cells[i];
    if (c === 2 || c === 4) n++;
  }
  return n;
}
