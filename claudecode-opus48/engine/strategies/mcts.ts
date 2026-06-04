// Monte Carlo Tree Search (MCTS) strategy for the checkers engine.
//
// Uses the UCT (Upper Confidence bounds applied to Trees) algorithm with the
// standard four phases per iteration: selection, expansion, simulation
// (random rollout), and backpropagation. After all iterations the child of the
// root with the most visits is returned.
//
// Self-contained: imports only from the engine core (../board, ../types).
// It must NOT import from any other strategy file.

import { applyMove, getLegalMoves } from '../board';
import { Color, GameState, Move, Strategy } from '../types';

/**
 * A tiny seeded PRNG (mulberry32). Given a 32-bit seed it produces a
 * deterministic sequence of floats in [0, 1). Used so rollouts (and therefore
 * move selection) are reproducible in tests.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Exploration constant for UCT. ~sqrt(2) is the textbook value. */
const EXPLORATION = Math.SQRT2;

/** Maximum number of plies a single rollout may run before being cut off. */
const ROLLOUT_DEPTH_CAP = 100;

const MAN_VALUE = 1;
const KING_VALUE = 1.5;

/**
 * Material-based board evaluation from `color`'s perspective. Men are worth 1,
 * kings 1.5; positive means `color` is ahead.
 *
 * ROLE: When a random rollout reaches the depth cap without a terminal result,
 * we cannot declare a winner outright. Instead we use this material evaluation
 * to convert the position into a soft score in [0, 1] (see `evaluateScore`),
 * which is then backpropagated. This is more informative than scoring every
 * cut-off rollout as a flat draw (0.5), while still being cheap to compute.
 */
export function evaluate(state: GameState, color: Color): number {
  let score = 0;
  for (const row of state.board) {
    for (const cell of row) {
      if (!cell) continue;
      const value = cell.kind === 'king' ? KING_VALUE : MAN_VALUE;
      score += cell.color === color ? value : -value;
    }
  }
  return score;
}

/**
 * Map a material evaluation to a rollout score in [0, 1] from `color`'s view.
 * 0.5 is even; a material lead pushes toward 1, a deficit toward 0. Used only
 * when a rollout hits the depth cap (no terminal outcome reached).
 */
function evaluateScore(state: GameState, color: Color): number {
  const material = evaluate(state, color);
  // Squash with a logistic-ish curve so large leads saturate near 0/1.
  return 1 / (1 + Math.exp(-material / 3));
}

/**
 * A node in the search tree. Each node owns a game state and tracks the move
 * that led to it from its parent, the moves not yet expanded into children,
 * its children, and the visit/win statistics used by UCT.
 */
class Node {
  readonly state: GameState;
  readonly parent: Node | null;
  /** The move (in the parent's state) that produced this node. */
  readonly move: Move | null;
  /** Legal moves from this node not yet turned into child nodes. */
  untried: Move[];
  readonly children: Node[] = [];
  visits = 0;
  /** Accumulated reward from the perspective of the ROOT player. */
  wins = 0;

  constructor(state: GameState, parent: Node | null, move: Move | null) {
    this.state = state;
    this.parent = parent;
    this.move = move;
    this.untried = getLegalMoves(state);
  }

  isFullyExpanded(): boolean {
    return this.untried.length === 0;
  }

  isTerminal(): boolean {
    return this.untried.length === 0 && this.children.length === 0;
  }
}

/**
 * MCTS strategy. By default runs 1000 simulations per move; pass a smaller
 * `simulations` count for fast tests. Pass a numeric `seed` for a deterministic
 * rollout PRNG (reproducible move selection); with no seed it uses Math.random.
 */
export class MCTSStrategy implements Strategy {
  readonly name = 'MCTS';

  private readonly simulations: number;
  private readonly rng: () => number;

  constructor(simulations = 1000, seed?: number) {
    this.simulations = simulations;
    this.rng = seed === undefined ? Math.random : mulberry32(seed);
  }

  chooseMove(state: GameState): Move {
    const rootMoves = getLegalMoves(state);
    if (rootMoves.length === 0) {
      throw new Error('MCTSStrategy.chooseMove: no legal moves available');
    }
    // Trivial shortcut: a single legal move needs no search.
    if (rootMoves.length === 1) {
      return rootMoves[0];
    }

    const rootColor = state.turn;
    const root = new Node(state, null, null);

    for (let i = 0; i < this.simulations; i++) {
      // 1. Selection: descend via UCT until we reach a node that is either
      //    not fully expanded or terminal.
      let node = root;
      while (node.isFullyExpanded() && node.children.length > 0) {
        node = this.selectUCT(node);
      }

      // 2. Expansion: if the node has untried moves, expand one of them.
      if (node.untried.length > 0) {
        const idx = Math.floor(this.rng() * node.untried.length);
        const move = node.untried.splice(Math.min(idx, node.untried.length - 1), 1)[0];
        const childState = applyMove(node.state, move);
        const child = new Node(childState, node, move);
        node.children.push(child);
        node = child;
      }

      // 3. Simulation: random rollout from the (possibly new) node.
      const reward = this.rollout(node.state, rootColor);

      // 4. Backpropagation: push the reward up to the root.
      this.backpropagate(node, reward);
    }

    // Choose the most-visited child of the root (robust child).
    let best = root.children[0];
    for (const child of root.children) {
      if (child.visits > best.visits) best = child;
    }
    // best.move is non-null for any root child.
    return best.move as Move;
  }

  /** UCT child selection: balance exploitation (win rate) and exploration. */
  private selectUCT(node: Node): Node {
    let best = node.children[0];
    let bestValue = -Infinity;
    const logN = Math.log(node.visits || 1);
    for (const child of node.children) {
      const exploit = child.wins / child.visits;
      const explore = EXPLORATION * Math.sqrt(logN / child.visits);
      const value = exploit + explore;
      if (value > bestValue) {
        bestValue = value;
        best = child;
      }
    }
    return best;
  }

  /**
   * Random playout from `state` until a terminal position (the side to move has
   * no legal moves and loses) or the depth cap is reached.
   *
   * Returns the reward from `rootColor`'s perspective:
   *  - 1   win for rootColor
   *  - 0   loss for rootColor
   *  - 0.5-ish soft score from material when the depth cap is hit (draw/timeout)
   */
  private rollout(state: GameState, rootColor: Color): number {
    let current = state;
    for (let ply = 0; ply < ROLLOUT_DEPTH_CAP; ply++) {
      const moves = getLegalMoves(current);
      if (moves.length === 0) {
        // Side to move has no moves => it loses; the other side wins.
        const winner: Color = current.turn === 'red' ? 'black' : 'red';
        return winner === rootColor ? 1 : 0;
      }
      const idx = Math.floor(this.rng() * moves.length);
      const move = moves[Math.min(idx, moves.length - 1)];
      current = applyMove(current, move);
    }
    // Depth cap hit: no terminal outcome. Score via material evaluation.
    return evaluateScore(current, rootColor);
  }

  /** Propagate a rollout reward (root perspective) up to the root. */
  private backpropagate(node: Node | null, reward: number): void {
    let current = node;
    while (current !== null) {
      current.visits += 1;
      current.wins += reward;
      current = current.parent;
    }
  }
}
