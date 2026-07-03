import { playGame } from './game';
import type { Player } from './types';
import { createStrategy, strategyKeys, strategyLabels, type StrategyKey } from './strategies';

interface ScoreRow {
  strategy: StrategyKey;
  wins: number;
  losses: number;
  draws: number;
}

const gamesPerPairing = 10;
const rows = new Map<StrategyKey, ScoreRow>(strategyKeys.map((strategy) => [strategy, { strategy, wins: 0, losses: 0, draws: 0 }]));

for (let leftIndex = 0; leftIndex < strategyKeys.length; leftIndex += 1) {
  for (let rightIndex = leftIndex + 1; rightIndex < strategyKeys.length; rightIndex += 1) {
    const left = strategyKeys[leftIndex];
    const right = strategyKeys[rightIndex];

    for (let game = 0; game < gamesPerPairing; game += 1) {
      const leftPlaysRed = game % 2 === 0;
      const red = leftPlaysRed ? left : right;
      const black = leftPlaysRed ? right : left;
      const result = playGame(createStrategy(red), createStrategy(black), { maxPlies: 240 });
      recordResult(red, black, result.winner);
    }
  }
}

const table = [...rows.values()].map((row) => {
  const total = row.wins + row.losses + row.draws;
  return {
    strategy: strategyLabels[row.strategy],
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    winRate: total === 0 ? '0.0%' : `${((row.wins / total) * 100).toFixed(1)}%`,
  };
});

console.table(table);

function recordResult(red: StrategyKey, black: StrategyKey, winner: Player | 'draw'): void {
  const redRow = rows.get(red);
  const blackRow = rows.get(black);
  if (!redRow || !blackRow) {
    throw new Error('Unknown tournament strategy.');
  }

  if (winner === 'draw') {
    redRow.draws += 1;
    blackRow.draws += 1;
    return;
  }

  const winnerKey = winner === 'red' ? red : black;
  const loserKey = winner === 'red' ? black : red;
  rows.get(winnerKey)!.wins += 1;
  rows.get(loserKey)!.losses += 1;
}
