import { applyMove, getLegalMoves, opponent } from '../checkers';
import type { Board, GameState, Move, Player, Strategy } from '../types';

export class MinimaxStrategy implements Strategy {
  name = 'Minimax';

  constructor(private readonly depth = 4) {}

  chooseMove(state: GameState, player: Player): Move | null {
    const moves = getLegalMoves(state.board, player);
    if (!moves.length) return null;
    let bestMove = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const score = minimax(applyMove(state.board, move), opponent(player), this.depth - 1, player);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }
}

function minimax(board: Board, turn: Player, depth: number, rootPlayer: Player): number {
  const moves = getLegalMoves(board, turn);
  if (depth === 0 || !moves.length) return evaluateBoard(board, rootPlayer) + terminalBonus(moves.length, turn, rootPlayer);
  const scores = moves.map((move) => minimax(applyMove(board, move), opponent(turn), depth - 1, rootPlayer));
  return turn === rootPlayer ? Math.max(...scores) : Math.min(...scores);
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
      const advancement = piece.player === 'red' ? 7 - row : row;
      const value = 100 + (piece.king ? 60 : advancement * 5) + (col > 1 && col < 6 ? 8 : 0);
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}