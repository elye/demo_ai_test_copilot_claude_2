import { playGame } from './game.js';
import { Strategy } from './strategy.js';
import { GameResult } from './types.js';
import { RandomStrategy } from './strategies/random.js';
import { MinimaxStrategy } from './strategies/minimax.js';
import { AlphaBetaStrategy } from './strategies/alphabeta.js';
import { MCTSStrategy } from './strategies/mcts.js';
import { IterativeDeepeningStrategy } from './strategies/iterative-deepening.js';
import { HeuristicStrategy } from './strategies/heuristic.js';

const GAMES_PER_PAIR = 10;

interface StrategyResult {
  name: string;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

async function runTournament(): Promise<void> {
  const strategies: Strategy[] = [
    new RandomStrategy(),
    new MinimaxStrategy(),
    new AlphaBetaStrategy(),
    new MCTSStrategy(),
    new IterativeDeepeningStrategy(),
    new HeuristicStrategy(),
  ];

  const results: Map<string, StrategyResult> = new Map();
  for (const s of strategies) {
    results.set(s.name, { name: s.name, wins: 0, losses: 0, draws: 0, winRate: 0 });
  }

  const totalPairs = (strategies.length * (strategies.length - 1)) / 2;
  let pairIndex = 0;

  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      pairIndex++;
      const s1 = strategies[i];
      const s2 = strategies[j];
      console.log(`[${pairIndex}/${totalPairs}] ${s1.name} vs ${s2.name}`);

      for (let game = 0; game < GAMES_PER_PAIR; game++) {
        // Alternate who goes first
        const redStrategy = game % 2 === 0 ? s1 : s2;
        const blackStrategy = game % 2 === 0 ? s2 : s1;

        const outcome = await playGame(redStrategy, blackStrategy);

        const r1 = results.get(s1.name)!;
        const r2 = results.get(s2.name)!;

        if (outcome.result === GameResult.Draw) {
          r1.draws++;
          r2.draws++;
        } else if (outcome.result === GameResult.RedWins) {
          if (redStrategy === s1) {
            r1.wins++;
            r2.losses++;
          } else {
            r2.wins++;
            r1.losses++;
          }
        } else {
          // Black wins
          if (blackStrategy === s1) {
            r1.wins++;
            r2.losses++;
          } else {
            r2.wins++;
            r1.losses++;
          }
        }
      }
    }
  }

  // Calculate win rates
  for (const r of results.values()) {
    const total = r.wins + r.losses + r.draws;
    r.winRate = total > 0 ? r.wins / total : 0;
  }

  // Print results table
  console.log('\n' + '='.repeat(70));
  console.log('TOURNAMENT RESULTS');
  console.log('='.repeat(70));
  console.log(
    'Strategy'.padEnd(25) +
      'Wins'.padStart(8) +
      'Losses'.padStart(8) +
      'Draws'.padStart(8) +
      'Win Rate'.padStart(10)
  );
  console.log('-'.repeat(70));

  const sorted = [...results.values()].sort((a, b) => b.winRate - a.winRate);
  for (const r of sorted) {
    console.log(
      r.name.padEnd(25) +
        String(r.wins).padStart(8) +
        String(r.losses).padStart(8) +
        String(r.draws).padStart(8) +
        (r.winRate * 100).toFixed(1).padStart(9) + '%'
    );
  }
  console.log('='.repeat(70));
}

runTournament().catch(console.error);
