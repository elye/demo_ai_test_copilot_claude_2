import { BoardState, PlayerColor, Move, Position } from '../types';
import { Strategy } from '../strategy';
import { findLegalMoves, applyMove, checkWinner } from '../board';

/**
 * Board evaluation function inside the iterative deepening strategy file itself.
 * Features:
 * - Piece weight: pawn = 100, king = 175
 * - Center control bonus: central positions (rows 2-5, cols 2-5) receive +15 bounty.
 * - Home-row protection: pieces on the home row (row 7 for RED, row 0 for BLACK) receive +20 bonus.
 * - Pawn advancement: pawns that have advanced closer to promotion receive a progression bonus (+5 per row advanced).
 * - Side safety: pieces on the edges (col 0 or col 7) cannot be captured/stay along sides, getting +10 bonus.
 */
export function evaluateBoard(board: BoardState, player: PlayerColor): number {
  let score = 0;
  const opponent: PlayerColor = player === 'RED' ? 'BLACK' : 'RED';

  const PAWN_VALUE = 100;
  const KING_VALUE = 175;
  const CENTER_BONUS = 15;
  const BACK_ROW_BONUS = 20;
  const SIDE_BONUS = 10;
  const PROMOTION_PATH_BONUS = 5;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        let pieceValue = 0;
        if (piece.type === 'PAWN') {
          pieceValue = PAWN_VALUE;
          // Pawn progression bonus closer to coronation
          if (piece.color === 'RED') {
            pieceValue += (7 - r) * PROMOTION_PATH_BONUS;
          } else {
            pieceValue += r * PROMOTION_PATH_BONUS;
          }
        } else if (piece.type === 'KING') {
          pieceValue = KING_VALUE;
        }

        // Center control: rows 2-5 and cols 2-5
        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) {
          pieceValue += CENTER_BONUS;
        }

        // Back-row protection
        if (piece.color === 'RED' && r === 7) {
          pieceValue += BACK_ROW_BONUS;
        } else if (piece.color === 'BLACK' && r === 0) {
          pieceValue += BACK_ROW_BONUS;
        }

        // Side/edge safety
        if (c === 0 || c === 7) {
          pieceValue += SIDE_BONUS;
        }

        // Accumulate score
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

interface TTEntry {
  score: number;
  depth: number;
  bestMove: Move | null;
  flag: 'EXACT' | 'ALPHA' | 'BETA';
}

export class IterativeDeepeningStrategy implements Strategy {
  readonly name = 'Iterative Deepening';
  
  // Time limit for search in milliseconds
  public timeLimit = 2000;

  // Maximum search depth to prevent infinite loops and speed up simple situations
  public maxDepth = 10;
  
  // Transposition table map
  private transpositionTable = new Map<string, TTEntry>();

  constructor() {}

  /**
   * Helper to check the transposition table cache usage in unit tests.
   */
  getCacheSize(): number {
    return this.transpositionTable.size;
  }

  /**
   * Clears the transposition table cache.
   */
  clearCache(): void {
    this.transpositionTable.clear();
  }

