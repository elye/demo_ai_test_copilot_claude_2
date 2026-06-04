import { Strategy } from './types.js';
import { playGame } from './gameLoop.js';
import { RandomStrategy } from './strategies/random.js';
import { MinimaxStrategy } from './strategies/minimax.js';
import { AlphaBetaStrategy } from './strategies/alphaBeta.js';
import { MCTSStrategy } from './strategies/mcts.js';
import { IterativeDeepeningStrategy } from './strategies/iterativeDeepening.js';
import { HeuristicStrategy } from './strategies/heuristic.js';

const GAMES_PER_PAIR = 10; // 5 each side

interface StrategyRecord {
  name: string;
  wins: number;
  losses: number;
  draws: number;
}

function runTournament() {
  const strategies: Strategy[] = [
    new RandomStrategy(),
    new MinimaxStrategy(),
    new AlphaBetaStrategy(),
    new MCTSStrategy(),
    new IterativeDeepeningStrategy(),
    new HeuristicStrategy(),
  ];

  const records = new Map<string, StrategyRecord>();
  for (const s of strategies) {
    records.set(s.name, { name: s.name, wins: 0, losses: 0, draws: 0 });
  }

  console.log(`\n🏆  Checkers AI Tournament — Round Robin (${GAMES_PER_PAIR} games per pair)\n`);

  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      const a = strategies[i];
      const b = strategies[j];
      console.log(`  ${a.name} vs ${b.name} ...`);

      for (let g = 0; g < GAMES_PER_PAIR; g++) {
        // Alternate who plays black (goes first)
        const black = g % 2 === 0 ? a : b;
        const red   = g % 2 === 0 ? b : a;
        const result = playGame(black, red);

        const aIsBlack = g % 2 === 0;

        if (result.winner === 'draw') {
          records.get(a.name)!.draws++;
          records.get(b.name)!.draws++;
        } else if ((result.winner === 'black' && aIsBlack) || (result.winner === 'red' && !aIsBlack)) {
          records.get(a.name)!.wins++;
          records.get(b.name)!.losses++;
        } else {
          records.get(b.name)!.wins++;
          records.get(a.name)!.losses++;
        }
      }
    }
  }

  // ---- Print results table ----
  const total = (r: StrategyRecord) => r.wins + r.losses + r.draws;
  const winRate = (r: StrategyRecord) => total(r) === 0 ? 0 : ((r.wins + r.draws * 0.5) / total(r) * 100);

  const sorted = [...records.values()].sort((a, b) => winRate(b) - winRate(a));

  const COL = [28, 6, 6, 6, 8];
  const header = ['Strategy', 'Wins', 'Loss', 'Draw', 'Win%'].map((h, i) => h.padStart(COL[i])).join(' ');
  const divider = COL.map(c => '-'.repeat(c)).join('-');
  console.log('\n' + divider);
  console.log(header);
  console.log(divider);

  for (const r of sorted) {
    const row = [
      r.name.padStart(COL[0]),
      String(r.wins).padStart(COL[1]),
      String(r.losses).padStart(COL[2]),
      String(r.draws).padStart(COL[3]),
      `${winRate(r).toFixed(1)}%`.padStart(COL[4]),
    ].join(' ');
    console.log(row);
  }
  console.log(divider + '\n');
}

runTournament();
