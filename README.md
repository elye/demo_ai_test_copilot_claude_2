# Checkers AI Code Generation Initiative
## Client & Model Cost-Benefit Comparison

This repository is a comparative benchmark study analyzing the performance, cost, and efficiency of different AI code generation clients (**Copilot** vs. **Claude Code**), different LLM models, the use of subagents vs. single-agent generation, and custom APIs. 

Related write-up:

- https://medium.com/tech-ai-chat/claude-gemini-and-gpt-models-which-one-is-most-worth-it-02f02b8aad19?sk=ca7f7168525ee5016176d6cce93c413b

Previous benchmark article:

- https://medium.com/tech-ai-chat/claude-code-cli-vs-vs-code-copilot-revisited-which-one-really-costs-more-now-5e808a1e5daa?sk=a321b0c6c8a1917c5e51aa43dc094cdc

The test task across all configurations was to generate a complete checkers game with a rules-complete engine, six AI strategies, a round-robin tournament runner, and a unit test suite in TypeScript, with a React + Vite web user interface.

---

## 📊 Previous Comparison Results (From Earlier Article)

The following table is preserved from the previous benchmark iteration:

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

## 📊 Latest No-Subagent Comparison (Same Prompt)

This latest run compares outcomes on the same prompt without subagents. Based on observed cost and context token usage, GPT-5.5 variants delivered the strongest cost-effectiveness.

| Model / Variant | Context Tokens Seen | Cost (USD) | Relative Result |
| :--- | ---: | ---: | :--- |
| Gemini 3.5 Flash | 63k (after compact) | $5.33 | Highest cost in this batch |
| Claude Opus 4.8 | 90.5k | $4.32 | Expensive despite quality |
| Claude Sonnet 4.6 | 57.7k | $2.63 | Better than Opus, but behind GPT-5.5 |
| GPT-5.5 | 48.3k | $1.83 | More cost-effective baseline winner |
| GPT-5.5 + Caveman | 49.9k | $1.72 | Better than plain GPT-5.5 |
| GPT-5.5 + Caveman Wenyan | 47.2k | $1.43 | Strong improvement |
| GPT-5.5 + Caveman Wenyan Reasoning | 46.2k | $1.16 | Best cost/result trade-off in this batch |

---

## 💡 Key Conclusions

Based on the latest benchmark results:

1. **GPT-5.5 is the winner for this prompt setup (no subagents).**
   The plain GPT-5.5 run already beats Gemini 3.5 Flash, Claude Opus 4.8, and Claude Sonnet 4.6 on total cost.

2. **Caveman variants improve GPT-5.5 further.**
   `GPT-5.5 + Caveman`, `GPT-5.5 + Caveman Wenyan`, and `GPT-5.5 + Caveman Wenyan Reasoning` progressively reduced cost and token usage in this dataset.

3. **Best observed variant in this batch:**
   `GPT-5.5 + Caveman Wenyan Reasoning` with 46.2k context tokens seen and $1.16 total cost.

4. **Single-agent (no subagent) runs remain cost-friendly for this workload.**
   For this style of multi-file generation task, avoiding subagent overhead continues to be a practical optimization.

## 🪓 Caveman Skill Usage

Caveman skill reference:

- https://github.com/JuliusBrussee/caveman/blob/main/skills/caveman/SKILL.md

Command patterns used:

1. `/cavemant <prompt>`
2. `/cavement wenyan-ultra <prompt>`
3. `/cavemant wenyan-ultra Use 文言文 in your reasoning too. <prompt>`

---

## ⚠️ Disclaimer

> [!NOTE]
> This is just one point of data. As AI systems are non-deterministic, these outcomes are not a definitive or universal conclusion. Nonetheless, it represents a valuable data point for consideration when choosing models and tooling configurations.

Additional context and narrative are available in the companion article above.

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
