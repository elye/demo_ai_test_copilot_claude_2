import { applyMove, getLegalMoves, opponent } from '../checkers';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class AlphaBetaStrategy implements Strategy {
  name = 'Alpha-Beta Pruning';

  constructor(private readonly depth = 6) {}

  chooseMove(state: GameState, player: Player): Move | null {
    const moves = orderMoves(getLegalMoves(state.board, player));
    if (!moves.length) return null;
    let bestMove = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const score = alphaBeta(applyMove(state.board, move), opponent(player), this.depth - 1, -Infinity, Infinity, player);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function alphaBeta(board: Board, turn: Player, depth: number, alpha: number, beta: number, rootPlayer: Player): number {
  const moves = orderMoves(getLegalMoves(board, turn));
  if (depth === 0 || !moves.length) return evaluateBoard(board, rootPlayer) + terminalBonus(moves.length, turn, rootPlayer);

  if (turn === rootPlayer) {
    let value = -Infinity;
    for (const move of moves) {
      value = Math.max(value, alphaBeta(applyMove(board, move), opponent(turn), depth - 1, alpha, beta, rootPlayer));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  }

  let value = Infinity;
  for (const move of moves) {
    value = Math.min(value, alphaBeta(applyMove(board, move), opponent(turn), depth - 1, alpha, beta, rootPlayer));
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return value;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((left, right) => right.captures.length - left.captures.length);
}

function terminalBonus(moveCount: number, turn: Player, rootPlayer: Player): number {
  if (moveCount > 0) return 0;
  return turn === rootPlayer ? -100000 : 100000;
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const edgePenalty = col === 0 || col === 7 ? -6 : 0;
      const center = col >= 2 && col <= 5 && row >= 2 && row <= 5 ? 10 : 0;
      const advancement = piece.player === 'red' ? 7 - row : row;
      const value = 100 + (piece.king ? 85 : advancement * 4) + center + edgePenalty;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}