import type { Strategy } from '../strategy.js';
import type { GameState, Move, Player } from '../types.js';
import { getLegalMoves, applyMove, getOpponent, cloneGameState, getPieceCounts } from '../board.js';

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
  const legalMoves = getLegalMoves(state);
  return {
    state,
    move,
    parent,
    children: [],
    wins: 0,
    visits: 0,
    untriedMoves: [...legalMoves],
  };
}

function ucb1(node: MCTSNode, parentVisits: number, explorationConstant: number): number {
  if (node.visits === 0) return Infinity;
  return (node.wins / node.visits) + explorationConstant * Math.sqrt(Math.log(parentVisits) / node.visits);
}

function evaluateBoard(state: GameState, perspectivePlayer: Player): number {
  const counts = getPieceCounts(state.board);
  const myPieces = perspectivePlayer === 'red' ? counts.red : counts.black;
  const oppPieces = perspectivePlayer === 'red' ? counts.black : counts.red;
  return myPieces - oppPieces;
}

export class MCTSStrategy implements Strategy {
  readonly name = 'MCTS';
  private readonly simulations: number;
  private readonly explorationConstant: number;
  private readonly maxRolloutDepth: number;

  constructor(simulations = 1000, explorationConstant = Math.SQRT2, maxRolloutDepth = 100) {
    this.simulations = simulations;
    this.explorationConstant = explorationConstant;
    this.maxRolloutDepth = maxRolloutDepth;
  }

  pickMove(state: GameState, player: Player, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    const root = createNode(cloneGameState(state), null, null);

    for (let i = 0; i < this.simulations; i++) {
      let node = this.select(root);
      node = this.expand(node);
      const result = this.rollout(node.state, player);
      this.backpropagate(node, result);
    }

    let bestChild: MCTSNode | null = null;
    let bestVisits = -1;
    for (const child of root.children) {
      if (child.visits > bestVisits) {
        bestVisits = child.visits;
        bestChild = child;
      }
    }

    return bestChild!.move!;
  }

  private select(node: MCTSNode): MCTSNode {
    while (node.untriedMoves.length === 0 && node.children.length > 0) {
      let bestChild: MCTSNode | null = null;
      let bestUcb = -Infinity;
      for (const child of node.children) {
        const ucbValue = ucb1(child, node.visits, this.explorationConstant);
        if (ucbValue > bestUcb) {
          bestUcb = ucbValue;
          bestChild = child;
        }
      }
      node = bestChild!;
    }
    return node;
  }

  private expand(node: MCTSNode): MCTSNode {
    if (node.untriedMoves.length === 0) {
      return node;
    }

    const moveIndex = Math.floor(Math.random() * node.untriedMoves.length);
    const move = node.untriedMoves[moveIndex];
    node.untriedMoves.splice(moveIndex, 1);

    const newState = applyMove(node.state, move);
    const child = createNode(newState, move, node);
    node.children.push(child);
    return child;
  }

  private rollout(state: GameState, perspectivePlayer: Player): number {
    let rolloutState = cloneGameState(state);

    for (let depth = 0; depth < this.maxRolloutDepth; depth++) {
      const moves = getLegalMoves(rolloutState);
      if (moves.length === 0) {
        return rolloutState.currentPlayer === perspectivePlayer ? 0 : 1;
      }

      const randomMove = moves[Math.floor(Math.random() * moves.length)];
      rolloutState = applyMove(rolloutState, randomMove);
    }

    const score = evaluateBoard(rolloutState, perspectivePlayer);
    if (score > 0) return 1;
    if (score < 0) return 0;
    return 0.5;
  }

  private backpropagate(node: MCTSNode | null, result: number): void {
    while (node !== null) {
      node.visits++;
      node.wins += result;
      result = 1 - result;
      node = node.parent;
    }
  }
}
