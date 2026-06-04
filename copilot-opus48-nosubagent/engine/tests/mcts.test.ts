import { describe, it, expect } from "vitest";
import { Board } from "../board";
import { MctsStrategy } from "../strategies/mcts";
import {
  endgamePosition,
  expectLegal,
  expectStrategyShape,
  forcedJumpPosition,
} from "./helpers";

describe("MctsStrategy", () => {
  const s = new MctsStrategy();

  it("implements the Strategy interface", () => {
    expectStrategyShape(s);
    expect(s.name).toBe("MCTS");
  });

  it("returns a legal move from the opening position", () => {
    const b = Board.initial();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
  }, 20000);

  it("respects forced jumps", () => {
    const b = forcedJumpPosition();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
    expect(move.captures.length).toBeGreaterThan(0);
  }, 20000);

  it("handles a sparse endgame position", () => {
    const b = endgamePosition();
    const move = s.chooseMove(b, "red");
    expectLegal(b, "red", move);
  }, 20000);
});
