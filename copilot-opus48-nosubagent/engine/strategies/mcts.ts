import { applyMove, generateMoves, opponent } from "../board";
import { Board } from "../board";
import { Cell, Move, Player, Strategy } from "../types";

const EXPLORATION = Math.SQRT2;
const SIMULATIONS = 1000;
const PLAYOUT_CAP = 120;

interface MctsNode {
  board: Board;
  toMove: Player;
  parent: MctsNode | null;
  /** The move (from the parent) that produced this node. */
  move: Move | null;
  untried: Move[];
  children: MctsNode[];
  visits: number;
  /** Total reward accumulated, scored from the ROOT player's perspective. */
  reward: number;
  terminalWinner: Player | null | undefined; // undefined = not terminal
}

/**
 * Monte Carlo Tree Search — 1000 simulations per move using UCT selection and
 * uniform-random playouts.
 *
 * Self-contained evaluation: terminal positions score win/loss/draw directly;
 * playouts that hit the depth cap are scored by a light material heuristic so
 * long games still yield a useful signal.
 */
export class MctsStrategy implements Strategy {
  readonly name = "MCTS";
  private readonly simulations = SIMULATIONS;

  /** Material-balance fallback for truncated playouts, in [-1, 1]. */
  private evaluate(board: Board, forPlayer: Player): number {
    let mine = 0;
    let theirs = 0;
    for (let i = 0; i < 64; i++) {
      const c = board.cells[i] as Cell;
      if (c === Cell.Empty) continue;
      const value =
        c === Cell.RedKing || c === Cell.BlackKing ? 1.6 : 1.0;
      const owner: Player =
        c === Cell.RedMan || c === Cell.RedKing ? "red" : "black";
      if (owner === forPlayer) mine += value;
      else theirs += value;
    }
    const total = mine + theirs;
    if (total === 0) return 0;
    return (mine - theirs) / total;
  }

  chooseMove(board: Board, player: Player): Move {
    const root: MctsNode = this.makeNode(board, player, null, null);
    if (root.untried.length === 1) return root.untried[0];

    for (let s = 0; s < this.simulations; s++) {
      let node = root;

      // 1. Selection — descend fully expanded nodes by UCT.
      while (node.untried.length === 0 && node.children.length > 0) {
        node = this.bestUct(node);
      }

      // 2. Expansion — add one new child.
      if (node.untried.length > 0) {
        const move = node.untried.pop()!;
        const childBoard = applyMove(node.board, move);
        const child = this.makeNode(
          childBoard,
          opponent(node.toMove),
          node,
          move,
        );
        node.children.push(child);
        node = child;
      }

      // 3. Simulation — random playout from this node.
      const reward = this.playout(node, player);

      // 4. Backpropagation.
      for (let n: MctsNode | null = node; n !== null; n = n.parent) {
        n.visits++;
        n.reward += reward;
      }
    }

    // Choose the most-visited child (robust choice).
    let best = root.children[0];
    for (const c of root.children) {
      if (c.visits > best.visits) best = c;
    }
    return best.move!;
  }

  private makeNode(
    board: Board,
    toMove: Player,
    parent: MctsNode | null,
    move: Move | null,
  ): MctsNode {
    const moves = generateMoves(board, toMove);
    return {
      board,
      toMove,
      parent,
      move,
      untried: moves,
      children: [],
      visits: 0,
      reward: 0,
      terminalWinner: moves.length === 0 ? opponent(toMove) : undefined,
    };
  }

  private bestUct(node: MctsNode): MctsNode {
    let best = node.children[0];
    let bestScore = -Infinity;
    const logN = Math.log(node.visits + 1);
    for (const c of node.children) {
      // Reward is stored from the root player's perspective. The side moving
      // at `node` wants to maximise reward when it is the root player, and
      // minimise it otherwise.
      const mean = c.reward / (c.visits || 1);
      const oriented = node.toMove === this.rootPlayer(node) ? mean : -mean;
      const uct =
        oriented + EXPLORATION * Math.sqrt(logN / (c.visits || 1));
      if (uct > bestScore) {
        bestScore = uct;
        best = c;
      }
    }
    return best;
  }

  private rootPlayer(node: MctsNode): Player {
    let n = node;
    while (n.parent) n = n.parent;
    return n.toMove;
  }

  /** Random playout returning reward in [-1, 1] from `rootPlayer`'s view. */
  private playout(node: MctsNode, rootPlayer: Player): number {
    if (node.terminalWinner !== undefined) {
      return node.terminalWinner === rootPlayer
        ? 1
        : node.terminalWinner === null
          ? 0
          : -1;
    }

    let board = node.board;
    let toMove = node.toMove;
    for (let depth = 0; depth < PLAYOUT_CAP; depth++) {
      const moves = generateMoves(board, toMove);
      if (moves.length === 0) {
        return opponent(toMove) === rootPlayer ? 1 : -1;
      }
      const m = moves[(Math.random() * moves.length) | 0];
      board = applyMove(board, m);
      toMove = opponent(toMove);
    }
    // Truncated: judge by material.
    return this.evaluate(board, rootPlayer);
  }
}

export default MctsStrategy;
