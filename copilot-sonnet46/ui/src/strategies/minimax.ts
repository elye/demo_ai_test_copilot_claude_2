import { GameState, Move, Strategy, Board, Player } from '../types';
import { getLegalMoves, applyMoveToBoard, opponent } from '../gameEngine';

function evaluate(board: Board, player: Player): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const v = p.type === 'king' ? 3 : 1;
      score += p.player === player ? v : -v;
    }
  }
  return score;
}

function minimax(board: Board, depth: number, isMax: boolean, player: Player, currentPlayer: Player): number {
  const tempState = { board, currentPlayer, moveHistory: [], winner: null, moveCount: 0 };
  const moves = getLegalMoves(tempState);
  if (depth === 0 || moves.length === 0) return evaluate(board, player);
  if (isMax) {
    let best = -Infinity;
    for (const m of moves) best = Math.max(best, minimax(applyMoveToBoard(board, m), depth - 1, false, player, opponent(currentPlayer)));
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) best = Math.min(best, minimax(applyMoveToBoard(board, m), depth - 1, true, player, opponent(currentPlayer)));
    return best;
  }
}

export class MinimaxStrategy implements Strategy {
  name = 'Minimax';
  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    let best = -Infinity, bestMove = moves[0];
    for (const m of moves) {
      const score = minimax(applyMoveToBoard(state.board, m), 3, false, state.currentPlayer, opponent(state.currentPlayer));
      if (score > best) { best = score; bestMove = m; }
    }
    return bestMove;
  }
}
