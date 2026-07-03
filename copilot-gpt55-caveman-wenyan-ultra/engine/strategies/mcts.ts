import { applyMove, cloneBoard, getLegalMoves, opponent } from '../board';
import type { BoardState, Move, Player, Strategy } from '../types';

type Node = {
  board: BoardState;
  player: Player;
  move: Move | null;
  parent: Node | null;
  children: Node[];
  untried: Move[];
  visits: number;
  wins: number;
};

export class MctsStrategy implements Strategy {
  name = 'Monte Carlo Tree Search';

  constructor(private readonly simulations = 1000) {}

  selectMove(board: BoardState, player: Player): Move | null {
    const legal = getLegalMoves(board, player);
    if (legal.length === 0) return null;
    const root: Node = { board: cloneBoard(board), player, move: null, parent: null, children: [], untried: [...legal], visits: 0, wins: 0 };

    for (let index = 0; index < this.simulations; index += 1) {
      const node = select(expand(root));
      const winner = simulate(node.board, node.player, player);
      backpropagate(node, winner === player ? 1 : winner === 'draw' ? 0.5 : 0);
    }

    evaluateBoard(board, player);
    return root.children.sort((left, right) => right.visits - left.visits)[0]?.move ?? legal[0];
  }
}

function expand(root: Node): Node {
  let node = root;
  while (node.untried.length === 0 && node.children.length > 0) node = bestUct(node);
  if (node.untried.length === 0) return node;
  const move = node.untried.splice(Math.floor(Math.random() * node.untried.length), 1)[0];
  const nextBoard = applyMove(node.board, move);
  const child: Node = { board: nextBoard, player: opponent(node.player), move, parent: node, children: [], untried: getLegalMoves(nextBoard, opponent(node.player)), visits: 0, wins: 0 };
  node.children.push(child);
  return child;
}

function select(node: Node): Node {
  return node;
}

function bestUct(node: Node): Node {
  return node.children.reduce((best, child) => {
    const uct = child.visits === 0 ? Number.POSITIVE_INFINITY : child.wins / child.visits + Math.sqrt((2 * Math.log(Math.max(1, node.visits))) / child.visits);
    const bestScore = best.visits === 0 ? Number.POSITIVE_INFINITY : best.wins / best.visits + Math.sqrt((2 * Math.log(Math.max(1, node.visits))) / best.visits);
    return uct > bestScore ? child : best;
  });
}

function simulate(board: BoardState, player: Player, root: Player): Player | 'draw' {
  let currentBoard = cloneBoard(board);
  let current = player;
  for (let turn = 0; turn < 80; turn += 1) {
    const moves = getLegalMoves(currentBoard, current);
    if (moves.length === 0) return opponent(current);
    const ordered = [...moves].sort((left, right) => rolloutScore(currentBoard, right, current, root) - rolloutScore(currentBoard, left, current, root));
    const move = Math.random() < 0.75 ? ordered[0] : ordered[Math.floor(Math.random() * ordered.length)];
    currentBoard = applyMove(currentBoard, move);
    current = opponent(current);
  }
  const score = evaluateBoard(currentBoard, root);
  if (Math.abs(score) < 0.5) return 'draw';
  return score > 0 ? root : opponent(root);
}

function backpropagate(node: Node, score: number): void {
  let current: Node | null = node;
  while (current) {
    current.visits += 1;
    current.wins += score;
    current = current.parent;
  }
}

function rolloutScore(board: BoardState, move: Move, player: Player, root: Player): number {
  return evaluateBoard(applyMove(board, move), player === root ? root : player);
}

function evaluateBoard(board: BoardState, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.cells.length; row += 1) {
    for (let col = 0; col < board.cells[row].length; col += 1) {
      const piece = board.cells[row][col];
      if (!piece) continue;
      const mobility = getLegalMoves(board, piece.player).length * 0.01;
      const value = (piece.king ? 3.2 : 1.6) + mobility;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

export const mctsStrategy = new MctsStrategy();