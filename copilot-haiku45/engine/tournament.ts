import { GameEngine } from './game-engine';
import { Strategy } from './types';
import { RandomStrategy } from './strategies/random';
import { MinimaxStrategy } from './strategies/minimax';
import { AlphaBetaStrategy } from './strategies/alpha-beta';
import { MCTSStrategy } from './strategies/mcts';
import { IterativeDeepeningStrategy } from './strategies/iterative-deepening';
import { HeuristicStrategy } from './strategies/heuristic';

interface TournamentStats {
  strategy: string;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

const STRATEGIES: (new () => Strategy)[] = [
  RandomStrategy,
  MinimaxStrategy,
  AlphaBetaStrategy,
  MCTSStrategy,
  IterativeDeepeningStrategy,
  HeuristicStrategy,
];

const GAMES_PER_MATCHUP = 10;

async function runTournament() {
  const stats = new Map<string, TournamentStats>();

  // Initialize stats
  for (const StrategyClass of STRATEGIES) {
    const instance = new StrategyClass();
    stats.set(instance.name, {
      strategy: instance.name,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
    });
  }

  let totalGames = 0;

  console.log('🎮 Checkers Tournament - Round Robin');
  console.log(`${STRATEGIES.length} strategies, ${GAMES_PER_MATCHUP} games per matchup\n`);

  // Round-robin tournament
  for (let i = 0; i < STRATEGIES.length; i++) {
    for (let j = i + 1; j < STRATEGIES.length; j++) {
      const strategy1 = new STRATEGIES[i]();
      const strategy2 = new STRATEGIES[j]();

      console.log(
        `\n⚔️  ${strategy1.name} vs ${strategy2.name} (${GAMES_PER_MATCHUP} games each direction)`
      );

      // Strategy 1 goes first for half the games, Strategy 2 goes first for the other half
      for (let game = 0; game < GAMES_PER_MATCHUP; game++) {
        // First direction: strategy1 (player 0) vs strategy2 (player 1)
        const result1 = GameEngine.playGame(strategy1, strategy2);
        totalGames++;

        if (result1.winner === 0) {
          stats.get(strategy1.name)!.wins++;
          stats.get(strategy2.name)!.losses++;
        } else if (result1.winner === 1) {
          stats.get(strategy1.name)!.losses++;
          stats.get(strategy2.name)!.wins++;
        } else {
          stats.get(strategy1.name)!.draws++;
          stats.get(strategy2.name)!.draws++;
        }

        // Second direction: strategy2 (player 0) vs strategy1 (player 1)
        const result2 = GameEngine.playGame(strategy2, strategy1);
        totalGames++;

        if (result2.winner === 0) {
          stats.get(strategy2.name)!.wins++;
          stats.get(strategy1.name)!.losses++;
        } else if (result2.winner === 1) {
          stats.get(strategy2.name)!.losses++;
          stats.get(strategy1.name)!.wins++;
        } else {
          stats.get(strategy2.name)!.draws++;
          stats.get(strategy1.name)!.draws++;
        }

        process.stdout.write('.');
      }
    }
  }

  // Calculate win rates
  for (const [name, stat] of stats.entries()) {
    const totalGamesPlayed = stat.wins + stat.losses + stat.draws;
    stat.winRate = totalGamesPlayed > 0 ? stat.wins / totalGamesPlayed : 0;
  }

  // Print results
  console.log('\n\n📊 TOURNAMENT RESULTS\n');
  console.log('='.repeat(80));
  console.log(
    `${'Strategy'.padEnd(30)} | ${'Wins'.padEnd(6)} | ${'Losses'.padEnd(7)} | ${'Draws'.padEnd(6)} | ${'Win Rate'.padEnd(10)}`
  );
  console.log('='.repeat(80));

  const sortedStats = Array.from(stats.values()).sort((a, b) => b.winRate - a.winRate);

  for (const stat of sortedStats) {
    console.log(
      `${stat.strategy.padEnd(30)} | ${String(stat.wins).padEnd(6)} | ${String(stat.losses).padEnd(7)} | ${String(stat.draws).padEnd(6)} | ${(stat.winRate * 100).toFixed(1)}%`.padEnd(10)
    );
  }

  console.log('='.repeat(80));
  console.log(`\nTotal games played: ${totalGames}`);
  console.log(`Winner: 🏆 ${sortedStats[0].strategy}`);
}

runTournament().catch(console.error);
