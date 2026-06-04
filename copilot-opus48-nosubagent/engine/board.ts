import { Cell, Coord, Move, Player } from "./types";

/** Convert a (row, col) pair to a board index. */
export function toIdx(row: number, col: number): number {
  return row * 8 + col;
}

/** Convert a board index to a (row, col) pair. */
export function toCoord(idx: number): Coord {
  return { row: Math.floor(idx / 8), col: idx % 8 };
}

/** True when (row, col) is on the board. */
export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

/** True when a square is playable (dark square). */
export function isPlayable(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

export function isRed(cell: Cell): boolean {
  return cell === Cell.RedMan || cell === Cell.RedKing;
}

export function isBlack(cell: Cell): boolean {
  return cell === Cell.BlackMan || cell === Cell.BlackKing;
}

export function isKing(cell: Cell): boolean {
  return cell === Cell.RedKing || cell === Cell.BlackKing;
}

export function cellOwner(cell: Cell): Player | null {
  if (isRed(cell)) return "red";
  if (isBlack(cell)) return "black";
  return null;
}

export function opponent(player: Player): Player {
  return player === "red" ? "black" : "red";
}

/** Diagonal step directions [dRow, dCol]. */
const RED_MAN_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
];
const BLACK_MAN_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, -1],
  [1, 1],
];
const KING_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

/**
 * The 8x8 checkers board. Cells are stored in a flat `Int8Array` of length 64
 * using the {@link Cell} encoding. The class is intentionally small: rule
 * logic lives in the free functions below so it can be shared by the engine,
 * strategies, and UI.
 */
export class Board {
  readonly cells: Int8Array;

  constructor(cells?: Int8Array) {
    this.cells = cells ?? new Int8Array(64);
  }

  /** The standard checkers opening position. */
  static initial(): Board {
    const b = new Board();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (!isPlayable(row, col)) continue;
        if (row < 3) b.cells[toIdx(row, col)] = Cell.BlackMan;
        else if (row > 4) b.cells[toIdx(row, col)] = Cell.RedMan;
      }
    }
    return b;
  }

  /** Build a board from a 2-D character grid. Used in tests. */
  static fromGrid(grid: string[]): Board {
    const b = new Board();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const ch = grid[row]?.[col] ?? ".";
        switch (ch) {
          case "r":
            b.cells[toIdx(row, col)] = Cell.RedMan;
            break;
          case "R":
            b.cells[toIdx(row, col)] = Cell.RedKing;
            break;
          case "b":
            b.cells[toIdx(row, col)] = Cell.BlackMan;
            break;
          case "B":
            b.cells[toIdx(row, col)] = Cell.BlackKing;
            break;
          default:
            b.cells[toIdx(row, col)] = Cell.Empty;
        }
      }
    }
    return b;
  }

  get(row: number, col: number): Cell {
    return this.cells[toIdx(row, col)] as Cell;
  }

  getIdx(idx: number): Cell {
    return this.cells[idx] as Cell;
  }

  clone(): Board {
    return new Board(new Int8Array(this.cells));
  }

  /** A stable string key for transposition tables / repetition checks. */
  key(player: Player): string {
    return player[0] + this.cells.join("");
  }

  /** Count of pieces for a side; kings count via the predicate. */
  count(player: Player): number {
    let n = 0;
    for (let i = 0; i < 64; i++) {
      if (cellOwner(this.cells[i] as Cell) === player) n++;
    }
    return n;
  }
}

function manDirs(player: Player) {
  return player === "red" ? RED_MAN_DIRS : BLACK_MAN_DIRS;
}

function promotionRow(player: Player): number {
  return player === "red" ? 0 : 7;
}