  private serializeBoard(board: BoardState): string {
    let result = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece) {
          result += '.';
        } else {
          const char = piece.color === 'RED' ? 'R' : 'B';
          result += piece.type === 'KING' ? char.toLowerCase() : char;
        }
      }
    }
    return result;
  }

  private arePositionsEqual(p1: Position, p2: Position): boolean {
    return p1.row === p2.row && p1.col === p2.col;
  }

  private areMovesEqual(m1: Move, m2: Move): boolean {
    if (!m1 || !m2) return false;
    return this.arePositionsEqual(m1.from, m2.from) && this.arePositionsEqual(m1.to, m2.to);
  }

  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    // Always check for trivial absolute choice
    if (legalMoves.length === 1) {
      return legalMoves[0];
    }

    // We clear transposition table at the start of each move computation
    // to search with fresh state and avoid memory bloat.
    this.clearCache();

    const startTime = Date.now();
    const timeLimit = this.timeLimit;
    let bestMoveOfAll: Move | null = null;
    let depth = 1;

    while (true) {
      if (depth > this.maxDepth) {
        break;
      }

      const elapsed = Date.now() - startTime;
      if (elapsed >= timeLimit) {
        break;
      }

      try {
        const move = this.searchAtDepth(board, turn, legalMoves, depth, startTime, timeLimit);
        bestMoveOfAll = move;
        depth++;
      } catch (err: any) {
        if (err.message === 'Timeout') {
          break;
        } else {
          throw err;
        }
      }
    }

    return bestMoveOfAll || legalMoves[0];
  }

  private searchAtDepth(
    board: BoardState,
    turn: PlayerColor,
    legalMoves: Move[],
    depth: number,
    startTime: number,
    timeLimit: number
  ): Move {
    const rootPlayer = turn;
    let bestMove: Move | null = null;
    let alpha = -Infinity;
    const beta = Infinity;

    // Node ordering at root:
    const orderedMoves = [...legalMoves];
    const key = this.serializeBoard(board) + ':' + turn;
    const entry = this.transpositionTable.get(key);
    if (entry && entry.bestMove) {
      const idx = orderedMoves.findIndex(m => this.areMovesEqual(m, entry.bestMove!));
      if (idx > 0) {
        const [m] = orderedMoves.splice(idx, 1);
        orderedMoves.unshift(m);
      }
    }

    const nodesVisited = { count: 0 };

    for (const move of orderedMoves) {
      if (Date.now() - startTime >= timeLimit) {
        throw new Error('Timeout');
      }

      const nextBoard = applyMove(board, move);
      const nextPlayer: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

      const value = this.alphabeta(
        nextBoard,
        depth - 1,
        alpha,
        beta,
        false,
        nextPlayer,
        rootPlayer,
        startTime,
        timeLimit,
        nodesVisited
      );

      if (value > alpha) {
        alpha = value;
        bestMove = move;
      }
    }

    if (bestMove) {
      this.transpositionTable.set(key, {
        score: alpha,
        depth,
        bestMove,
        flag: 'EXACT'
      });
    }

    return bestMove || legalMoves[0];
  }

  private alphabeta(
    board: BoardState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    currentTurn: PlayerColor,
    rootPlayer: PlayerColor,
    startTime: number,
    timeLimit: number,
    nodesVisited: { count: number }
  ): number {
    nodesVisited.count++;
    if (nodesVisited.count % 100 === 0) {
      if (Date.now() - startTime >= timeLimit) {
        throw new Error('Timeout');
      }
    }

    const opponentOfRoot: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

    // Verify terminal state
    const winner = checkWinner(board, currentTurn);
    if (winner) {
      if (winner === rootPlayer) {
        return 1000000 - (100 - depth); // Prefer faster win
      } else if (winner === opponentOfRoot) {
        return -1000000 + (100 - depth); // Delay loss
      } else {
        return 0; // Draw
      }
    }

    if (depth === 0) {
      return evaluateBoard(board, rootPlayer);
    }

    const key = this.serializeBoard(board) + ':' + currentTurn;
    const entry = this.transpositionTable.get(key);
    let ttMove: Move | null = null;
    
    if (entry) {
      ttMove = entry.bestMove;
      if (entry.depth >= depth) {
        if (entry.flag === 'EXACT') {
          return entry.score;
        } else if (entry.flag === 'ALPHA' && entry.score <= alpha) {
          return entry.score;
        } else if (entry.flag === 'BETA' && entry.score >= beta) {
          return entry.score;
        }
      }
    }

    const legalMoves = findLegalMoves(board, currentTurn);
    if (legalMoves.length === 0) {
      // No legal moves: opponent wins
      const nextWinner = currentTurn === 'RED' ? 'BLACK' : 'RED';
      if (nextWinner === rootPlayer) {
        return 1000000 - (100 - depth);
      } else {
        return -1000000 + (100 - depth);
      }
    }

    // Node ordering
    const orderedMoves = [...legalMoves];
    if (ttMove) {
      const idx = orderedMoves.findIndex(m => this.areMovesEqual(m, ttMove!));
      if (idx > 0) {
        const [m] = orderedMoves.splice(idx, 1);
        orderedMoves.unshift(m);
      }
    }

    const nextTurn: PlayerColor = currentTurn === 'RED' ? 'BLACK' : 'RED';
    let bestLocalMove: Move | null = null;

    if (isMaximizing) {
      let maxEval = -Infinity;
      const originalAlpha = alpha;
      for (const move of orderedMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.alphabeta(
          nextBoard,
          depth - 1,
          alpha,
          beta,
          false,
          nextTurn,
          rootPlayer,
          startTime,
          timeLimit,
          nodesVisited
        );
        if (evaluation > maxEval) {
          maxEval = evaluation;
          bestLocalMove = move;
        }
        alpha = Math.max(alpha, evaluation);
        if (beta <= alpha) {
          break; // Beta cut-off
        }
      }

      let flag: 'EXACT' | 'ALPHA' | 'BETA' = 'EXACT';
      if (maxEval <= originalAlpha) {
        flag = 'ALPHA';
      } else if (maxEval >= beta) {
        flag = 'BETA';
      }
      this.transpositionTable.set(key, { score: maxEval, depth, bestMove: bestLocalMove, flag });
      return maxEval;
    } else {
      let minEval = Infinity;
      const originalBeta = beta;
      for (const move of orderedMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.alphabeta(
          nextBoard,
          depth - 1,
          alpha,
          beta,
          true,
          nextTurn,
          rootPlayer,
          startTime,
          timeLimit,
          nodesVisited
        );
        if (evaluation < minEval) {
          minEval = evaluation;
          bestLocalMove = move;
        }
        beta = Math.min(beta, evaluation);
        if (beta <= alpha) {
          break; // Alpha/Beta cut-off
        }
      }

      let flag: 'EXACT' | 'ALPHA' | 'BETA' = 'EXACT';
      if (minEval >= originalBeta) {
        flag = 'BETA';
      } else if (minEval <= alpha) {
        flag = 'ALPHA';
      }
      this.transpositionTable.set(key, { score: minEval, depth, bestMove: bestLocalMove, flag });
      return minEval;
    }
  }
}
