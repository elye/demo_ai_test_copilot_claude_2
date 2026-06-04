import { playGame } from './gameEngine';
import { Strategy } from './types';
import { RandomStrategy } from './strategies/random';
import { MinimaxStrategy } from './strategies/minimax';
import { AlphaBetaStrategy } from './strategies/alphaBeta';
import { MCTSStrategy } from './strategies/mcts';
import { IterativeDeepeningStrategy } from './strategies/iterativeDeepening';
import { HeuristicStrategy } from './strategies/heuristic';

interface StrategyRecord {
  wins: number;
  losses: number;
  draws: number;
  games: number;
}

const GAMES_PER_PAIR = 10;

const strategies: Strategy[] = [
  new RandomStrategy(),
  new MinimaxStrategy(),
  new AlphaBetaStrategy(),
  new MCTSStrategy(),
  new IterativeDeepeningStrategy(),
  new HeuristicStrategy(),
];

function runTournament() {
  const records: Map<string, StrategyRecord> = new Map();
  for (const s of strategies) {
    records.set(s.name, { wins: 0, losses: 0, draws: 0, games: 0 });
  }

  const pairResults: { a: string; b: string; aWins: number; bWins: number; draws: number }[] = [];

  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      const a = strategies[i];
      const b = strategies[j];
      let aWins = 0, bWins = 0, draws = 0;

      for (let g = 0; g < GAMES_PER_PAIR; g++) {
        // Alternate who goes first
        const redStrategy = g % 2 === 0 ? a : b;
        const blackStrategy = g % 2 === 0 ? b : a;
        const result = playGame(redStrategy, blackStrategy);

        if (result.winner === 'draw') {
          draws++;
          records.get(a.name)!.draws++;
          records.get(b.name)!.draws++;
        } else if (
          (result.winner === 'red' && redStrategy === a) ||
          (result.winner === 'black' && blackStrategy === a)
        ) {
          aWins++;
          records.get(a.name)!.wins++;
          records.get(b.name)!.losses++;
        } else {
          bWins++;
          records.get(b.name)!.wins++;
          records.get(a.name)!.losses++;
        }
        records.get(a.name)!.games++;
        records.get(b.name)!.games++;
      }

      pairResults.push({ a: a.name, b: b.name, aWins, bWins, draws });
      console.log(`  ${a.name} vs ${b.name}: ${aWins}W-${bWins}L-${draws}D`);
    }
  }

  console.log('\n=== TOURNAMENT RESULTS ===\n');
  const header = 'Strategy'.padEnd(30) + 'W'.padStart(5) + 'L'.padStart(5) + 'D'.padStart(5) + 'Games'.padStart(7) + 'WinRate'.padStart(10);
  console.log(header);
  console.log('='.repeat(62));

  const sorted = [...records.entries()].sort((a, b) => b[1].wins - a[1].wins);
  for (const [name, rec] of sorted) {
    const rate = rec.games > 0 ? ((rec.wins / rec.games) * 100).toFixed(1) + '%' : 'N/A';
    console.log(
      name.padEnd(30) +
      String(rec.wins).padStart(5) +
      String(rec.losses).padStart(5) +
      String(rec.draws).padStart(5) +
      String(rec.games).padStart(7) +
      rate.padStart(10)
    );
  }
}

console.log('Starting round-robin tournament...\n');
runTournament();
