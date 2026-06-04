import { expect } from "vitest";
import { Board, generateMoves } from "../board";
import { Move, Player, Strategy } from "../types";

/** Build a Board from 8 row strings (r/R/b/B/.). */
export function grid(rows: string[]): Board {
  return Board.fromGrid(rows);
}

/** Assert that `move` is one of the legal moves for `player` on `board`. */
export function expectLegal(board: Board, player: Player, move: Move): void {
  const legal = generateMoves(board, player);
  const match = legal.find((m) => m.from === move.from && m.to === move.to);
  expect(
    match,
    `move ${move.from}->${move.to} is not legal; legal: ${legal
      .map((m) => `${m.from}->${m.to}`)
      .join(", ")}`,
  ).toBeDefined();
}

/** Assert a value satisfies the Strategy interface shape. */
export function expectStrategyShape(s: Strategy): void {
  expect(typeof s.name).toBe("string");
  expect(s.name.length).toBeGreaterThan(0);
  expect(typeof s.chooseMove).toBe("function");
}

/**
 * A position where red is forced to capture: red man at (5,2) can jump the
 * black man at (4,3) landing on (3,4). The only legal red moves are jumps.
 */
export function forcedJumpPosition(): Board {
  return grid([
    "........",
    "........",
    "........",
    "........",
    "...b....",
    "..r.....",
    "........",
    "........",
  ]);
}

/** A sparse endgame: a red king and man versus a lone black man. */
export function endgamePosition(): Board {
  return grid([
    "........",
    "..b.....",
    "........",
    "....R...",
    "........",
    "..r.....",
    "........",
    "........",
  ]);
}
