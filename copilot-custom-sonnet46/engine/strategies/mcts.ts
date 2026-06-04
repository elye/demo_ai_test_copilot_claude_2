import { getLegalMoves, applyMove } from '../board.js';
import type { GameState, Move, Strategy, Board } from '../types.js';

const SIMULATIONS = 1000;

interface MCTSNode {
  state: GameState;
  move: Move | null;
  parent: MCTSNode | null;
  children: MCTSNode[];
  wins: number;
  visits: number;
  untriedMoves: Move[];
}

function createNode(state: GameState, move: Move | null, parent: MCTSNode | null): MCTSNode {
  return {
    state,
    move,
    parent,
    children: [],
    wins: 0,
    visits: 0,
    untriedMoves: getLegalMoves(state),
  };
}

function selectChild(node: MCTSNode): MCTSNode {
  const C = Math.sqrt(2);
  let best: MCTSNode | null = null;
  let bestScore = -Infinity;
  for (const child of node.children) {
    const score = child.wins / child.visits + C * Math.sqrt(Math.log(node.visits) / child.visits);
    if (score > bestScore) {
      bestScore = score;
      best = child;
    }
  }
  return best!;
}

function expand(node: MCTSNode): MCTSNode {
  const idx = Math.floor(Math.random() * node.untriedMoves.length);
  const move = node.untriedMoves.splice(idx, 1)[0];
  const newState = applyMove(node.state, move);
  const child = createNode(newState, move, node);
  node.children.push(child);
  return child;
}

export function evaluateBoard(board: Board): number {
  let score = 0;
  for (const row of board) {
    for (const sq of row) {
      if (sq === null) continue;
      if (sq.color === 'black') {
        score += sq.type === 'king' ? 1.5 : 1;
      } else {
        score += sq.type === 'king' ? -1.5 : -1;
      }
    }
  }
  return score;
}

function simulate(state: GameState): number {
  let current = state;
  while (current.status === 'ongoing' && current.moveCount <= 80) {
    const moves = getLegalMoves(current);
    if (moves.length === 0) break;
    const move = moves[Math.floor(Math.random() * moves.length)];
    current = applyMove(current, move);
  }
  if (current.status === 'black') return 1;
  if (current.status === 'red') return -1;
  if (current.status === 'draw') return 0;
  // Evaluate board if game not concluded
  const score = evaluateBoard(current.board);
  if (score > 0) return 1;
  if (score < 0) return -1;
  return 0;
}

function backpropagate(node: MCTSNode | null, result: number): void {
  let current = node;
  while (current !== null) {
    current.visits += 1;
    current.wins += result;
    current = current.parent;
  }
}

export class MCTSStrategy implements Strategy {
  name = 'MCTS';

  selectMove(state: GameState): Move {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const _proc: any = typeof globalThis !== 'undefined' ? (globalThis as any).process : null;
    const numSims: number = (_proc?.env?.MCTS_SIMS ? Math.min(parseInt(_proc.env.MCTS_SIMS, 10), SIMULATIONS) : null) ?? SIMULATIONS;

    const root = createNode(state, null, null);

    for (let i = 0; i < numSims; i++) {
      // Selection
      let node = root;
      while (node.untriedMoves.length === 0 && node.children.length > 0) {
        node = selectChild(node);
      }

      // Expansion
      if (node.untriedMoves.length > 0) {
        node = expand(node);
      }

      // Simulation
      const result = simulate(node.state);

      // Backpropagation
      backpropagate(node, result);
    }

    // Pick child with most visits
    let bestChild: MCTSNode | null = null;
    let mostVisits = -1;
    for (const child of root.children) {
      if (child.visits > mostVisits) {
        mostVisits = child.visits;
        bestChild = child;
      }
    }

    if (bestChild === null || bestChild.move === null) {
      // Fallback: return first legal move
      return legalMoves[0];
    }

    return bestChild.move;
  }
}
