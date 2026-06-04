/**
 * Round-robin tournament runner.
 *
 * Every strategy plays every other strategy a fixed number of games,
 * alternating which side moves first. Results are tallied into a table
 * showing wins, losses, draws, and win rate for each strategy.
 *
 * Run with:  npm run tournament
 */
import { playGame } from './game.js';
import { STRATEGY_REGISTRY, type StrategyEntry } from './strategies/index.js';

const GAMES_PER_PAIRING = 10; // alternating first move

interface Record {
  wins: number;
  losses: number;
  draws: number;
}

function emptyRecord(): Record {
  return { wins: 0, losses: 0, draws: 0 };
}

function runTournament(entries: StrategyEntry[], gamesPerPairing: number) {
  const records = new Map<string, Record>();
  for (const e of entries) records.set(e.id, emptyRecord());

  let totalGames = 0;

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];

      for (let g = 0; g < gamesPerPairing; g++) {
        // Alternate who moves first (red moves first).
        const aIsRed = g % 2 === 0;
        const red = aIsRed ? a : b;
        const black = aIsRed ? b : a;

        const result = playGame({ red: red.create(), black: black.create() });
        totalGames++;

        const aResult =
          result.winner === 'draw'
            ? 'draw'
            : (result.winner === 'red') === aIsRed
              ? 'win'
              : 'loss';

        const recA = records.get(a.id)!;
        const recB = records.get(b.id)!;
        if (aResult === 'win') {
          recA.wins++;
          recB.losses++;
        } else if (aResult === 'loss') {
          recA.losses++;
          recB.wins++;
        } else {
          recA.draws++;
          recB.draws++;
        }
      }
      process.stdout.write(
        `  finished ${a.label} vs ${b.label} (${gamesPerPairing} games)\n`,
      );
    }
  }

  return { records, totalGames };
}

function printTable(entries: StrategyEntry[], records: Map<string, Record>) {
  interface Row {
    label: string;
    wins: number;
    losses: number;
    draws: number;
    winRate: number;
  }

  const rows: Row[] = entries.map((e) => {
    const r = records.get(e.id)!;
    const played = r.wins + r.losses + r.draws;
    const winRate = played > 0 ? (r.wins / played) * 100 : 0;
    return { label: e.label, wins: r.wins, losses: r.losses, draws: r.draws, winRate };
  });

  rows.sort((x, y) => y.winRate - x.winRate);

  const nameWidth = Math.max(8, ...rows.map((r) => r.label.length));
  const header =
    'Strategy'.padEnd(nameWidth) +
    ' | ' +
    'W'.padStart(4) +
    ' | ' +
    'L'.padStart(4) +
    ' | ' +
    'D'.padStart(4) +
    ' | ' +
    'Win %'.padStart(7);
  const sep = '-'.repeat(header.length);

  console.log('\n=== Tournament Results ===\n');
  console.log(header);
  console.log(sep);
  for (const r of rows) {
    console.log(
      r.label.padEnd(nameWidth) +
        ' | ' +
        String(r.wins).padStart(4) +
        ' | ' +
        String(r.losses).padStart(4) +
        ' | ' +
        String(r.draws).padStart(4) +
        ' | ' +
        (r.winRate.toFixed(1) + '%').padStart(7),
    );
  }
  console.log(sep);
}

function main() {
  const entries = STRATEGY_REGISTRY;
  console.log(
    `Running round-robin: ${entries.length} strategies, ${GAMES_PER_PAIRING} games per pairing.\n`,
  );
  const start = Date.now();
  const { records, totalGames } = runTournament(entries, GAMES_PER_PAIRING);
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  printTable(entries, records);
  console.log(`\nPlayed ${totalGames} games in ${elapsed}s.`);
}

main();
