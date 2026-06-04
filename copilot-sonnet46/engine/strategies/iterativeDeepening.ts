import { GameState, Move, Strategy, Board, Player } from '../types';
import { getLegalMoves, applyMoveToBoard } from '../gameEngine';

function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

function evaluate(board: Board, player: Player): number {
  let score = 0;
  for (const row of board) {
    for (const piece of row) {
      if (!piece) continue;
      const value = piece.type === 'king' ? 3 : 1;
      score += piece.player === player ? value : -value;
    }
  }
  return score;
}

export class IterativeDeepeningStrategy implements Strategy {
  name = 'Iterative Deepening';

  private transpositionTable: Map<string, number> = new Map();
  private timeLimit = 0;

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) throw new Error('No legal moves available');
    if (moves.length === 1) return moves[0];

    this.timeLimit = Date.now() + 2000;
    this.transpositionTable = new Map();

    let bestMove = moves[0];

    for (let depth = 1; depth <= 12; depth++) {
      if (Date.now() >= this.timeLimit) break;

      let bestScore = -Infinity;
      let depthBestMove = moves[0];

      for (const move of moves) {
        if (Date.now() >= this.timeLimit) break;
        const newBoard = applyMoveToBoard(state.board, move);
        const score = this.alphaBeta(
          newBoard,
          depth - 1,
          -Infinity,
          Infinity,
          false,
          state.currentPlayer
        );
        if (score > bestScore) {
          bestScore = score;
          depthBestMove = move;
        }
      }

      if (Date.now() < this.timeLimit) {
        bestMove = depthBestMove;
      }
    }

    return bestMove;
  }

  private alphaBeta(
    board: Board,
    depth: number,
    alpha: number,
    beta: number,
    isMax: boolean,
    rootPlayer: Player
  ): number {
    const key = JSON.stringify(board) + ':' + depth + ':' + isMax;
    if (this.transpositionTable.has(key)) {
      return this.transpositionTable.get(key)!;
    }

    if (depth === 0 || Date.now() >= this.timeLimit) {
      const score = evaluate(board, rootPlayer);
      this.transpositionTable.set(key, score);
      return score;
    }

    const currentPlayer = isMax ? rootPlayer : opponent(rootPlayer);
    const tempState: GameState = {
      board,
      currentPlayer,
      moveHistory: [],
      winner: null,
      moveCount: 0,
    };
    const moves = getLegalMoves(tempState);

    if (moves.length === 0) {
      const score = isMax ? -1000 : 1000;
      this.transpositionTable.set(key, score);
      return score;
    }

    let result: number;

    if (isMax) {
      result = -Infinity;
      for (const move of moves) {
        if (Date.now() >= this.timeLimit) break;
        const newBoard = applyMoveToBoard(board, move);
        const score = this.alphaBeta(newBoard, depth - 1, alpha, beta, false, rootPlayer);
        result = Math.max(result, score);
        alpha = Math.max(alpha, result);
        if (beta <= alpha) break;
      }
    } else {
      result = Infinity;
      for (const move of moves) {
        if (Date.now() >= this.timeLimit) break;
        const newBoard = applyMoveToBoard(board, move);
        const score = this.alphaBeta(newBoard, depth - 1, alpha, beta, true, rootPlayer);
        result = Math.min(result, score);
        beta = Math.min(beta, result);
        if (beta <= alpha) break;
      }
    }

    this.transpositionTable.set(key, result);
    return result;
  }
}
