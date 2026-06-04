import type { Strategy } from '../strategy.js';
import type { GameState, Move, Player, PieceType, Board } from '../types.js';
import { getLegalMoves, applyMove, getOpponent, getPieceCounts } from '../board.js';

const enum TTFlag {
  EXACT = 0,
  LOWER_BOUND = 1,
  UPPER_BOUND = 2,
}

interface TTEntry {
  depth: number;
  score: number;
  flag: TTFlag;
  bestMove: Move | null;
}

const TIME_LIMIT_MS = 2000;

export class IterativeDeepeningStrategy implements Strategy {
  readonly name = 'Iterative Deepening';

  private transpositionTable: Map<string, TTEntry> = new Map();
  private timeExpired = false;
  private deadline = 0;

  pickMove(state: GameState, player: Player, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    this.transpositionTable.clear();
    this.timeExpired = false;
    this.deadline = Date.now() + TIME_LIMIT_MS;

    let bestMove: Move = legalMoves[0];
    let depth = 1;

    while (!this.timeExpired) {
      const result = this.searchRoot(state, player, legalMoves, depth);
      if (!this.timeExpired && result !== null) {
        bestMove = result;
      }
      depth++;
      if (depth > 50) break; // safety cap
    }

    return bestMove;
  }

  private checkTime(): boolean {
    if (Date.now() >= this.deadline) {
      this.timeExpired = true;
    }
    return this.timeExpired;
  }

  private searchRoot(
    state: GameState,
    player: Player,
    legalMoves: Move[],
    depth: number,
  ): Move | null {
    let alpha = -Infinity;
    const beta = Infinity;
    let bestMove: Move | null = null;

    const orderedMoves = this.orderMoves(state, legalMoves);

    for (const move of orderedMoves) {
      if (this.checkTime()) return null;

      const newState = applyMove(state, move);
      const score = -this.alphaBeta(newState, depth - 1, -beta, -alpha, player);

      if (this.timeExpired) return null;

      if (score > alpha) {
        alpha = score;
        bestMove = move;
      }
    }

    if (bestMove !== null) {
      const key = this.hashState(state);
      this.transpositionTable.set(key, {
        depth,
        score: alpha,
        flag: TTFlag.EXACT,
        bestMove,
      });
    }

    return bestMove;
  }

  private alphaBeta(
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    rootPlayer: Player,
  ): number {
    if (this.checkTime()) return 0;

    const key = this.hashState(state);
    const ttEntry = this.transpositionTable.get(key);

    if (ttEntry && ttEntry.depth >= depth) {
      if (ttEntry.flag === TTFlag.EXACT) return ttEntry.score;
      if (ttEntry.flag === TTFlag.LOWER_BOUND) alpha = Math.max(alpha, ttEntry.score);
      if (ttEntry.flag === TTFlag.UPPER_BOUND) beta = Math.min(beta, ttEntry.score);
      if (alpha >= beta) return ttEntry.score;
    }

    const moves = getLegalMoves(state);

    if (moves.length === 0) {
      // Current player loses
      return state.currentPlayer === rootPlayer ? -10000 - depth : 10000 + depth;
    }

    if (depth <= 0) {
      return this.evaluate(state, rootPlayer);
    }

    const orderedMoves = this.orderMoves(state, moves);
    let bestScore = -Infinity;
    let bestMove: Move | null = null;
    let flag: TTFlag = TTFlag.UPPER_BOUND;

    for (const move of orderedMoves) {
      if (this.checkTime()) return 0;

      const newState = applyMove(state, move);
      const score = -this.alphaBeta(newState, depth - 1, -beta, -alpha, rootPlayer);

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }

      if (score > alpha) {
        alpha = score;
        flag = TTFlag.EXACT;
      }

      if (alpha >= beta) {
        flag = TTFlag.LOWER_BOUND;
        break;
      }
    }

    this.transpositionTable.set(key, {
      depth,
      score: bestScore,
      flag,
      bestMove,
    });

    return bestScore;
  }

  private evaluate(state: GameState, rootPlayer: Player): number {
    const counts = getPieceCounts(state.board);
    const opponent = getOpponent(rootPlayer);

    const myMen = rootPlayer === 'red' ? counts.red - counts.redKings : counts.black - counts.blackKings;
    const myKings = rootPlayer === 'red' ? counts.redKings : counts.blackKings;
    const oppMen = opponent === 'red' ? counts.red - counts.redKings : counts.black - counts.blackKings;
    const oppKings = opponent === 'red' ? counts.redKings : counts.blackKings;

    // Material: men=1, kings=3
    const materialScore = (myMen + myKings * 3) - (oppMen + oppKings * 3);

    // Center control
    let centerScore = 0;
    for (let row = 2; row < 6; row++) {
      for (let col = 2; col < 6; col++) {
        const piece = state.board[row][col];
        if (piece) {
          if (piece.player === rootPlayer) centerScore += 2;
          else centerScore -= 2;
        }
      }
    }

    // Advancement
    let advancementScore = 0;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (!piece || piece.type === 'king') continue;
        if (piece.player === rootPlayer) {
          advancementScore += rootPlayer === 'red' ? (7 - row) : row;
        } else {
          advancementScore -= piece.player === 'red' ? (7 - row) : row;
        }
      }
    }

    // Mobility
    const myMobility = getLegalMoves(state).length;

    return materialScore * 100 + centerScore * 10 + advancementScore * 3 + myMobility * 5;
  }

  private orderMoves(state: GameState, moves: Move[]): Move[] {
    const key = this.hashState(state);
    const ttEntry = this.transpositionTable.get(key);
    const ttBestMove = ttEntry?.bestMove;

    return [...moves].sort((a, b) => {
      // TT best move first
      if (ttBestMove) {
        const aIsTT = a.from.row === ttBestMove.from.row && a.from.col === ttBestMove.from.col &&
          a.to.row === ttBestMove.to.row && a.to.col === ttBestMove.to.col;
        const bIsTT = b.from.row === ttBestMove.from.row && b.from.col === ttBestMove.from.col &&
          b.to.row === ttBestMove.to.row && b.to.col === ttBestMove.to.col;
        if (aIsTT) return -1;
        if (bIsTT) return 1;
      }
      // Captures first
      return b.jumps.length - a.jumps.length;
    });
  }

  private hashState(state: GameState): string {
    let hash = state.currentPlayer;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const p = state.board[row][col];
        if (p) {
          hash += `${row}${col}${p.player[0]}${p.type[0]}`;
        }
      }
    }
    return hash;
  }
}
