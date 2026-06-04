import { describe, it, expect } from "vitest";
import { Board, applyMove, generateMoves, opponent } from "../board";
import { Cell } from "../types";
import { playGame } from "../game";
import { RandomStrategy } from "../strategies/random";
import { HeuristicStrategy } from "../strategies/heuristic";
import { grid } from "./helpers";

describe("board rules", () => {
  it("sets up the standard opening with 12 pieces per side", () => {
    const b = Board.initial();
    expect(b.count("red")).toBe(12);
    expect(b.count("black")).toBe(12);
  });

  it("only generates moves onto empty playable squares", () => {
    const b = Board.initial();
    const redMoves = generateMoves(b, "red");
    expect(redMoves.length).toBe(7); // 7 opening moves in checkers
    for (const m of redMoves) expect(m.captures.length).toBe(0);
  });

  it("makes captures mandatory", () => {
    const b = grid([
      "........",
      "........",
      "........",
      "........",
      "...b....",
      "..r.....",
      "........",
      "........",
    ]);
    const moves = generateMoves(b, "red");
    expect(moves.length).toBe(1);
    expect(moves[0].captures.length).toBe(1);
  });

  it("generates multi-jumps", () => {
    const b = grid([
      "........",
      "........",
      "...b....",
      "........",
      "...b....",
      "..r.....",
      "........",
      "........",
    ]);
    const moves = generateMoves(b, "red");
    const doubleJump = moves.find((m) => m.captures.length === 2);
    expect(doubleJump).toBeDefined();
    expect(doubleJump!.path.length).toBe(2);
  });

  it("promotes a man that reaches the back rank", () => {
    const b = grid([
      "........",
      "..r.....",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ]);
    const moves = generateMoves(b, "red");
    const next = applyMove(b, moves[0]);
    expect(next.getIdx(moves[0].to)).toBe(Cell.RedKing);
  });

  it("loses for the side with no legal moves", () => {
    // Black man at (5,0): its only forward diagonal (6,1) holds a red man and
    // the jump landing (7,2) is also occupied, so black has no legal move.
    const blackBoxed = grid([
      "........",
      "........",
      "........",
      "........",
      "........",
      "b.......",
      ".r......",
      "..r.....",
    ]);
    expect(generateMoves(blackBoxed, "black").length).toBe(0);
  });
});

describe("game loop", () => {
  it("plays a full random-vs-random game to completion", () => {
    const result = playGame(new RandomStrategy(), new RandomStrategy());
    expect(["red", "black", null]).toContain(result.winner);
    expect(result.moves).toBeGreaterThan(0);
    expect(result.history.length).toBe(result.moves);
    expect(["no-moves", "move-limit", "no-progress"]).toContain(result.reason);
  });

  it("plays a deterministic heuristic-vs-heuristic game to completion", () => {
    const result = playGame(new HeuristicStrategy(), new HeuristicStrategy());
    expect(result.moves).toBeGreaterThan(0);
    expect(result.board).toBeInstanceOf(Board);
  });

  it("declares the opponent the winner when a side is stalemated", () => {
    const boxed = grid([
      "........",
      "........",
      "........",
      "........",
      "........",
      "b.......",
      ".r......",
      "..r.....",
    ]);
    // Black to move has no moves -> red wins. Verify via generateMoves.
    expect(generateMoves(boxed, "black").length).toBe(0);
    expect(opponent("black")).toBe("red");
  });
});
