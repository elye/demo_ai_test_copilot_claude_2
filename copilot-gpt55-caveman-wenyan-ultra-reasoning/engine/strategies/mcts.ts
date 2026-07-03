import { CheckersGame } from '../game';
import type { Board, Move, Player, Strategy } from '../types';

const SIMULATIONS = 1000;
const PLAYOUT_LIMIT = 80;

export class MCTSStrategy implements Strategy {
  name = 'Monte Carlo Tree Search';

  getMove(game: CheckersGame, player: Player): Move | null {
    const moves = game.getLegalMoves(player);
    if (moves.length === 0) return null;

    const scores = moves.map((move) => ({ move, wins: 0, visits: 0 }));
    for (let simulation = 0; simulation < SIMULATIONS; simulation += 1) {
      const candidate = scores[simulation % scores.length];
      const next = game.clone();
      next.applyMove(candidate.move);
      const result = runPlayout(next, player);
      candidate.visits += 1;
      candidate.wins += result;
    }

    return scores.reduce((best, candidate) => {
      const score = candidate.wins / candidate.visits + evaluateBoardAfterMove(game, candidate.move, player) * 0.001;
      return score > best.score ? { move: candidate.move, score } : best;
    }, { move: moves[0], score: Number.NEGATIVE_INFINITY }).move;
  }
}

function runPlayout(game: CheckersGame, player: Player): number {
  for (let turn = 0; turn < PLAYOUT_LIMIT && !game.isGameOver(); turn += 1) {
    const moves = game.getLegalMoves(game.currentPlayer);
    if (moves.length === 0) break;
    const move = moves[Math.floor(Math.random() * moves.length)];
    game.applyMove(move);
  }

  const result = game.getResult();
  if (result) return result.winner === player ? 1 : result.winner === 0 ? 0.5 : 0;
  const score = evaluateBoard(game.board, player);
  return score > 0 ? 0.65 : score < 0 ? 0.35 : 0.5;
}

function evaluateBoardAfterMove(game: CheckersGame, move: Move, player: Player): number {
  const next = game.clone();
  next.applyMove(move);
  return evaluateBoard(next.board, player);
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const side = piece.player === player ? 1 : -1;
      const mobilityZone = col > 0 && col < 7 ? 0.2 : 0;
      const value = piece.king ? 4 : 2.5;
      score += side * (value + mobilityZone);
    }
  }
  return score;
}
