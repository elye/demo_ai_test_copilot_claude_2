/**
 * Round-robin tournament runner.
 *
 * Every strategy plays every other strategy `GAMES_PER_PAIR` times, alternating
 * which side moves first. Results are tallied into wins / losses / draws and a
 * formatted standings table is printed.
 *
 * Run with: `npm run tournament`
 */
import { playGame } from "./game";
import { createStrategy, strategyNames } from "./strategies";
import { Player } from "./types";

const GAMES_PER_PAIR = 10;

interface Record {
  wins: number;
  losses: number;
  draws: number;
}

function emptyRecord(): Record {
  return { wins: 0, losses: 0, draws: 0 };
}

function main(): void {
  const names = strategyNames;
  const table = new Map<string, Record>();
  for (const n of names) table.set(n, emptyRecord());

  const started = Date.now();
  let gamesPlayed = 0;

  console.log(
    `\nRound-robin tournament: ${names.length} strategies, ` +
      `${GAMES_PER_PAIR} games per pairing.\n`,
  );

  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];

      for (let g = 0; g < GAMES_PER_PAIR; g++) {
        // Alternate who plays red (moves first).
        const aIsRed = g % 2 === 0;
        const redName = aIsRed ? a : b;
        const blackName = aIsRed ? b : a;

        const result = playGame(
          createStrategy(redName),
          createStrategy(blackName),
        );
        gamesPlayed++;

        applyResult(table, redName, blackName, result.winner);
      }

      const ra = table.get(a)!;
      const rb = table.get(b)!;
      process.stdout.write(
        `  ${pad(a, 22)} vs ${pad(b, 22)}  done ` +
          `(running W/L/D — ${a}: ${ra.wins}/${ra.losses}/${ra.draws}, ` +
          `${b}: ${rb.wins}/${rb.losses}/${rb.draws})\n`,
      );
    }
  }

  printStandings(table);
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`\n${gamesPlayed} games played in ${secs}s.\n`);
}

function applyResult(
  table: Map<string, Record>,
  redName: string,
  blackName: string,
  winner: Player | null,
): void {
  const red = table.get(redName)!;
  const black = table.get(blackName)!;
  if (winner === "red") {
    red.wins++;
    black.losses++;
  } else if (winner === "black") {
    black.wins++;
    red.losses++;
  } else {
    red.draws++;
    black.draws++;
  }
}

function printStandings(table: Map<string, Record>): void {
  const rows = [...table.entries()].map(([name, r]) => {
    const games = r.wins + r.losses + r.draws;
    const winRate = games > 0 ? (r.wins / games) * 100 : 0;
    return { name, ...r, games, winRate };
  });
  rows.sort((x, y) => y.winRate - x.winRate || y.wins - x.wins);

  console.log("\n=== Standings ===\n");
  console.log(
    `${pad("Strategy", 22)}${pad("W", 5)}${pad("L", 5)}${pad("D", 5)}` +
      `${pad("Games", 7)}${pad("Win%", 8)}`,
  );
  console.log("-".repeat(52));
  for (const row of rows) {
    console.log(
      `${pad(row.name, 22)}${pad(String(row.wins), 5)}` +
        `${pad(String(row.losses), 5)}${pad(String(row.draws), 5)}` +
        `${pad(String(row.games), 7)}${pad(row.winRate.toFixed(1) + "%", 8)}`,
    );
  }
}

function pad(s: string, width: number): string {
  return s.length >= width ? s + " " : s + " ".repeat(width - s.length);
}

main();
