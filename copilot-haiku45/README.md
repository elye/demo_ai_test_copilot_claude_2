# ♟ Checkers Game with 6 AI Strategies

A full-stack checkers game featuring a React + Vite web UI and 6 distinct AI strategies competing in a round-robin tournament.

## 🎮 Features

- **8×8 Checkers Board** with standard rules (moves, jumps, multi-jumps, kinging)
- **6 AI Strategies**:
  1. **Random** - Picks a random legal move
  2. **Minimax** - Standard minimax with depth 4
  3. **Alpha-Beta Pruning** - Minimax with alpha-beta pruning, depth 6
  4. **Monte Carlo Tree Search** - 1000 simulations per move
  5. **Iterative Deepening** - Alpha-beta with transposition table, 2-second time limit
  6. **Heuristic Evaluator** - Weighted evaluation function for greedy move selection

- **Web UI** (React + Vite)
  - Visual 8×8 board with draggable piece interactions
  - Strategy selector dropdowns for both players
  - Play/Pause/Reset controls
  - Move history sidebar
  - Legal move highlighting

- **Tournament Mode**
  - Round-robin tournament: each strategy plays every other 10 times
  - Win/loss/draw tracking
  - Win rate statistics
  - Runnable via `npm run tournament`

- **Comprehensive Tests**
  - Unit tests for each strategy (legality, interface compliance, edge cases)
  - Game engine tests
  - All strategies self-contained (no shared utilities)

## 📦 Project Structure

```
.
├── engine/
│   ├── types.ts                    # Core types and interfaces
│   ├── board.ts                    # Board logic and move validation
│   ├── game-engine.ts              # Game loop
│   ├── tournament.ts               # Round-robin tournament runner
│   ├── strategies/
│   │   ├── random.ts
│   │   ├── minimax.ts
│   │   ├── alpha-beta.ts
│   │   ├── mcts.ts
│   │   ├── iterative-deepening.ts
│   │   └── heuristic.ts
│   ├── tests/
│   │   ├── test-utils.ts           # Shared test utilities
│   │   ├── game.test.ts
│   │   ├── random.test.ts
│   │   ├── minimax.test.ts
│   │   ├── alpha-beta.test.ts
│   │   ├── mcts.test.ts
│   │   ├── iterative-deepening.test.ts
│   │   └── heuristic.test.ts
│   ├── package.json
│   └── tsconfig.json
│
├── ui/
│   ├── src/
│   │   ├── App.tsx                 # Main app component
│   │   ├── main.tsx                # Entry point
│   │   ├── components/
│   │   │   ├── BoardDisplay.tsx
│   │   │   ├── ControlPanel.tsx
│   │   │   └── MoveHistory.tsx
│   │   └── styles/
│   │       ├── app.css
│   │       ├── board.css
│   │       ├── controls.css
│   │       └── history.css
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── package.json                    # Root package with workspaces
├── vitest.config.ts               # Test configuration
└── README.md
```

## 🚀 Quick Start

### Installation

```bash
npm install
```

This installs dependencies for all workspaces (engine and ui).

### Development - Run the Web UI

```bash
npm run dev
```

Opens the game at `http://localhost:5173` with hot-reload enabled.

### Testing - Run All Tests

```bash
npm test
```

Runs unit tests for all strategies and the game engine using Vitest.

### Tournament - Run Round-Robin

```bash
npm run tournament
```

Runs a complete round-robin tournament where each of the 6 strategies plays every other strategy 10 times (each direction). Outputs a results table with win rates.

Example output:
```
🎮 Checkers Tournament - Round Robin
6 strategies, 10 games per matchup

📊 TOURNAMENT RESULTS

Strategy                       | Wins   | Losses  | Draws  | Win Rate
================================================================================
Alpha-Beta (depth 6)           | 45     | 15      | 10     | 75.0%
Iterative Deepening (2s)       | 42     | 18      | 10     | 70.0%
Heuristic Evaluator            | 38     | 22      | 10     | 63.3%
MCTS (1000 sims)               | 35     | 25      | 10     | 58.3%
Minimax (depth 4)              | 30     | 30      | 10     | 50.0%
Random                         | 10     | 50      | 10     | 16.7%

Winner: 🏆 Alpha-Beta (depth 6)
```

## 🎯 Game Rules

Standard checkers rules are implemented:

