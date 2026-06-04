import { CheckersGameEngine } from './engine';
import { RandomStrategy } from './strategies/random';
import { MinimaxStrategy } from './strategies/minimax';
import { AlphaBetaStrategy } from './strategies/alphabeta';
import { MCTSStrategy } from './strategies/mcts';
import { IterativeDeepeningStrategy } from './strategies/iterative';
import { HeuristicEvaluatorStrategy } from './strategies/heuristic';
import { Strategy } from './strategy';

interface TournamentResult {
  name: string;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  winRate: number; // wins / gamesPlayed * 100
}

async function runTournament() {
  // Instantiate all strategies
  const strategies: Strategy[] = [
    new RandomStrategy(),
    new MinimaxStrategy(3), // Depth 3 (very fast)
    new AlphaBetaStrategy(4), // Depth 4 (extremely fast with Alpha-Beta pruning)
    new MCTSStrategy({ simulationCount: 150, maxRolloutDepth: 20 }), // 150 simulations (fast and effective)
    (() => {
      const s = new IterativeDeepeningStrategy();
      s.timeLimit = 15; // 15ms time limit
      s.maxDepth = 4;   // Depth 4 limit
      return s;
    })(),
    new HeuristicEvaluatorStrategy(4) // Depth 4 heuristic minimax
  ];

  console.log('==================================================');
  console.log('      STARTING CHECKERS AI ROUND-ROBIN TOURNAMENT ');
  console.log('==================================================');
  console.log(`Strategies registered: ${strategies.map(s => s.name).join(', ')}\n`);

  // Initialize stats for each strategy
  const stats: Record<string, TournamentResult> = {};
  for (const strategy of strategies) {
    stats[strategy.name] = {
      name: strategy.name,
      wins: 0,
      losses: 0,
      draws: 0,
      gamesPlayed: 0,
      winRate: 0
    };
  }

  const numGamesPerPairing = 10; // 5 games as RED, 5 games as BLACK
  let totalGamesToRun = 0;
  
  // Calculate total games to run
  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      totalGamesToRun += numGamesPerPairing;
    }
  }

  let gameCounter = 0;

  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      const s1 = strategies[i];
      const s2 = strategies[j];

      console.log(`Pairing: ${s1.name} (A) vs ${s2.name} (B)`);

      for (let g = 0; g < numGamesPerPairing; g++) {
        gameCounter++;
        // Alternating who goes first (RED)
        const s1Type: 'RED' | 'BLACK' = g % 2 === 0 ? 'RED' : 'BLACK';
        const s2Type: 'RED' | 'BLACK' = s1Type === 'RED' ? 'BLACK' : 'RED';

        const strategyRed = s1Type === 'RED' ? s1 : s2;
        const strategyBlack = s1Type === 'RED' ? s2 : s1;

        // Create engine
        const engine = new CheckersGameEngine({
          strategyRed,
          strategyBlack,
          maxMoves: 120 // Capping total moves per game slightly below 150 to keep tournament fast
        });

        // Run game to completion
        const finalState = await engine.playToCompletion();
        const winner = finalState.winner;

        // Record stats
        stats[s1.name].gamesPlayed++;
        stats[s2.name].gamesPlayed++;

        if (winner === 'DRAW') {
          stats[s1.name].draws++;
          stats[s2.name].draws++;
        } else if (winner === s1Type) {
          stats[s1.name].wins++;
          stats[s2.name].losses++;
        } else {
          stats[s2.name].wins++;
          stats[s1.name].losses++;
        }

        // Print progress every 10 games
        if (gameCounter % 10 === 0 || gameCounter === totalGamesToRun) {
          console.log(`Progress: ${gameCounter}/${totalGamesToRun} games completed (${Math.round((gameCounter / totalGamesToRun) * 100)}%)`);
        }
      }
    }
  }

  // Recalculate win rates (win_rate = wins / games_played)
  const resultsTable = Object.values(stats).map(stat => {
    stat.winRate = stat.gamesPlayed > 0 ? (stat.wins / stat.gamesPlayed) * 100 : 0;
    return stat;
  });

  // Sort by win rate descending
  resultsTable.sort((a, b) => b.winRate - a.winRate);

  console.log('\n========================================================================');
  console.log('                           TOURNAMENT RESULTS                           ');
  console.log('========================================================================');
  console.table(
    resultsTable.map(r => ({
      'AI Strategy': r.name,
      'GP': r.gamesPlayed,
      'Wins': r.wins,
      'Losses': r.losses,
      'Draws': r.draws,
      'Win Rate': `${r.winRate.toFixed(1)}%`
    }))
  );
  console.log('========================================================================\n');
}

runTournament().catch(console.error);
