import { Board, GameState, Move, Piece, PieceColor, Position, Square } from './types.js';

// ---------------------------------------------------------------------------
// Board helpers
// ---------------------------------------------------------------------------

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        if (row < 3) {
          board[row][col] = { color: 'black', type: 'man' };
        } else if (row > 4) {
          board[row][col] = { color: 'red', type: 'man' };
        }
      }
    }
  }
  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(sq => (sq ? { ...sq } : null)));
}

export function cloneState(state: GameState): GameState {
  return {
    board: cloneBoard(state.board),
    currentPlayer: state.currentPlayer,
    status: state.status,
    moveCount: state.moveCount,
    history: [...state.history],
  };
}

export function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: 'black',
    status: 'ongoing',
    moveCount: 0,
    history: [],
  };
}

// ---------------------------------------------------------------------------
// Legal move generation
// ---------------------------------------------------------------------------

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function opponent(color: PieceColor): PieceColor {
  return color === 'red' ? 'black' : 'red';
}

/** Generate all jump sequences from a given position (recursive multi-jump). */
function generateJumps(
  board: Board,
  color: PieceColor,
  pos: Position,
  captured: Position[],
  piece: Piece,
  /** The original start position of the piece (preserved across recursion) */
  origin?: Position,
): Move[] {
  const startPos = origin ?? pos;

  const dirs = piece.type === 'king'
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : color === 'black'
      ? [[1, -1], [1, 1]]
      : [[-1, -1], [-1, 1]];

  const results: Move[] = [];

  for (const [dr, dc] of dirs) {
    const midRow = pos.row + dr;
    const midCol = pos.col + dc;
    const toRow = pos.row + 2 * dr;
    const toCol = pos.col + 2 * dc;

    if (!inBounds(toRow, toCol)) continue;
    const mid = board[midRow][midCol];
    if (!mid || mid.color !== opponent(color)) continue;
    if (board[toRow][toCol] !== null) continue;

    // Avoid capturing the same piece twice in a sequence
    const midPos: Position = { row: midRow, col: midCol };
    if (captured.some(c => c.row === midRow && c.col === midCol)) continue;

    // Simulate jump
    const newBoard = cloneBoard(board);
    newBoard[toRow][toCol] = { ...piece };
    newBoard[pos.row][pos.col] = null;
    newBoard[midRow][midCol] = null;

    // Kinging mid-jump
    const becomeKing =
      (color === 'black' && toRow === 7) || (color === 'red' && toRow === 0);
    if (becomeKing) newBoard[toRow][toCol]!.type = 'king';

    const newCaptured = [...captured, midPos];
    const furtherJumps = becomeKing
      ? [] // Stop multi-jump on kinging
      : generateJumps(newBoard, color, { row: toRow, col: toCol }, newCaptured, newBoard[toRow][toCol]!, startPos);

    if (furtherJumps.length === 0) {
      // Use startPos so the move always references the original board position
      results.push({ from: startPos, to: { row: toRow, col: toCol }, captures: newCaptured });
    } else {
      results.push(...furtherJumps);
    }
  }
  return results;
}

export function getLegalMoves(state: GameState): Move[] {
  const { board, currentPlayer } = state;
  const jumps: Move[] = [];
  const simple: Move[] = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece || piece.color !== currentPlayer) continue;

      const pos: Position = { row, col };

      // Jump moves
      const pieceJumps = generateJumps(board, currentPlayer, pos, [], piece);
      jumps.push(...pieceJumps);

      // Simple (non-jump) moves
      const dirs = piece.type === 'king'
        ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
        : currentPlayer === 'black'
          ? [[1, -1], [1, 1]]
          : [[-1, -1], [-1, 1]];

      for (const [dr, dc] of dirs) {
        const toRow = row + dr;
        const toCol = col + dc;
        if (inBounds(toRow, toCol) && board[toRow][toCol] === null) {
          simple.push({ from: pos, to: { row: toRow, col: toCol }, captures: [] });
        }
      }
    }
  }

  // Forced jumps rule
  return jumps.length > 0 ? jumps : simple;
}

// ---------------------------------------------------------------------------
// Apply move
// ---------------------------------------------------------------------------

export function applyMove(state: GameState, move: Move): GameState {
  const next = cloneState(state);
  const piece = next.board[move.from.row][move.from.col]!;

  // Move piece
  next.board[move.to.row][move.to.col] = { ...piece };
  next.board[move.from.row][move.from.col] = null;

  // Remove captured (skip any that equal the destination, defensive guard)
  for (const cap of move.captures) {
    if (cap.row === move.to.row && cap.col === move.to.col) continue;
    next.board[cap.row][cap.col] = null;
  }

  // King promotion
  const movedPiece = next.board[move.to.row][move.to.col];
  if (movedPiece) {
    if (piece.color === 'black' && move.to.row === 7) movedPiece.type = 'king';
    if (piece.color === 'red' && move.to.row === 0) movedPiece.type = 'king';
  }

  next.currentPlayer = opponent(state.currentPlayer);
  next.moveCount++;
  next.history = [...state.history, move];
  next.status = computeStatus(next);
  return next;
}

// ---------------------------------------------------------------------------
// Status check
// ---------------------------------------------------------------------------

function countPieces(board: Board, color: PieceColor): number {
  let count = 0;
  for (const row of board) for (const sq of row) if (sq?.color === color) count++;
  return count;
}

function computeStatus(state: GameState): GameState['status'] {
  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    // Current player has no moves — they lose
    return opponent(state.currentPlayer);
  }
  if (countPieces(state.board, 'red') === 0) return 'black';
  if (countPieces(state.board, 'black') === 0) return 'red';
  if (state.moveCount > 200) return 'draw';
  return 'ongoing';
}
