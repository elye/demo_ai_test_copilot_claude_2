import { BoardState, PlayerColor, Move, PieceType, Piece } from '../types';
import { Strategy } from '../strategy';
import { findLegalMoves, applyMove } from '../board';

/**
 * Explicitly defined weights for clear comments and configuration.
 * Change these values to tweak the behavior of the Heuristic Evaluator AI.
 */
export const WEIGHTS = {
  // Pawn = 100 points. Pawns are the basic units, setting the benchmark for material.
  PAWN_VALUE: 100,

  // King = 175 points. Kings can move and jump both forwards and backwards, making them nearly twice as powerful.
  KING_VALUE: 175,

  // Center Control = 15 points. Controlling the 4 central dark playable squares (rows 3 & 4, columns 2 to 5)
  // restricts the opponent's movements and establishes a strong presence in the center board.
  CENTER_CONTROL_BONUS: 15,

  // Pawn Advancement = 8 points per row advanced. This encourages pawns to march towards the opposite end
  // of the board to become Kings, adding value proportional to how close they are.
  PIECE_ADVANCEMENT_BONUS_PER_ROW: 8,

  // Back Row Protection = 25 points. Keeping pieces on the home row (row 7 for RED, row 0 for BLACK)
  // acts as a barrier preventing opponent pawns from easily crowning.
  BACK_ROW_PROTECTION_BONUS: 25,

  // Side Edge Safety = 10 points. Pieces on the vertical edges (column 0 or 7) cannot be jumped from behind/side
  // and are safe from being captured or trapped in that direction.
  SIDE_SAFETY_BONUS: 10,

  // Cooperative Defense = 5 points. A piece supported/defended from behind diagonally by a friendly piece
  // creates a cohesive structure that is much harder for the opponent to break.
  COOPERATIVE_DEFENSE_BONUS: 5,

  // Vulnerability Penalty = -30 points. A piece is penalized if the opponent has an immediate jump/capture
  // opportunity on it, prompting the AI to actively avoid losing material.
  VULNERABLE_PENALTY: -30,

  // Immediate Capture Opportunity = 15 points. Encourages the AI to notice and align itself
  // to perform jumps or setup traps in his favor.
  IMMEDIATE_CAPTURE_OPPORTUNITY_BONUS: 15
};

/**
 * Weighted Evaluation Function evaluating board state relative to a given player.
 * Sums up materials and positional heuristics for the player, subtracts those for the opponent.
 */
export function evaluateBoard(board: BoardState, player: PlayerColor): number {
  let score = 0;
  const opponent: PlayerColor = player === 'RED' ? 'BLACK' : 'RED';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        let pieceValue = 0;
        const color = piece.color;
        const oppColor: PlayerColor = color === 'RED' ? 'BLACK' : 'RED';

        // 1. Piece Count / Material Heuristics
        if (piece.type === 'PAWN') {
          pieceValue += WEIGHTS.PAWN_VALUE;

          // 3. Piece Advancement (pawns only)
          if (color === 'RED') {
            pieceValue += (7 - r) * WEIGHTS.PIECE_ADVANCEMENT_BONUS_PER_ROW;
          } else {
            pieceValue += r * WEIGHTS.PIECE_ADVANCEMENT_BONUS_PER_ROW;
          }
        } else if (piece.type === 'KING') {
          pieceValue += WEIGHTS.KING_VALUE;
        }

        // 2. Board Control / Center Control
        // Defined as black squares (r + c % 2 === 1) in rows 3-4, cols 2-5
        if (r >= 3 && r <= 4 && c >= 2 && c <= 5 && (r + c) % 2 === 1) {
          pieceValue += WEIGHTS.CENTER_CONTROL_BONUS;
        }

        // 4. Back Row Protection
        if (color === 'RED' && r === 7) {
          pieceValue += WEIGHTS.BACK_ROW_PROTECTION_BONUS;
        } else if (color === 'BLACK' && r === 0) {
          pieceValue += WEIGHTS.BACK_ROW_PROTECTION_BONUS;
        }

        // King Safety & Protection features:
        // Side Safety (Edge stability)
        if (c === 0 || c === 7) {
          pieceValue += WEIGHTS.SIDE_SAFETY_BONUS;
        }

        // Cooperative Defense (Support from friendly piece behind)
        let isDefended = false;
        if (color === 'RED') {
          const backRow = r + 1;
          if (backRow < 8) {
            if (c - 1 >= 0 && board[backRow][c - 1]?.color === 'RED') isDefended = true;
            if (c + 1 < 8 && board[backRow][c + 1]?.color === 'RED') isDefended = true;
          }
        } else {
          const backRow = r - 1;
          if (backRow >= 0) {
            if (c - 1 >= 0 && board[backRow][c - 1]?.color === 'BLACK') isDefended = true;
            if (c + 1 < 8 && board[backRow][c + 1]?.color === 'BLACK') isDefended = true;
          }
        }
        if (isDefended) {
          pieceValue += WEIGHTS.COOPERATIVE_DEFENSE_BONUS;
        }

        // 5. Vulnerable Pieces / Traps / Capture Opportunities
        // Immediate Vulnerability check
        let isVulnerable = false;
        const diagonals = [
          { dr: -1, dc: -1 },
          { dr: -1, dc: 1 },
          { dr: 1, dc: -1 },
          { dr: 1, dc: 1 }
        ];

        for (const { dr, dc } of diagonals) {
          const oppRow = r + dr;
          const oppCol = c + dc;
          const landRow = r - dr;
          const landCol = c - dc;

          // Ensure coordinates for opponent and landing squares are within bounds
          if (
            oppRow >= 0 && oppRow < 8 && oppCol >= 0 && oppCol < 8 &&
            landRow >= 0 && landRow < 8 && landCol >= 0 && landCol < 8
          ) {
            const oppPiece = board[oppRow][oppCol];
            const landPiece = board[landRow][landCol];

            if (oppPiece && oppPiece.color === oppColor && landPiece === null) {
              const stepDR = -dr; // Direction the opponent steps in during jump
              let oppCanMove = false;

              if (oppPiece.type === 'KING') {
                oppCanMove = true;
              } else if (oppPiece.type === 'PAWN') {
                if (oppColor === 'RED' && stepDR === -1) {
                  oppCanMove = true;
                } else if (oppColor === 'BLACK' && stepDR === 1) {
                  oppCanMove = true;
                }
              }

              if (oppCanMove) {
                isVulnerable = true;
                break;
              }
            }
          }
        }

        if (isVulnerable) {
          pieceValue += WEIGHTS.VULNERABLE_PENALTY;
        }

        // Immediate Capture Opportunity check
        let canCapture = false;
        for (const { dr, dc } of diagonals) {
          let canMoveDir = false;
          if (piece.type === 'KING') {
            canMoveDir = true;
          } else if (piece.type === 'PAWN') {
            if (color === 'RED' && dr === -1) {
              canMoveDir = true;
            } else if (color === 'BLACK' && dr === 1) {
              canMoveDir = true;
            }
          }

          if (canMoveDir) {
            const oppRow = r + dr;
            const oppCol = c + dc;
            const landRow = r + 2 * dr;
            const landCol = c + 2 * dc;

            if (
              oppRow >= 0 && oppRow < 8 && oppCol >= 0 && oppCol < 8 &&
              landRow >= 0 && landRow < 8 && landCol >= 0 && landCol < 8
            ) {
              const oppPiece = board[oppRow][oppCol];
              const landPiece = board[landRow][landCol];

              if (oppPiece && oppPiece.color === oppColor && landPiece === null) {
                canCapture = true;
                break;
              }
            }
          }
        }

        if (canCapture) {
          pieceValue += WEIGHTS.IMMEDIATE_CAPTURE_OPPORTUNITY_BONUS;
        }

        // Accumulate relative player score
        if (color === player) {
          score += pieceValue;
        } else {
          score -= pieceValue;
        }
      }
    }
  }

  return score;
}