/** Internal: collect all complete jump sequences starting from `idx`. */
function jumpSequences(
  board: Board,
  idx: number,
  cell: Cell,
  player: Player,
): Array<{ steps: number[]; captures: number[] }> {
  const { row, col } = toCoord(idx);
  const dirs = isKing(cell) ? KING_DIRS : manDirs(player);
  const results: Array<{ steps: number[]; captures: number[] }> = [];

  for (const [dr, dc] of dirs) {
    const midRow = row + dr;
    const midCol = col + dc;
    const landRow = row + dr * 2;
    const landCol = col + dc * 2;
    if (!inBounds(landRow, landCol)) continue;
    const midIdx = toIdx(midRow, midCol);
    const landIdx = toIdx(landRow, landCol);
    const midCell = board.getIdx(midIdx) as Cell;
    if (cellOwner(midCell) !== opponentOf(player)) continue;
    if (board.getIdx(landIdx) !== Cell.Empty) continue;

    // Make the jump on a scratch board.
    const next = board.clone();
    next.cells[idx] = Cell.Empty;
    next.cells[midIdx] = Cell.Empty;

    // Promotion: a man that reaches the back rank becomes a king and the
    // jump sequence ends (standard American rules).
    let landed = cell;
    let kingedNow = false;
    if (!isKing(cell) && landRow === promotionRow(player)) {
      landed = player === "red" ? Cell.RedKing : Cell.BlackKing;
      kingedNow = true;
    }
    next.cells[landIdx] = landed;

    const continuations = kingedNow
      ? []
      : jumpSequences(next, landIdx, landed, player);

    if (continuations.length === 0) {
      results.push({ steps: [landIdx], captures: [midIdx] });
    } else {
      for (const c of continuations) {
        results.push({
          steps: [landIdx, ...c.steps],
          captures: [midIdx, ...c.captures],
        });
      }
    }
  }

  return results;
}

function opponentOf(player: Player): Player {
  return player === "red" ? "black" : "red";
}

/**
 * Generate every legal move for `player`. Captures are mandatory: if any jump
 * exists, only jumps are returned.
 */
export function generateMoves(board: Board, player: Player): Move[] {
  const jumps: Move[] = [];
  const simple: Move[] = [];

  for (let idx = 0; idx < 64; idx++) {
    const cell = board.getIdx(idx) as Cell;
    if (cellOwner(cell) !== player) continue;

    const sequences = jumpSequences(board, idx, cell, player);
    if (sequences.length > 0) {
      for (const seq of sequences) {
        jumps.push({
          from: idx,
          to: seq.steps[seq.steps.length - 1],
          captures: seq.captures,
          path: seq.steps,
        });
      }
      continue;
    }

    const { row, col } = toCoord(idx);
    const dirs = isKing(cell) ? KING_DIRS : manDirs(player);
    for (const [dr, dc] of dirs) {
      const r = row + dr;
      const c = col + dc;
      if (!inBounds(r, c)) continue;
      const dest = toIdx(r, c);
      if (board.getIdx(dest) !== Cell.Empty) continue;
      simple.push({ from: idx, to: dest, captures: [], path: [dest] });
    }
  }

  return jumps.length > 0 ? jumps : simple;
}

/** Apply a move and return a new board (the input board is unchanged). */
export function applyMove(board: Board, move: Move): Board {
  const next = board.clone();
  const piece = next.getIdx(move.from) as Cell;
  next.cells[move.from] = Cell.Empty;
  for (const cap of move.captures) next.cells[cap] = Cell.Empty;

  let final = piece;
  const toRow = Math.floor(move.to / 8);
  if (piece === Cell.RedMan && toRow === 0) final = Cell.RedKing;
  else if (piece === Cell.BlackMan && toRow === 7) final = Cell.BlackKing;
  next.cells[move.to] = final;
  return next;
}

/** Two moves are equal if they share origin, destination and captures. */
export function movesEqual(a: Move, b: Move): boolean {
  if (a.from !== b.from || a.to !== b.to) return false;
  if (a.captures.length !== b.captures.length) return false;
  for (let i = 0; i < a.captures.length; i++) {
    if (a.captures[i] !== b.captures[i]) return false;
  }
  return true;
}

/** True when `player` has at least one legal move. */
export function hasMoves(board: Board, player: Player): boolean {
  return generateMoves(board, player).length > 0;
}
