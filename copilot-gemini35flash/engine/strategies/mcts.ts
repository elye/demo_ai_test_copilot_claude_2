import { BoardState, PlayerColor, Move, PieceType } from '../types';
import { Strategy } from '../strategy';
import { findLegalMoves, applyMove, checkWinner } from '../board';

/**
 * Board evaluation function inside the MCTS strategy file.
 * Features:
 * - Piece weight: pawn = 100, king = 175
 * - Center control bonus: central positions (rows 2-5, cols 2-5) receive +10 bounty to make the AI occupy the middle squares.
 */
export function evaluateBoard(board: BoardState, player: PlayerColor): number {
  let score = 0;
  const opponent: PlayerColor = player === 'RED' ? 'BLACK' : 'RED';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        let pieceValue = 0;
        if (piece.type === 'PAWN') {
          pieceValue = 100;
        } else if (piece.type === 'KING') {
          pieceValue = 175;
        }

        // Center control: rows 2-5 and cols 2-5
        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) {
          pieceValue += 10;
        }

        if (piece.color === player) {
          score += pieceValue;
        } else if (piece.color === opponent) {
          score -= pieceValue;
        }
      }
    }
  }

  return score;
}

interface MCTSNode {
  visitCount: number;
  winScore: number;
  parent: MCTSNode | null;
  children: MCTSNode[];
  move: Move | null;
  board: BoardState;
  turn: PlayerColor;
  untriedMoves: Move[];
}

export class MCTSStrategy implements Strategy {
  readonly name = 'MCTS';
  private readonly simulationCount: number;
  private readonly explorationConstant: number;
  private readonly maxRolloutDepth: number;

  constructor(options?: {
    simulationCount?: number;
    explorationConstant?: number;
    maxRolloutDepth?: number;
  }) {
    this.simulationCount = options?.simulationCount ?? 1000;
    this.explorationConstant = options?.explorationConstant ?? Math.SQRT2;
    this.maxRolloutDepth = options?.maxRolloutDepth ?? 40;
  }

  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    // Optimization: if only one legal move is available, return it immediately
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    const root: MCTSNode = {
      visitCount: 0,
      winScore: 0,
      parent: null,
      children: [],
      move: null,
      board: board,
      turn: turn,
      untriedMoves: [...legalMoves]
    };

    for (let i = 0; i < this.simulationCount; i++) {
      let node = root;

      // 1. Selection
      while (node.untriedMoves.length === 0 && node.children.length > 0) {
        node = this.selectBestChild(node);
      }

      // 2. Expansion
      const winnerAtNode = checkWinner(node.board, node.turn);
      if (!winnerAtNode && node.untriedMoves.length > 0) {
        node = this.expand(node);
      }

      // 3. Simulation (Rollout)
      const rolloutResult = this.simulate(node.board, node.turn);

      // 4. Backpropagation
      this.backpropagate(node, rolloutResult);
    }

    // Select the child with the highest visit count
    let bestChild: MCTSNode | null = null;
    let maxVisits = -1;
    for (const child of root.children) {
      if (child.visitCount > maxVisits) {
        maxVisits = child.visitCount;
        bestChild = child;
      } else if (child.visitCount === maxVisits && child.visitCount > 0) {
        if (bestChild && (child.winScore / child.visitCount) > (bestChild.winScore / bestChild.visitCount)) {
          bestChild = child;
        }
      }
    }

    if (bestChild && bestChild.move) {
      return bestChild.move;
    }

    // Fallback: pick the first legal move
    return legalMoves[0];
  }

  private selectBestChild(node: MCTSNode): MCTSNode {
    let bestChild: MCTSNode | null = null;
    let bestUCB = -Infinity;

    for (const child of node.children) {
      const ucb = this.getUCB1(child);
      if (ucb > bestUCB) {
        bestUCB = ucb;
        bestChild = child;
      }
    }

    return bestChild || node;
  }

  private getUCB1(node: MCTSNode): number {
    if (node.visitCount === 0) {
      return Infinity;
    }
    const parent = node.parent;
    if (!parent || parent.visitCount === 0) {
      return node.winScore / node.visitCount;
    }
    return (
      node.winScore / node.visitCount +
      this.explorationConstant * Math.sqrt(Math.log(parent.visitCount) / node.visitCount)
    );
  }

  private expand(node: MCTSNode): MCTSNode {
    const moveIndex = Math.floor(Math.random() * node.untriedMoves.length);
    const move = node.untriedMoves.splice(moveIndex, 1)[0];

    const nextBoard = applyMove(node.board, move);
    const nextTurn = node.turn === 'RED' ? 'BLACK' : 'RED';

    const child: MCTSNode = {
      visitCount: 0,
      winScore: 0,
      parent: node,
      children: [],
      move: move,
      board: nextBoard,
      turn: nextTurn,
      untriedMoves: findLegalMoves(nextBoard, nextTurn)
    };

    node.children.push(child);
    return child;
  }

  private simulate(board: BoardState, startTurn: PlayerColor): PlayerColor | 'DRAW' {
    let currentBoard = board;
    let turn = startTurn;
    let depth = 0;

    while (depth < this.maxRolloutDepth) {
      const winner = checkWinner(currentBoard, turn);
      if (winner) {
        return winner;
      }

      const legalMoves = findLegalMoves(currentBoard, turn);
      if (legalMoves.length === 0) {
        return turn === 'RED' ? 'BLACK' : 'RED';
      }

      const move = legalMoves[Math.floor(Math.random() * legalMoves.length)];
      currentBoard = applyMove(currentBoard, move);
      turn = turn === 'RED' ? 'BLACK' : 'RED';
      depth++;
    }

    // Rollout limit reached; use board evaluation
    const score = evaluateBoard(currentBoard, 'RED');
    if (score > 10) {
      return 'RED';
    } else if (score < -10) {
      return 'BLACK';
    } else {
      return 'DRAW';
    }
  }

  private backpropagate(node: MCTSNode, winner: PlayerColor | 'DRAW'): void {
    let curr: MCTSNode | null = node;
    while (curr !== null) {
      curr.visitCount++;
      if (curr.parent !== null) {
        const parentTurn = curr.parent.turn;
        if (winner === 'DRAW') {
          curr.winScore += 0.5;
        } else if (winner === parentTurn) {
          curr.winScore += 1.0;
        }
      }
      curr = curr.parent;
    }
  }
}