export class HeuristicEvaluatorStrategy implements Strategy {
  readonly name = 'Heuristic Evaluator';
  private readonly depth: number;

  constructor(depth: number = 5) {
    this.depth = depth;
  }

  getMove(board: BoardState, turn: PlayerColor, legalMoves: Move[]): Move {
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    const rootPlayer = turn;

    let bestMove: Move | null = null;
    let alpha = -Infinity;
    const beta = Infinity;

    // Use alpha-beta branch-and-bound search to depth specified (default 5)
    for (const move of legalMoves) {
      const nextBoard = applyMove(board, move);
      const nextPlayer: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

      const value = this.alphabeta(nextBoard, this.depth - 1, alpha, beta, false, nextPlayer, rootPlayer);
      if (value > alpha) {
        alpha = value;
        bestMove = move;
      }
    }

    if (!bestMove) {
      return legalMoves[0];
    }
    return bestMove;
  }

  private alphabeta(
    board: BoardState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    currentTurn: PlayerColor,
    rootPlayer: PlayerColor
  ): number {
    const opponentOfRoot: PlayerColor = rootPlayer === 'RED' ? 'BLACK' : 'RED';

    // Verify if terminal state is reached (no legal moves for player)
    const legalMoves = findLegalMoves(board, currentTurn);
    if (legalMoves.length === 0) {
      const winner = currentTurn === 'RED' ? 'BLACK' : 'RED';
      if (winner === rootPlayer) {
        return 1000000 - (this.depth - depth); // Prefer faster win
      } else {
        return -1000000 + (this.depth - depth); // Delay loss
      }
    }

    if (depth === 0) {
      return evaluateBoard(board, rootPlayer);
    }

    const nextTurn: PlayerColor = currentTurn === 'RED' ? 'BLACK' : 'RED';

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of legalMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.alphabeta(nextBoard, depth - 1, alpha, beta, false, nextTurn, rootPlayer);
        maxEval = Math.max(maxEval, evaluation);
        alpha = Math.max(alpha, evaluation);
        if (beta <= alpha) {
          break; // Beta cut-off
        }
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of legalMoves) {
        const nextBoard = applyMove(board, move);
        const evaluation = this.alphabeta(nextBoard, depth - 1, alpha, beta, true, nextTurn, rootPlayer);
        minEval = Math.min(minEval, evaluation);
        beta = Math.min(beta, evaluation);
        if (beta <= alpha) {
          break; // Alpha/Beta cut-off
        }
      }
      return minEval;
    }
  }
}
