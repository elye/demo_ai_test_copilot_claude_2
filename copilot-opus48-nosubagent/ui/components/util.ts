import { Cell, Move, Player } from "../../engine/types";
import { Board, isKing, cellOwner, toCoord } from "../../engine/board";

export const HUMAN = "Human";

export interface PieceInfo {
  player: Player;
  king: boolean;
}

/** Describe the piece on a square, or null if empty. */
export function pieceAt(board: Board, idx: number): PieceInfo | null {
  const cell = board.getIdx(idx) as Cell;
  const owner = cellOwner(cell);
  if (!owner) return null;
  return { player: owner, king: isKing(cell) };
}

/** Standard chess-style square name, e.g. index for row 5 col 2 -> "c3". */
export function squareName(idx: number): string {
  const { row, col } = toCoord(idx);
  const file = String.fromCharCode("a".charCodeAt(0) + col);
  const rank = 8 - row;
  return `${file}${rank}`;
}

/** Human-readable notation for a move, e.g. "c3-d4" or "c3xe5". */
export function moveNotation(move: Move): string {
  const sep = move.captures.length > 0 ? "x" : "-";
  const mids = move.path
    .slice(0, -1)
    .map(squareName)
    .join(sep);
  const head = squareName(move.from);
  const tail = squareName(move.to);
  return move.path.length > 1
    ? `${head}${sep}${mids}${sep}${tail}`
    : `${head}${sep}${tail}`;
}

export function playerLabel(player: Player): string {
  return player === "red" ? "Red" : "Black";
}
