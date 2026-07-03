import { playGame } from './checkers';
import type { Strategy } from './types';
import { AlphaBetaStrategy } from './strategies/alphaBeta';
import { HeuristicStrategy } from './strategies/heuristic';
import { IterativeDeepeningStrategy } from './strategies/iterativeDeepening';
import { MctsStrategy } from './strategies/mcts';
import { MinimaxStrategy } from './strategies/minimax';
import { RandomStrategy } from './strategies/random';

type StrategyFactory = {
  name: string;
  create: () => Strategy;
};

type ResultRow = {
  strategy: string;
  wins: number;
  losses: number;
  draws: number;
  winRate: string;
};

const factories: StrategyFactory[] = [
  { name: 'Random', create: () => new RandomStrategy() },
  { name: 'Minimax', create: () => new MinimaxStrategy(Number(process.env.MINIMAX_DEPTH ?? 3)) },
  { name: 'Alpha-Beta Pruning', create: () => new AlphaBetaStrategy(Number(process.env.ALPHA_BETA_DEPTH ?? 4)) },
  { name: 'Monte Carlo Tree Search', create: () => new MctsStrategy(Number(process.env.MCTS_SIMULATIONS ?? 120), 50) },
  { name: 'Iterative Deepening', create: () => new IterativeDeepeningStrategy(Number(process.env.ITERATIVE_TIME_MS ?? 80), 6) },
  { name: 'Heuristic Evaluator', create: () => new HeuristicStrategy() }
];

const maxMoves = Number(process.env.TOURNAMENT_MAX_MOVES ?? 80);

const results = new Map<string, { wins: number; losses: number; draws: number }>();
for (const factory of factories) results.set(factory.name, { wins: 0, losses: 0, draws: 0 });

for (let left = 0; left < factories.length; left += 1) {
  for (let right = left + 1; right < factories.length; right += 1) {
    for (let game = 0; game < 10; game += 1) {
      const leftIsRed = game % 2 === 0;
      const redFactory = leftIsRed ? factories[left] : factories[right];
      const blackFactory = leftIsRed ? factories[right] : factories[left];
      const result = playGame(redFactory.create(), blackFactory.create(), maxMoves);
      record(redFactory.name, blackFactory.name, result.winner);
    }
  }
}

const table: ResultRow[] = factories.map(({ name }) => {
  const row = results.get(name)!;
  const games = row.wins + row.losses + row.draws;
  return {
    strategy: name,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    winRate: `${((row.wins / games) * 100).toFixed(1)}%`
  };
});

console.table(table);

function record(redName: string, blackName: string, winner: 'red' | 'black' | null): void {
  if (!winner) {
    results.get(redName)!.draws += 1;
    results.get(blackName)!.draws += 1;
    return;
  }
  const winnerName = winner === 'red' ? redName : blackName;
  const loserName = winner === 'red' ? blackName : redName;
  results.get(winnerName)!.wins += 1;
  results.get(loserName)!.losses += 1;
}