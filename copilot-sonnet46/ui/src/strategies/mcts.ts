import { GameState, Move, Strategy, Board, Player } from '../types';
import { getLegalMoves, applyMoveToBoard, opponent } from '../gameEngine';

function evaluate(board: Board, player: Player): number {
  let score = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c]; if (!p) continue;
    score += p.player === player ? (p.type === 'king' ? 3 : 1) : -(p.type === 'king' ? 3 : 1);
  }
  return score;
}

function randomPlayout(board: Board, current: Player, player: Player, depth: number): number {
  if (depth === 0) return evaluate(board, player);
  const moves = getLegalMoves({ board, currentPlayer: current, moveHistory: [], winner: null, moveCount: 0 });
  if (moves.length === 0) return current === player ? -10 : 10;
  const m = moves[Math.floor(Math.random() * moves.length)];
  return randomPlayout(applyMoveToBoard(board, m), opponent(current), player, depth - 1);
}

export class MCTSStrategy implements Strategy {
  name = 'MCTS';
  private readonly simulations = 200;

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    const scores = new Array(moves.length).fill(0);
    for (let i = 0; i < this.simulations; i++) {
      const idx = Math.floor(Math.random() * moves.length);
      const nb = applyMoveToBoard(state.board, moves[idx]);
      scores[idx] += randomPlayout(nb, opponent(state.currentPlayer), state.currentPlayer, 20);
    }
    let best = -Infinity, bestIdx = 0;
    for (let i = 0; i < scores.length; i++) if (scores[i] > best) { best = scores[i]; bestIdx = i; }
    return moves[bestIdx];
  }
}
