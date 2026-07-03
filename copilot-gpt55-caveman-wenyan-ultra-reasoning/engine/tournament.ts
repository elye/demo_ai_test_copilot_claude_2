import { playGame } from './game';
import { strategyFactories, strategyOptions } from './strategies';

interface Standing {
  name: string;
  wins: number;
  losses: number;
  draws: number;
}

const standings = new Map<string, Standing>();
for (const option of strategyOptions) {
  standings.set(option.id, { name: option.name, wins: 0, losses: 0, draws: 0 });
}

for (let left = 0; left < strategyOptions.length; left += 1) {
  for (let right = left + 1; right < strategyOptions.length; right += 1) {
    const first = strategyOptions[left];
    const second = strategyOptions[right];

    for (let gameNumber = 0; gameNumber < 10; gameNumber += 1) {
      const firstAsPlayerOne = gameNumber % 2 === 0;
      const playerOne = firstAsPlayerOne ? first : second;
      const playerTwo = firstAsPlayerOne ? second : first;
      const result = playGame(strategyFactories[playerOne.id](), strategyFactories[playerTwo.id]());

      const firstStanding = standings.get(playerOne.id)!;
      const secondStanding = standings.get(playerTwo.id)!;

      if (result.winner === 0) {
        firstStanding.draws += 1;
        secondStanding.draws += 1;
      } else if (result.winner === 1) {
        firstStanding.wins += 1;
        secondStanding.losses += 1;
      } else {
        secondStanding.wins += 1;
        firstStanding.losses += 1;
      }
    }
  }
}

const rows = [...standings.values()]
  .map((standing) => {
    const games = standing.wins + standing.losses + standing.draws;
    const winRate = games === 0 ? 0 : standing.wins / games;
    return { ...standing, winRate: `${(winRate * 100).toFixed(1)}%` };
  })
  .sort((left, right) => Number.parseFloat(right.winRate) - Number.parseFloat(left.winRate));

console.table(rows);
