// Round-robin tournament runner.
//
// Every strategy plays every other strategy a fixed number of games, alternating
// who moves first. Prints a results table with wins / losses / draws / win-rate.
//
// Run from the repo root with:  npm run tournament
// Optional: npm run tournament -- --games 10

import { playGame } from './game';
import { Strategy } from './types';
import {
  RandomStrategy,
  MinimaxStrategy,
  AlphaBetaStrategy,
  MCTSStrategy,
  IterativeDeepeningStrategy,
  HeuristicStrategy,
} from './strategies';

interface Record_ {
  wins: number;
  losses: number;
  draws: number;
}

function newRecord(): Record_ {
  return { wins: 0, losses: 0, draws: 0 };
}

interface TournamentEntry {
  id: string;
  label: string;
  create: () => Strategy;
}

function parseIntArg(flag: string, fallback: number): number {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    const n = parseInt(process.argv[idx + 1], 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return fallback;
}

/**
 * Build the tournament roster.
 *
 * The standalone strategy defaults (and the UI/registry) are spec-faithful:
 * Iterative Deepening at 2000ms/move and MCTS at 1000 simulations. But a full
 * round-robin of 10 games per pair at those settings would take many hours, so
 * the tournament uses lighter, configurable budgets by default. Override with
 *   --time <ms>   (iterative-deepening time per move, default 300)
 *   --sims <n>    (MCTS simulations per move, default 300)
 *   --minimax-depth <n> / --ab-depth <n>
 * Pass --spec to run every strategy at its full headline settings.
 */
function buildRoster(): { roster: TournamentEntry[]; settings: string } {
  const spec = process.argv.includes('--spec');
  const idTime = parseIntArg('--time', spec ? 2000 : 300);
  const sims = parseIntArg('--sims', spec ? 1000 : 300);
  const minimaxDepth = parseIntArg('--minimax-depth', spec ? 4 : 4);
  const abDepth = parseIntArg('--ab-depth', spec ? 6 : 6);

  const roster: TournamentEntry[] = [
    { id: 'random', label: 'Random', create: () => new RandomStrategy() },
    {
      id: 'minimax',
      label: `Minimax (d${minimaxDepth})`,
      create: () => new MinimaxStrategy(minimaxDepth),
    },
    {
      id: 'alpha-beta',
      label: `Alpha-Beta (d${abDepth})`,
      create: () => new AlphaBetaStrategy(abDepth),
    },
    { id: 'mcts', label: `MCTS (${sims} sims)`, create: () => new MCTSStrategy(sims) },
    {
      id: 'iterative-deepening',
      label: `Iterative Deepening (${idTime}ms)`,
      create: () => new IterativeDeepeningStrategy(idTime),
    },
    { id: 'heuristic', label: 'Heuristic', create: () => new HeuristicStrategy() },
  ];

  const settings =
    `iterative-deepening=${idTime}ms/move, mcts=${sims} sims, ` +
    `minimax depth=${minimaxDepth}, alpha-beta depth=${abDepth}` +
    (spec ? ' [--spec: full headline settings]' : ' (use --spec for full settings)');
  return { roster, settings };
}

function runTournament(gamesPerPair: number): void {
  const { roster, settings } = buildRoster();
  const records = new Map<string, Record_>();
  for (const s of roster) records.set(s.id, newRecord());

  const pairs: Array<[TournamentEntry, TournamentEntry]> = [];
  for (let i = 0; i < roster.length; i++) {
    for (let j = i + 1; j < roster.length; j++) {
      pairs.push([roster[i], roster[j]]);
    }
  }

  console.log(
    `\nRound-robin tournament: ${roster.length} strategies, ${gamesPerPair} games per pair ` +
      `(${pairs.length} pairs, ${pairs.length * gamesPerPair} games total)`,
  );
  console.log(`Settings: ${settings}\n`);

  for (const [a, b] of pairs) {
    let aWins = 0;
    let bWins = 0;
    let draws = 0;

    for (let g = 0; g < gamesPerPair; g++) {
      // Alternate who plays red (red moves first). strategyA is `a`.
      const aPlaysRed = g % 2 === 0;
      const firstStrategyColor = aPlaysRed ? 'red' : 'black';
      const result = playGame(a.create(), b.create(), { firstStrategyColor });

      // Map the winning color back to a/b via who played that color.
      let winnerEntry: TournamentEntry | null;
      if (result.winner === 'draw') winnerEntry = null;
      else if (result.winner === firstStrategyColor) winnerEntry = a;
      else winnerEntry = b;

      if (winnerEntry === null) {
        draws++;
      } else if (winnerEntry === a) {
        aWins++;
      } else {
        bWins++;
      }
    }

    const recA = records.get(a.id)!;
    const recB = records.get(b.id)!;
    recA.wins += aWins;
    recA.losses += bWins;
    recA.draws += draws;
    recB.wins += bWins;
    recB.losses += aWins;
    recB.draws += draws;

    console.log(
      `  ${a.label.padEnd(28)} vs ${b.label.padEnd(28)}  ` +
        `${aWins}-${bWins}-${draws} (W-L-D for ${a.label})`,
    );
  }

  // Build and print the standings table, sorted by win rate.
  const rows = roster.map((s) => {
    const r = records.get(s.id)!;
    const played = r.wins + r.losses + r.draws;
    const winRate = played > 0 ? (r.wins / played) * 100 : 0;
    return { label: s.label, ...r, played, winRate };
  }).sort((x, y) => y.winRate - x.winRate || y.wins - x.wins);

  const header =
    '\n' +
    'Rank'.padEnd(5) +
    'Strategy'.padEnd(30) +
    'W'.padStart(5) +
    'L'.padStart(5) +
    'D'.padStart(5) +
    'Games'.padStart(7) +
    'WinRate'.padStart(10);
  console.log('\n========== FINAL STANDINGS ==========');
  console.log(header);
  console.log('-'.repeat(header.length));
  rows.forEach((row, i) => {
    console.log(
      String(i + 1).padEnd(5) +
        row.label.padEnd(30) +
        String(row.wins).padStart(5) +
        String(row.losses).padStart(5) +
        String(row.draws).padStart(5) +
        String(row.played).padStart(7) +
        `${row.winRate.toFixed(1)}%`.padStart(10),
    );
  });
  console.log('');
}

runTournament(parseIntArg('--games', 10));
