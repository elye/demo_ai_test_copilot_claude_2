# Checkers AI

Checkers (English draughts) built from scratch in TypeScript: a rules-complete
game engine, six AI strategies, a React + Vite web UI, a round-robin tournament
runner, and a full unit-test suite.

## Layout

```
engine/
  types.ts            Core types + the Strategy interface (the contract)
  board.ts            8x8 board, rules: moves, jumps, multi-jumps, kinging, mandatory capture
  game.ts             Game loop: play two strategies to completion
  tournament.ts       Round-robin tournament runner
  index.ts            Engine barrel export
  strategies/
    index.ts          Strategy registry (id / label / factory)
    random.ts         Random — uniform random legal move
    minimax.ts        Minimax — plain minimax, depth 4
    alpha-beta.ts     Alpha-Beta — minimax + alpha-beta pruning, depth 6
    mcts.ts           MCTS — UCT, 1000 simulations per move
    iterative-deepening.ts  Iterative deepening alpha-beta + transposition table, 2s/move
    heuristic.ts      Heuristic — weighted 1-ply evaluation
  tests/              One test file per strategy + an engine/full-game test
ui/
  main.tsx, App.tsx, styles.css   React + Vite front end
index.html            Vite entry (repo root)
```

Each strategy is **self-contained** — it imports only from the engine core
(`board`/`types`), never from another strategy file, and carries its own board
evaluation function appropriate to its approach.

## Rules implemented

- 8×8 board, pieces on dark squares only. Red starts at the bottom and moves up;
  Black starts at the top and moves down. Red moves first.
- Men move diagonally forward; kings move diagonally in all directions.
- Jumps capture an adjacent enemy with an empty square beyond; multi-jumps are
  chained into a single move. Capturing is **mandatory**.
- A man reaching the far row is promoted to king.
- Draw on a no-progress limit (no captures); game decided by material if a hard
  move cap is reached.

## Setup

```bash
npm install
```

## Commands (from the repo root)

| Command              | What it does                                            |
| -------------------- | ------------------------------------------------------- |
| `npm run dev`        | Start the Vite dev server for the web UI                |
| `npm test`           | Run the full unit-test suite (Vitest)                   |
| `npm run tournament` | Run the round-robin tournament                          |
| `npm run build`      | Type-check and build the UI for production              |
| `npm run typecheck`  | Type-check the whole project                            |

## Web UI

`npm run dev`, then open the printed URL. You get:

- A visual 8×8 board with **draggable** pieces (click-to-select also works).
- Selecting a piece **highlights its legal destinations**.
- **Dropdowns** to pick Player 1 (Red) and Player 2 (Black): any of the six
  strategies, or **Human**.
- **Play / Pause / Reset** controls; AI turns auto-advance on a timer.
- A **move-history** sidebar in standard notation, plus a turn/winner banner.

## Tournament

```bash
npm run tournament
```

Round-robin: every strategy plays every other strategy 10 times, alternating who
moves first. Prints per-pairing results and a final standings table with wins,
losses, draws, and win rate.

Because Iterative Deepening (2 s/move) and MCTS (1000 sims) are expensive, the
tournament defaults to **lighter, faster budgets** so it finishes in reasonable
time. Flags:

```bash
npm run tournament -- --games 10        # games per pairing (default 10)
npm run tournament -- --time 500        # iterative-deepening ms/move (default 300)
npm run tournament -- --sims 500        # MCTS simulations (default 300)
npm run tournament -- --minimax-depth 4 --ab-depth 6
npm run tournament -- --spec            # run every strategy at full headline settings (slow)
```

The standalone strategy defaults and the web UI always use the full headline
settings (2 s/move, 1000 sims, depth 4/6).

## Testing

Each strategy has a test file verifying it (a) returns a legal move, (b)
implements the `Strategy` interface, and (c) handles edge cases — forced jumps
and endgame positions. `engine/tests/game.test.ts` covers the rules and runs full
games to completion.

```bash
npm test
```
