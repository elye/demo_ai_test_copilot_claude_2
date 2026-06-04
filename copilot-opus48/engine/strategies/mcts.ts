import {
  applyMove,
  countPieces,
  getLegalMoves,
  isKing,
  opponent,
  pieceOwner,
  type Board,
  type GameState,
  type Move,
  type Player,
} from '../board.js';
import type { Strategy } from '../strategy.js';

/** Exploration constant for UCT (~sqrt(2)). */
const EXPLORATION = 1.41;

/** Maximum number of plies for a random rollout before truncation. */
const ROLLOUT_DEPTH_CAP = 60;

/** Material weights for the truncated-rollout heuristic. */
const MAN_VALUE = 1;
const KING_VALUE = 3;

interface MCTSNode {
  state: GameState;
  /** The move that led from the parent to this node (null for the root). */
  move: Move | null;
  parent: MCTSNode | null;
  children: MCTSNode[];
  /** Legal moves not yet expanded into children. */
  untried: Move[];
  visits: number;
  /** Accumulated score from the root player's perspective. */
  wins: number;
  /** Whether this node is terminal (no legal moves). */
  terminal: boolean;
}

/**
 * Self-contained material/heuristic evaluation, used to score rollouts that
 * hit the depth cap. Returns a value from `player`'s perspective: positive
 * favours `player`, negative favours the opponent.
 */
function evaluateMaterial(board: Board, player: Player): number {
  let score = 0;
  for (const rowArr of board) {
    for (const piece of rowArr) {
      const owner = pieceOwner(piece);
      if (owner === null) continue;
      const value = isKing(piece) ? KING_VALUE : MAN_VALUE;
      score += owner === player ? value : -value;
    }
  }
  return score;
}

export class MCTSStrategy implements Strategy {
  readonly name = 'MCTS';

  private readonly simulations: number;

  constructor(simulations = 1000) {
    this.simulations = simulations;
  }

  chooseMove(state: GameState, legalMoves: Move[]): Move {
    if (legalMoves.length === 1) return legalMoves[0];

    const rootPlayer = state.currentPlayer;
    const root: MCTSNode = this.makeNode(state, null, null, legalMoves);

    for (let i = 0; i < this.simulations; i++) {
      const leaf = this.select(root);
      const expanded = this.expand(leaf);
      const reward = this.simulate(expanded.state, rootPlayer);
      this.backpropagate(expanded, reward);
    }

    // Pick the child move with the highest visit count.
    let best = root.children[0];
    for (const child of root.children) {
      if (child.visits > best.visits) best = child;
    }

    const chosen = best?.move ?? legalMoves[0];
    return this.matchLegal(chosen, legalMoves);
  }

  private makeNode(
    state: GameState,
    move: Move | null,
    parent: MCTSNode | null,
    legalMoves?: Move[],
  ): MCTSNode {
    const moves = legalMoves ?? getLegalMoves(state);
    return {
      state,
      move,
      parent,
      children: [],
      untried: moves.slice(),
      visits: 0,
      wins: 0,
      terminal: moves.length === 0,
    };
  }

  /** Selection: descend via UCT until reaching an expandable or terminal node. */
  private select(node: MCTSNode): MCTSNode {
    let current = node;
    while (current.untried.length === 0 && current.children.length > 0) {
      current = this.bestUctChild(current);
    }
    return current;
  }

  private bestUctChild(node: MCTSNode): MCTSNode {
    let best = node.children[0];
    let bestScore = -Infinity;
    for (const child of node.children) {
      const exploit = child.wins / (child.visits || 1);
      const explore =
        EXPLORATION * Math.sqrt(Math.log(node.visits + 1) / (child.visits || 1));
      const score = exploit + explore;
      if (score > bestScore) {
        bestScore = score;
        best = child;
      }
    }
    return best;
  }

  /** Expansion: add one new child from the node's untried moves. */
  private expand(node: MCTSNode): MCTSNode {
    if (node.untried.length === 0) return node;
    const move = node.untried.pop() as Move;
    const nextState = applyMove(node.state, move);
    const child = this.makeNode(nextState, move, node);
    node.children.push(child);
    return child;
  }

  /**
   * Simulation: random rollout with a depth cap. If the cap is reached, the
   * leaf is scored with the material heuristic and treated as win/loss/draw.
   * Returns 1 (root player wins), 0 (loss), or 0.5 (draw).
   */
  private simulate(state: GameState, rootPlayer: Player): number {
    let current = state;
    for (let depth = 0; depth < ROLLOUT_DEPTH_CAP; depth++) {
      const moves = getLegalMoves(current);
      if (moves.length === 0) {
        // Side to move has no moves and therefore loses.
        const winner = opponent(current.currentPlayer);
        return winner === rootPlayer ? 1 : 0;
      }
      const move = moves[Math.floor(Math.random() * moves.length)];
      current = applyMove(current, move);
    }

    // Depth cap reached: evaluate with material heuristic.
    const heuristic = evaluateMaterial(current.board, rootPlayer);
    if (heuristic > 0) return 1;
    if (heuristic < 0) return 0;
    // Tie-break on raw piece count, else draw.
    const rootCount = countPieces(current.board, rootPlayer);
    const oppCount = countPieces(current.board, opponent(rootPlayer));
    if (rootCount > oppCount) return 1;
    if (rootCount < oppCount) return 0;
    return 0.5;
  }

  /** Backpropagation: update visit/win counts up to the root. */
  private backpropagate(node: MCTSNode, reward: number): void {
    let current: MCTSNode | null = node;
    while (current !== null) {
      current.visits += 1;
      current.wins += reward;
      current = current.parent;
    }
  }

  /** Ensure the returned move is reference-identical to a provided legal move. */
  private matchLegal(move: Move, legalMoves: Move[]): Move {
    for (const candidate of legalMoves) {
      if (candidate === move) return candidate;
      if (
        candidate.from.row === move.from.row &&
        candidate.from.col === move.from.col &&
        candidate.to.row === move.to.row &&
        candidate.to.col === move.to.col &&
        candidate.captures.length === move.captures.length
      ) {
        return candidate;
      }
    }
    return legalMoves[0];
  }
}
