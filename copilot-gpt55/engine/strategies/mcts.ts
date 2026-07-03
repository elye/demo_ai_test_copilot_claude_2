import { applyMove, getLegalMoves, opponent } from '../board';
import type { Board, GameState, Move, Player, Strategy } from '../types';

interface Node {
  state: GameState;
  move: Move | null;
  parent: Node | null;
  children: Node[];
  untriedMoves: Move[];
  visits: number;
  wins: number;
}

export class MCTSStrategy implements Strategy {
  readonly name = 'Monte Carlo Tree Search';

  constructor(private readonly simulations = 1000, private readonly rolloutDepth = 80) {}

  chooseMove(state: GameState): Move | null {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      return null;
    }
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    const rootPlayer = state.currentPlayer;
    const root: Node = {
      state,
      move: null,
      parent: null,
      children: [],
      untriedMoves: [...legalMoves],
      visits: 0,
      wins: 0,
    };

    for (let simulation = 0; simulation < this.simulations; simulation += 1) {
      const selected = selectNode(root);
      const expanded = expandNode(selected);
      const winner = rollout(expanded.state, rootPlayer, this.rolloutDepth);
      backpropagate(expanded, scoreWinner(winner, rootPlayer));
    }

    return root.children.sort((left, right) => right.visits - left.visits)[0]?.move ?? legalMoves[0];
  }
}

function selectNode(node: Node): Node {
  let current = node;
  while (current.untriedMoves.length === 0 && current.children.length > 0) {
    current = current.children.reduce((best, child) => uct(child) > uct(best) ? child : best);
  }
  return current;
}

function expandNode(node: Node): Node {
  if (node.untriedMoves.length === 0) {
    return node;
  }

  const move = node.untriedMoves.splice(Math.floor(Math.random() * node.untriedMoves.length), 1)[0];
  const state = applyMove(node.state, move);
  const child: Node = {
    state,
    move,
    parent: node,
    children: [],
    untriedMoves: getLegalMoves(state),
    visits: 0,
    wins: 0,
  };
  node.children.push(child);
  return child;
}

function rollout(initialState: GameState, rootPlayer: Player, maxDepth: number): Player | 'draw' {
  let state = initialState;
  for (let depth = 0; depth < maxDepth && !state.winner; depth += 1) {
    const legalMoves = getLegalMoves(state);
    if (legalMoves.length === 0) {
      return opponent(state.currentPlayer);
    }
    const rankedMoves = legalMoves
      .map((move) => ({ move, score: evaluateBoard(applyMove(state, move).board, state.currentPlayer) + move.captures.length * 30 }))
      .sort((left, right) => right.score - left.score);
    const topMoves = rankedMoves.slice(0, Math.min(3, rankedMoves.length));
    state = applyMove(state, topMoves[Math.floor(Math.random() * topMoves.length)].move);
  }

  if (state.winner) {
    return state.winner;
  }

  const score = evaluateBoard(state.board, rootPlayer);
  if (Math.abs(score) < 25) {
    return 'draw';
  }
  return score > 0 ? rootPlayer : opponent(rootPlayer);
}

function backpropagate(node: Node, result: number): void {
  let current: Node | null = node;
  while (current) {
    current.visits += 1;
    current.wins += result;
    current = current.parent;
  }
}

function uct(node: Node): number {
  if (node.visits === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const parentVisits = node.parent?.visits ?? 1;
  return node.wins / node.visits + Math.sqrt((2 * Math.log(parentVisits)) / node.visits);
}

function scoreWinner(winner: Player | 'draw', rootPlayer: Player): number {
  if (winner === 'draw') {
    return 0.5;
  }
  return winner === rootPlayer ? 1 : 0;
}

function evaluateBoard(board: Board, player: Player): number {
  let score = 0;
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        continue;
      }
      const homeRow = piece.player === 'red' ? 7 : 0;
      const promotionRow = piece.player === 'red' ? 0 : 7;
      const advancement = piece.kind === 'king' ? 20 : Math.abs(homeRow - row) * 6;
      const promotionPressure = piece.kind === 'man' ? (7 - Math.abs(promotionRow - row)) * 3 : 0;
      const value = (piece.kind === 'king' ? 165 : 100) + advancement + promotionPressure;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}
