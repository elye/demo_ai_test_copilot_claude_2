import { describe, it, expect } from "vitest";
import { Board } from "../board";
import { MinimaxStrategy } from "../strategies/minimax";
import {
  endgamePosition,
  expectLegal,
  expectStrategyShape,
  forcedJumpPosition,
} from "./helpers";

describe("MinimaxStrategy", () => {
  const s = new MinimaxStrategy();

  it("implements the Strategy interface", () => {
    expectStrategyShape(s);
    expect(s.name).toBe("Minimax");
  });

  it("returns a legal move from the opening position", () => {
    const b = Board.initial();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
  });

  it("respects forced jumps", () => {
    const b = forcedJumpPosition();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
    expect(move.captures.length).toBeGreaterThan(0);
  });

  it("handles a sparse endgame position", () => {
    const b = endgamePosition();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
  });

  it("prefers a move that wins material when one is available", () => {
    // Red can capture a black man for free; minimax should take it.
    const b = forcedJumpPosition();
    const move = s.chooseMove(b, "red");
    expect(move.captures.length).toBe(1);
  });
});
