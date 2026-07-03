import { createInitialBoard } from './board';
import { playGame } from './game';
import type { Strategy } from './types';
import { AlphaBetaStrategy, HeuristicEvaluatorStrategy, IterativeDeepeningStrategy, MctsStrategy, MinimaxStrategy, RandomStrategy } from './strategies';

type StrategyFactory = { name: string; create: () => Strategy };
type Standing = { strategy: string; wins: number; losses: number; draws: number; games: number; winRate: string };

const factories: StrategyFactory[] = [
  { name: 'Random', create: () => new RandomStrategy() },
  { name: 'Minimax', create: () => new MinimaxStrategy() },
  { name: 'Alpha-Beta Pruning', create: () => new AlphaBetaStrategy() },
  { name: 'Monte Carlo Tree Search', create: () => new MctsStrategy() },
  { name: 'Iterative Deepening', create: () => new IterativeDeepeningStrategy() },
  { name: 'Heuristic Evaluator', create: () => new HeuristicEvaluatorStrategy() }
];

const standings = new Map<string, Standing>();
for (const factory of factories) {
  standings.set(factory.name, { strategy: factory.name, wins: 0, losses: 0, draws: 0, games: 0, winRate: '0.0%' });
}

for (let left = 0; left < factories.length; left += 1) {
  for (let right = left + 1; right < factories.length; right += 1) {
    for (let game = 0; game < 10; game += 1) {
      const leftFirst = game % 2 === 0;
      const redFactory = leftFirst ? factories[left] : factories[right];
      const blackFactory = leftFirst ? factories[right] : factories[left];
      const result = playGame(redFactory.create(), blackFactory.create(), createInitialBoard(), 180);
      record(redFactory.name, blackFactory.name, result.winner === 'draw' ? 'draw' : result.winner === 'red' ? redFactory.name : blackFactory.name);
    }
  }
}

const rows = [...standings.values()].map((standing) => ({
  ...standing,
  winRate: `${((standing.wins / Math.max(1, standing.games)) * 100).toFixed(1)}%`
}));

console.table(rows);

function record(redName: string, blackName: string, winner: string): void {
  const red = standings.get(redName);
  const black = standings.get(blackName);
  if (!red || !black) return;
  red.games += 1;
  black.games += 1;
  if (winner === 'draw') {
    red.draws += 1;
    black.draws += 1;
    return;
  }
  const winnerStanding = standings.get(winner);
  const loserStanding = standings.get(winner === redName ? blackName : redName);
  if (!winnerStanding || !loserStanding) return;
  winnerStanding.wins += 1;
  loserStanding.losses += 1;
}