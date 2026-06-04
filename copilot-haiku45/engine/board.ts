import { BoardState, Move, Piece, Player, Position } from './types';

export class Board {
  static readonly BOARD_SIZE = 8;
  
  static createInitialBoard(): BoardState {
    const pieces: (Piece | null)[][] = Array(8)
      .fill(null)
      .map(() => Array(8).fill(null));

    // Place player 0 pieces (top)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 2 === 1) {
          pieces[row][col] = { player: 0, type: 'pawn' };
        }
      }
    }

    // Place player 1 pieces (bottom)
    for (let row = 5; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 2 === 1) {
          pieces[row][col] = { player: 1, type: 'pawn' };
        }
      }
    }

    return {
      pieces,
      currentPlayer: 0,
      moveCount: 0,
    };
  }

  static copyBoard(board: BoardState): BoardState {
    return {
      pieces: board.pieces.map(row => [...row]),
      currentPlayer: board.currentPlayer,
      moveCount: board.moveCount,
    };
  }

  static isValidPosition(row: number, col: number): boolean {
    return row >= 0 && row < 8 && col >= 0 && col < 8 && (row + col) % 2 === 1;
  }

  static getLegalMoves(board: BoardState): Move[] {
    const moves: Move[] = [];
    const jumpMoves: Move[] = [];

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board.pieces[row][col];
        if (piece && piece.player === board.currentPlayer) {
          const jumps = this.getJumpsFromPosition(board, row, col);
          if (jumps.length > 0) {
            jumpMoves.push(...jumps);
          } else {
            const regularMoves = this.getRegularMovesFromPosition(board, row, col, piece.type);
            moves.push(...regularMoves);
          }
        }
      }
    }

    // If there are jump moves, only jumps are legal
    return jumpMoves.length > 0 ? jumpMoves : moves;
  }

  private static getRegularMovesFromPosition(
    board: BoardState,
    row: number,
    col: number,
    pieceType: 'pawn' | 'king'
  ): Move[] {
    const moves: Move[] = [];
    const directions = this.getDirections(pieceType, board.currentPlayer);

    for (const [dr, dc] of directions) {
      const newRow = row + dr;
      const newCol = col + dc;

      if (this.isValidPosition(newRow, newCol) && !board.pieces[newRow][newCol]) {
        moves.push({
          from: { row, col },
          to: { row: newRow, col: newCol },
        });
      }
    }

    return moves;
  }

  private static getJumpsFromPosition(
    board: BoardState,
    row: number,
    col: number,
    visited: Set<string> = new Set()
  ): Move[] {
    const jumps: Move[] = [];
    const piece = board.pieces[row][col];
    if (!piece) return jumps;

    const directions = this.getDirections(piece.type, board.currentPlayer);
    const positionKey = `${row},${col}`;

    for (const [dr, dc] of directions) {
      const midRow = row + dr;
      const midCol = col + dc;
      const newRow = row + dr * 2;
      const newCol = col + dc * 2;

      if (
        this.isValidPosition(midRow, midCol) &&
        this.isValidPosition(newRow, newCol) &&
        !board.pieces[newRow][newCol]
      ) {
        const midPiece = board.pieces[midRow][midCol];
        if (midPiece && midPiece.player !== board.currentPlayer) {
          const newVisited = new Set(visited);
          newVisited.add(positionKey);

          // Create a temporary board to check for multi-jumps
          const tempBoard = this.copyBoard(board);
          tempBoard.pieces[newRow][newCol] = tempBoard.pieces[row][col];
          tempBoard.pieces[row][col] = null;
          tempBoard.pieces[midRow][midCol] = null;

          const multiJumps = this.getJumpsFromPosition(tempBoard, newRow, newCol, newVisited);

          if (multiJumps.length > 0) {
            for (const jump of multiJumps) {
              jumps.push({
                from: { row, col },
                to: jump.to,
                captures: [{ row: midRow, col: midCol }, ...(jump.captures || [])],
              });
            }
          } else {
            jumps.push({
              from: { row, col },
              to: { row: newRow, col: newCol },
              captures: [{ row: midRow, col: midCol }],
            });
          }
        }
      }
    }

    return jumps;
  }

  private static getDirections(pieceType: 'pawn' | 'king', player: Player): [number, number][] {
    if (pieceType === 'king') {
      return [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ];
    }
    // Pawns move forward only
    return player === 0 ? [[1, -1], [1, 1]] : [[-1, -1], [-1, 1]];
  }

  static makeMove(board: BoardState, move: Move): BoardState {
    const newBoard = this.copyBoard(board);
    const piece = newBoard.pieces[move.from.row][move.from.col];

    if (!piece) throw new Error('No piece at source position');

    // Move piece
    newBoard.pieces[move.to.row][move.to.col] = piece;
    newBoard.pieces[move.from.row][move.from.col] = null;

    // Remove captured pieces
    if (move.captures) {
      for (const capture of move.captures) {
        newBoard.pieces[capture.row][capture.col] = null;
      }
    }

    // Check for kinging
    if (piece.type === 'pawn') {
      if ((piece.player === 0 && move.to.row === 7) || (piece.player === 1 && move.to.row === 0)) {
        piece.type = 'king';
      }
    }

    newBoard.currentPlayer = newBoard.currentPlayer === 0 ? 1 : 0;
    newBoard.moveCount++;

    return newBoard;
  }

  static getWinner(board: BoardState): Player | null {
    const player0Pieces = this.countPieces(board, 0);
    const player1Pieces = this.countPieces(board, 1);

    if (player0Pieces === 0) return 1;
    if (player1Pieces === 0) return 0;

    // Check for stalemate
    const legalMoves = this.getLegalMoves(board);
    if (legalMoves.length === 0) {
      // Current player has no moves, so they lose
      return board.currentPlayer === 0 ? 1 : 0;
    }

    return null;
  }

  static countPieces(board: BoardState, player: Player): number {
    let count = 0;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (board.pieces[row][col]?.player === player) {
          count++;
        }
      }
    }
    return count;
  }
}
