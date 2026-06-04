import { describe, it, expect } from "vitest";
import { Board } from "../board";
import { IterativeDeepeningStrategy } from "../strategies/iterativeDeepening";
import {
  endgamePosition,
  expectLegal,
  expectStrategyShape,
  forcedJumpPosition,
} from "./helpers";

describe("IterativeDeepeningStrategy", () => {
  const s = new IterativeDeepeningStrategy();

  it("implements the Strategy interface", () => {
    expectStrategyShape(s);
    expect(s.name).toBe("Iterative Deepening");
  });

  it("returns a legal move from the opening position", () => {
    const b = Board.initial();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
  }, 20000);

  it("respects forced jumps and returns quickly for a single legal move", () => {
    const b = forcedJumpPosition();
    const start = Date.now();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
    expect(move.captures.length).toBeGreaterThan(0);
    // Only one legal move exists, so it should not spend the full time budget.
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("handles a sparse endgame position", () => {
    const b = endgamePosition();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
  }, 20000);
});
