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

function alphaBeta(board: Board, depth: number, alpha: number, beta: number, isMax: boolean, player: Player, current: Player, table: Map<string, number>): number {
  const key = JSON.stringify(board) + depth + isMax;
  if (table.has(key)) return table.get(key)!;
  const moves = getLegalMoves({ board, currentPlayer: current, moveHistory: [], winner: null, moveCount: 0 });
  if (depth === 0 || moves.length === 0) { const v = evaluate(board, player); table.set(key, v); return v; }
  let v: number;
  if (isMax) {
    v = -Infinity;
    for (const m of moves) { v = Math.max(v, alphaBeta(applyMoveToBoard(board, m), depth-1, alpha, beta, false, player, opponent(current), table)); alpha = Math.max(alpha, v); if (beta <= alpha) break; }
  } else {
    v = Infinity;
    for (const m of moves) { v = Math.min(v, alphaBeta(applyMoveToBoard(board, m), depth-1, alpha, beta, true, player, opponent(current), table)); beta = Math.min(beta, v); if (beta <= alpha) break; }
  }
  table.set(key, v);
  return v;
}

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening';
  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    const deadline = Date.now() + 1000; // 1s for UI responsiveness
    let bestMove = moves[0];
    const table = new Map<string, number>();
    for (let depth = 1; depth <= 8 && Date.now() < deadline; depth++) {
      let best = -Infinity;
      for (const m of moves) {
        if (Date.now() >= deadline) break;
        const score = alphaBeta(applyMoveToBoard(state.board, m), depth-1, -Infinity, Infinity, false, state.currentPlayer, opponent(state.currentPlayer), table);
        if (score > best) { best = score; bestMove = m; }
      }
    }
    return bestMove;
  }
}
