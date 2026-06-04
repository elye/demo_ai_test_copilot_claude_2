import { describe, it, expect } from "vitest";
import { Board } from "../board";
import { HeuristicStrategy } from "../strategies/heuristic";
import {
  endgamePosition,
  expectLegal,
  expectStrategyShape,
  forcedJumpPosition,
} from "./helpers";

describe("HeuristicStrategy", () => {
  const s = new HeuristicStrategy();

  it("implements the Strategy interface", () => {
    expectStrategyShape(s);
    expect(s.name).toBe("Heuristic");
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

  it("captures a free piece because it improves piece count", () => {
    const b = forcedJumpPosition();
    const move = s.chooseMove(b, "red");
    expect(move.captures.length).toBe(1);
  });
});
