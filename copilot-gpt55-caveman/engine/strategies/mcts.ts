import { applyMove, getLegalMoves, opponent } from '../checkers';
import type { Board, GameState, Move, Player, Strategy } from '../types';

type Node = {
  board: Board;
  playerToMove: Player;
  parent: Node | null;
  move: Move | null;
  children: Node[];
  untriedMoves: Move[];
  visits: number;
  wins: number;
};

export class MctsStrategy implements Strategy {
  name = 'Monte Carlo Tree Search';

  constructor(private readonly simulations = 1000, private readonly playoutLimit = 80) {}

  chooseMove(state: GameState, player: Player): Move | null {
    const legalMoves = getLegalMoves(state.board, player);
    if (!legalMoves.length) return null;
    const root: Node = createNode(state.board, player, null, null);

    for (let i = 0; i < this.simulations; i += 1) {
      const selected = selectNode(root);
      const expanded = expandNode(selected);
      const result = simulate(expanded.board, expanded.playerToMove, player, this.playoutLimit);
      backpropagate(expanded, result);
    }

    const bestChild = root.children.reduce((best, child) => (child.visits > best.visits ? child : best), root.children[0]);
    return bestChild?.move ?? legalMoves[0];
  }
}

function createNode(board: Board, playerToMove: Player, parent: Node | null, move: Move | null): Node {
  return { board, playerToMove, parent, move, children: [], untriedMoves: getLegalMoves(board, playerToMove), visits: 0, wins: 0 };
}

function selectNode(node: Node): Node {
  let current = node;
  while (current.untriedMoves.length === 0 && current.children.length > 0) {
    current = current.children.reduce((best, child) => (ucb(child) > ucb(best) ? child : best), current.children[0]);
  }
  return current;
}

function expandNode(node: Node): Node {
  const move = node.untriedMoves.pop();
  if (!move) return node;
  const child = createNode(applyMove(node.board, move), opponent(node.playerToMove), node, move);
  node.children.push(child);
  return child;
}

function ucb(node: Node): number {
  if (node.visits === 0) return Infinity;
  const parentVisits = Math.max(1, node.parent?.visits ?? 1);
  return node.wins / node.visits + Math.sqrt((2 * Math.log(parentVisits)) / node.visits);
}

function simulate(board: Board, playerToMove: Player, rootPlayer: Player, limit: number): number {
  let currentBoard = board;
  let currentPlayer = playerToMove;
  for (let turn = 0; turn < limit; turn += 1) {
    const moves = getLegalMoves(currentBoard, currentPlayer);
    if (!moves.length) return currentPlayer === rootPlayer ? 0 : 1;
    const move = moves[Math.floor(Math.random() * moves.length)];
    currentBoard = applyMove(currentBoard, move);
    currentPlayer = opponent(currentPlayer);
  }
  const score = evaluateBoard(currentBoard, rootPlayer);
  return score > 25 ? 1 : score < -25 ? 0 : 0.5;
}

function backpropagate(node: Node, result: number): void {
  let current: Node | null = node;
  while (current) {
    current.visits += 1;
    current.wins += result;
    current = current.parent;
  }
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const mobilityLane = col > 0 && col < 7 ? 5 : -4;
      const value = piece.king ? 160 : 100 + (piece.player === 'red' ? 7 - row : row) * 3 + mobilityLane;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}