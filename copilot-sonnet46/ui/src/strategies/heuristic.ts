import { GameState, Move, Strategy, Board, Player } from '../types';
import { getLegalMoves, applyMoveToBoard, opponent } from '../gameEngine';

const CENTER = [[3,3],[3,4],[4,3],[4,4]];
const SAFE_EDGES = (r: number, c: number) => r === 0 || r === 7 || c === 0 || c === 7;

function evaluate(board: Board, player: Player): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c]; if (!p) continue;
      const sign = p.player === player ? 1 : -1;
      score += sign * (p.type === 'king' ? 5 : 3);
      const adv = p.player === 'red' ? (7 - r) : r;
      score += sign * adv * 0.1;
      if (CENTER.some(([cr,cc]) => cr === r && cc === c)) score += sign * 0.5;
      if (SAFE_EDGES(r, c)) score += sign * 0.2;
    }
  }
  return score;
}

function alphaBeta(board: Board, depth: number, alpha: number, beta: number, isMax: boolean, player: Player, current: Player): number {
  const moves = getLegalMoves({ board, currentPlayer: current, moveHistory: [], winner: null, moveCount: 0 });
  if (depth === 0 || moves.length === 0) return evaluate(board, player);
  if (isMax) {
    let v = -Infinity;
    for (const m of moves) { v = Math.max(v, alphaBeta(applyMoveToBoard(board, m), depth-1, alpha, beta, false, player, opponent(current))); alpha = Math.max(alpha, v); if (beta <= alpha) break; }
    return v;
  } else {
    let v = Infinity;
    for (const m of moves) { v = Math.min(v, alphaBeta(applyMoveToBoard(board, m), depth-1, alpha, beta, true, player, opponent(current))); beta = Math.min(beta, v); if (beta <= alpha) break; }
    return v;
  }
}

export class HeuristicStrategy implements Strategy {
  name = 'Heuristic';
  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    let best = -Infinity, bestMove = moves[0];
    for (const m of moves) {
      const score = alphaBeta(applyMoveToBoard(state.board, m), 4, -Infinity, Infinity, false, state.currentPlayer, opponent(state.currentPlayer));
      if (score > best) { best = score; bestMove = m; }
    }
    return bestMove;
  }
}
