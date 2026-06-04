# Checkers AI Code Generation Initiative
## Client & Model Cost-Benefit Comparison

This repository is a comparative benchmark study analyzing the performance, cost, and efficiency of different AI code generation clients (**Copilot** vs. **Claude Code**), different LLM models, the use of subagents vs. single-agent generation, and custom APIs. 

The test task across all configurations was to generate a complete checkers game with a rules-complete engine, six AI strategies, a round-robin tournament runner, and a unit test suite in TypeScript, with a React + Vite web user interface.

---

## 📊 Comparison Table

Below is the comparative matrix of the 8 different configurations tested for this checkers implementation:

| Project Directory | Client / Interface | LLM Model | Subagents Used? | Total Cost / Token Efficiency | Code Generation Status | Key Observations & Performance Metrics |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `copilot-sonnet46` | **Copilot Direct** | Claude 3.5 Sonnet (v4.6) | Yes | **Excellent (High)** | **Success** | Highly cost-effective; significantly cheaper than Opus. **Best overall value.** |
| `copilot-custom-sonnet46` | **Copilot Custom API** | Claude 3.5 Sonnet (v4.6) | Yes | **Good** | **Success** | Preferred over Claude Code. Good balance of API control and cost. |
| `claudecode-opus48` | **Claude Code** | Claude 3.0/3.5 Opus (v4.8) | Yes | **Low** | **Success** | Expensive setup. Claude Code client ranked behind Copilot in preference. |
| `copilot-opus48` | **Copilot Direct** | Claude 3.0/3.5 Opus (v4.8) | Yes | **Very Low** | **Success** | Premium model pricing and subagent runs resulted in high overall costs. |
| `copilot-opus48-nosubagent` | **Copilot Direct** | Claude 3.0/3.5 Opus (v4.8) | No | **Medium** | **Success** | Substantially cheaper than the subagent version (`copilot-opus48` / `copilot-opus47`). |
| `copilot-opus46` | **Copilot Direct** | Claude 3.0/3.5 Opus (v4.6) | Yes | **Low** | **Success** | Older Opus model. Cheaper than running Opus 4.8, but still costly. |
| `copilot-gemini35flash` | **Copilot Direct** | Gemini 3.5 Flash | Yes | **Poor (Inefficient)** | **Success** | Low per-token cost, but generated excessive tokens, offsetting cheap rates. |
| `copilot-haiku45` | **Copilot Direct** | Claude 3.5 Haiku (v4.5) | Yes | **N/A** | **Failed** | Cheapest model but failed to produce a working game ("did not work"). |

---

## 💡 Key Conclusions

Based on the benchmark results, the following guidelines and preferences have been established:

1. **Use the Right Model**
   * **Not the most expensive one:** Running premium models is costly; Claude 3.5 Sonnet is significantly cheaper and more cost-effective than Claude 3/3.5 Opus.
   * **Not the cheapest one:** Budget models like Claude 3.5 Haiku (v4.5) fail to generate functional, working code for complex multi-file tasks.
   * **Not necessarily the latest model:** The latest versions can be costlier without a proportional improvement in capability (e.g., Opus 4.8 vs. 4.6).

2. **Client Interface Preferences**
   Our findings rank the client/interface combinations in the following order of preference:
   1. **Copilot Direct + AI Model** *(Best performance & efficiency)*
   2. **Copilot Custom API + AI Model**
   3. **Claude Code + AI Model**

3. **Subagent Usage Considerations**
   * **Avoid subagents if context window is not a concern.** Single-agent workflows save substantial overhead costs.
   * *Evidence:* Running Opus 4.8 *without* subagents (`copilot-opus48-nosubagent`) was cheaper than running Opus 4.7 *with* subagents.

4. **Cheaper Models $\neq$ Cheaper Total Cost**
   * Low per-token costs can be deceptive. Cheaper models may require a higher number of turns, retries, or verbose reasoning steps, leading to much higher total token usage.
   * *Example:* Gemini 3.5 Flash is cheap per-token but used significantly more tokens overall, resulting in a higher total cost than expected.

---

## ⚠️ Disclaimer

> [!NOTE]
> This is just one point of data. As AI systems are non-deterministic, these outcomes are not a definitive or universal conclusion. Nonetheless, it represents a valuable data point for consideration when choosing models and tooling configurations.

---

## 📋 The Implementation Prompt (with Subagents)

The following prompt was used for the subagent-enabled runs:

```text
Use subagents to develop the 6 AI strategies in parallel. The main agent should build the game engine, define the Strategy interface, create the UI, and set up the tournament runner. Delegate each individual strategy implementation and its unit tests to a separate subagent. Each subagent should create its files directly and respond only with a confirmation when done — do not return the full source code.

Create a checkers game from scratch with a web UI and 6 AI strategies.

**Game Engine (`/engine`):**

- Checkers board representation (8×8) with standard rules: moves, jumps, multi-jumps, kinging
- A Strategy interface that all AI strategies must implement
- Game loop that takes two strategies and plays them against each other

**6 AI Strategies** (each in its own file under `/engine/strategies/`):

1. **Random** — picks a random legal move
2. **Minimax** — standard minimax, depth 4
3. **Alpha-Beta Pruning** — minimax with alpha-beta, depth 6
4. **Monte Carlo Tree Search (MCTS)** — 1000 simulations per move
5. **Iterative Deepening** — alpha-beta with iterative deepening and a transposition table, time-limited to 2 seconds per move
6. **Heuristic Evaluator** — weighted evaluation function considering piece count, kings, board control, and piece advancement

Each strategy file should include a board evaluation function appropriate to its approach. Strategies must be self-contained — no shared utils between strategies.

**Unit Tests (`/engine/tests/`):**

- One test file per strategy verifying: it returns a legal move, it implements the Strategy interface, and it handles edge cases (forced jumps, endgame positions)
- A test for the game engine verifying a full game runs to completion

**Web UI (`/ui` — React + Vite):**

- Visual 8×8 board with draggable pieces
- Dropdown selectors to pick a strategy for Player 1 and Player 2
- Play/Pause/Reset controls
- Move history sidebar
- Highlight legal moves on piece selection

**Tournament Mode (`/engine/tournament.ts`):**

- Round-robin: every strategy plays every other strategy 10 times (alternating who goes first)
- Output a results table with wins, losses, draws, and win rate for each strategy
- Runnable via `npm run tournament` from the root

Use TypeScript throughout. Include a root `package.json` with scripts for: `dev` (run UI), `test` (run all tests), and `tournament` (run round-robin).
```