- **Regular moves**: Move diagonally forward to an adjacent empty dark square
- **Jumps**: Jump over an opponent's piece to an empty dark square, capturing the piece
- **Multi-jumps**: After a jump, if additional jumps are available, they must be taken
- **Kinging**: When a pawn reaches the opposite end of the board, it becomes a king
- **Kings**: Move and capture diagonally in any direction
- **Forced jumps**: If a jump is available, it must be taken (enforced by legal move generation)
- **Win conditions**: First player to lose all pieces or have no legal moves loses; if neither player can capture, it's a draw

## 🤖 AI Strategy Implementations

### Random
Selects uniformly at random from all legal moves. Baseline strategy for comparison.

### Minimax (Depth 4)
Classic minimax algorithm that explores the game tree to depth 4. Evaluates positions using:
- Piece count difference
- King count bonuses
- Board centralization
- Advancement score

### Alpha-Beta Pruning (Depth 6)
Minimax enhanced with alpha-beta cutoff pruning for efficiency. Searches deeper (depth 6) than standard minimax by eliminating unpromising branches.

### Monte Carlo Tree Search (1000 Simulations)
Statistical approach that:
1. Evaluates each legal move by simulating many complete games
2. Counts win/loss/draw outcomes
3. Selects the move with the best win rate
4. Uses random playouts from each candidate move

### Iterative Deepening (Time-Limited to 2 Seconds)
Time-aware search that:
1. Searches incrementally: depth 1, then 2, then 3, etc.
2. Maintains a transposition table to cache previously evaluated positions
3. Uses alpha-beta pruning within each iteration
4. Returns the best move found when 2 seconds elapse

### Heuristic Evaluator
Greedy strategy that scores all legal moves using a weighted heuristic:
- Captures: +10 points per captured piece
- King creation: +8 points
- Pawn advancement: +0.5 points per row moved
- Board evaluation: piece count, kings, centralization, advancement

## 🛠️ Development

### TypeScript Compilation

All source code is written in TypeScript. Type checking is enabled with `--strict`.

### Project Structure Notes

- **Workspaces**: Uses npm workspaces for monorepo structure
- **Strategy Interface**: All strategies implement the `Strategy` interface (`engine/types.ts`)
- **Self-contained Strategies**: Each strategy is completely independent; no shared utilities between them
- **Board Logic**: Centralized in `Board` class for consistent move validation and game state management

### Adding New Features

To add a new strategy:
1. Create a new file in `engine/strategies/`
2. Implement the `Strategy` interface
3. Add unit tests in `engine/tests/`
4. Export from `engine/index.ts`
5. Update `ui/src/App.tsx` to include the new strategy
6. Update `engine/tournament.ts` imports

## 🧪 Testing

The project uses Vitest for testing. Test files follow the pattern `*.test.ts`.

**Strategy Test Coverage**:
- Legal move validation
- Strategy interface compliance
- Forced jump handling
- Endgame position handling

**Engine Test Coverage**:
- Full game execution
- Move validation
- Winner detection

Run tests with:
```bash
npm test                 # Run all tests
npm test -- --ui       # Run with UI dashboard
npm test -- --watch    # Run in watch mode
```

## 📊 Performance Characteristics

Approximate thinking time per move (on modern hardware):

| Strategy | Time per Move | Branching Factor |
|----------|---------------|------------------|
| Random | <1ms | 1 |
| Minimax | 10-50ms | 4 |
| Alpha-Beta | 5-20ms | 4-6 |
| MCTS | 100-500ms | 1000 |
| Iterative Deepening | ~2000ms | 6+ (adaptive) |
| Heuristic | <1ms | 1 |

## 🎨 UI Design

The web UI features:
- **Responsive Design**: Works on desktop and tablet
- **Gradient Theme**: Purple/blue gradient background
- **Piece Visualization**: Color-coded (red for Player 1, teal for Player 2)
- **Interactive Board**: Click to select, click destination to move
- **Legal Move Highlighting**: Blue highlights show possible destinations
- **Move History**: Sidebar tracks all moves in notation format
- **Real-time Game State**: Updates as strategies make moves

## 📝 License

This is a demonstration project for AI strategy development and comparison.

## 🐛 Known Limitations

- Game is limited to 500 moves max (prevents infinite loops)
- Tournament mode doesn't support custom time limits per strategy
- UI doesn't support human vs AI play (strategies only)
- No network multiplayer support

## 🚀 Future Enhancements

Possible extensions:
- Human player support with manual move input
- Custom evaluation functions per strategy
- Strategy parameter tuning interface
- Opening book for faster game starts
- Endgame tables for known winning positions
- Network play between different browsers
- Move animation and visual effects
- ELO rating system for tournament results
