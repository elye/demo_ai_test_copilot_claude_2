// Board representation and rule logic for checkers (English draughts).
//
// Rules implemented:
//  - 8x8 board, pieces on dark squares only.
//  - Men move diagonally forward one square; kings move diagonally any direction one square.
//  - Captures jump over an adjacent enemy piece to the empty square beyond.
//  - Multi-jumps are required to continue while further jumps exist from the landing square.
//  - Capturing is mandatory: if any jump is available, only jumps are legal.
//  - A man reaching the far row is promoted to king (ends the turn even mid-jump-chain
//    when no further jumps as a king are available — standard English rule: kinging ends the move).

import { Board, Cell, Color, Coord, GameState, Move, Piece } from './types';

export const BOARD_SIZE = 8;

/** The opposing color. */
export function opponent(color: Color): Color {
  return color === 'red' ? 'black' : 'red';
}

/** True if (row, col) is on the board. */
export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

/** True if a piece may legally occupy this square (dark squares only). */
export function isPlayableSquare(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

/**
 * Build the standard starting position.
 * Black occupies rows 0-2, Red occupies rows 5-7, on dark squares.
 */
export function createInitialBoard(): Board {
  const board: Board = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    const cells: Cell[] = [];
    for (let col = 0; col < BOARD_SIZE; col++) {
      let cell: Cell = null;
      if (isPlayableSquare(row, col)) {
        if (row < 3) cell = { color: 'black', kind: 'man' };
        else if (row > 4) cell = { color: 'red', kind: 'man' };
      }
      cells.push(cell);
    }
    board.push(cells);
  }
  return board;
}

/** Fresh game state with Red to move first (Red moves first in English draughts). */
export function createInitialState(): GameState {
  return { board: createInitialBoard(), turn: 'red' };
}

/** Deep copy of a board. */
export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

/** Deep copy of a game state. */
export function cloneState(state: GameState): GameState {
  return { board: cloneBoard(state.board), turn: state.turn };
}

/** The forward row direction for a color's men (black moves down, red moves up). */
function forwardDir(color: Color): number {
  return color === 'black' ? 1 : -1;
}

/** Diagonal directions a piece may travel based on color and kind. */
function moveDirections(piece: Piece): Coord[] {
  if (piece.kind === 'king') {
    return [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
  }
  const d = forwardDir(piece.color);
  return [
    [d, 1],
    [d, -1],
  ];
}

/** The row a color promotes on. */
function promotionRow(color: Color): number {
  return color === 'black' ? BOARD_SIZE - 1 : 0;
}

/** Whether a man landing on `row` should be promoted. */
function shouldPromote(piece: Piece, row: number): boolean {
  return piece.kind === 'man' && row === promotionRow(piece.color);
}

/**
 * Enumerate all jump move sequences starting from (row, col).
 * Recursively explores multi-jumps. Returns one Move per complete jump chain.
 *
 * `board` is treated as immutable; intermediate boards are cloned.
 */
function findJumps(
  board: Board,
  row: number,
  col: number,
  piece: Piece,
  path: Coord[],
  captures: Coord[],
): Move[] {
  const results: Move[] = [];
  const dirs = moveDirections(piece);

  for (const [dr, dc] of dirs) {
    const midRow = row + dr;
    const midCol = col + dc;
    const landRow = row + 2 * dr;
    const landCol = col + 2 * dc;
    if (!inBounds(landRow, landCol)) continue;
    const mid = board[midRow][midCol];
    const land = board[landRow][landCol];
    if (!mid || mid.color === piece.color) continue;
    if (land !== null) continue;
    // Already captured this square in the current chain? Skip (cannot re-jump).
    if (captures.some(([r, c]) => r === midRow && c === midCol)) continue;

    // Apply the jump on a cloned board.
    const next = cloneBoard(board);
    next[row][col] = null;
    next[midRow][midCol] = null;
    const promoted = shouldPromote(piece, landRow);
    const movedPiece: Piece = promoted ? { ...piece, kind: 'king' } : piece;
    next[landRow][landCol] = movedPiece;

    const newPath = [...path, [landRow, landCol] as Coord];
    const newCaptures = [...captures, [midRow, midCol] as Coord];

    // Standard rule: a man promoting to king ends the move (no further jumps this turn).
    const continued = promoted
      ? []
      : findJumps(next, landRow, landCol, movedPiece, newPath, newCaptures);

    if (continued.length === 0) {
      results.push({
        from: path[0],
        to: [landRow, landCol],
        captures: newCaptures,
        path: newPath,
      });
    } else {
      results.push(...continued);
    }
  }

  return results;
}

/** Simple (non-capturing) moves from (row, col). */
function findSimpleMoves(board: Board, row: number, col: number, piece: Piece): Move[] {
  const moves: Move[] = [];
  for (const [dr, dc] of moveDirections(piece)) {
    const nr = row + dr;
    const nc = col + dc;
    if (!inBounds(nr, nc)) continue;
    if (board[nr][nc] !== null) continue;
    moves.push({
      from: [row, col],
      to: [nr, nc],
      captures: [],
      path: [
        [row, col],
        [nr, nc],
      ],
    });
  }
  return moves;
}

/**
 * All legal moves for the side to move in `state`.
 * If any jump exists, only jumps are returned (mandatory capture).
 */
export function getLegalMoves(state: GameState): Move[] {
  const { board, turn } = state;
  const jumps: Move[] = [];
  const simple: Move[] = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      if (!piece || piece.color !== turn) continue;
      const pieceJumps = findJumps(board, row, col, piece, [[row, col]], []);
      if (pieceJumps.length > 0) {
        jumps.push(...pieceJumps);
      } else {
        simple.push(...findSimpleMoves(board, row, col, piece));
      }
    }
  }

  return jumps.length > 0 ? jumps : simple;
}

/**
 * Apply a move to a state, returning a new state with the turn flipped.
 * The move is assumed legal. Handles captures and kinging.
 */
export function applyMove(state: GameState, move: Move): GameState {
  const board = cloneBoard(state.board);
  const [fr, fc] = move.from;
  const piece = board[fr][fc];
  if (!piece) throw new Error(`applyMove: no piece at ${fr},${fc}`);

  board[fr][fc] = null;
  for (const [cr, cc] of move.captures) {
    board[cr][cc] = null;
  }

  const [tr, tc] = move.to;
  const promoted = shouldPromote(piece, tr);
  board[tr][tc] = promoted ? { ...piece, kind: 'king' } : { ...piece };

  return { board, turn: opponent(state.turn) };
}

/** Count pieces by color. */
export function countPieces(board: Board): Record<Color, number> {
  const counts: Record<Color, number> = { red: 0, black: 0 };
  for (const row of board) {
    for (const cell of row) {
      if (cell) counts[cell.color]++;
    }
  }
  return counts;
}

/**
 * Determine if the game is over for the given state. The game ends when the
 * side to move has no legal moves (they lose) — covers both no-pieces and
 * blocked positions. Returns the winner, or null if the game continues.
 */
export function getWinner(state: GameState): Color | null {
  if (getLegalMoves(state).length === 0) {
    return opponent(state.turn);
  }
  return null;
}

/** Convert a coord to algebraic-ish notation like "r3c4" for display/history. */
export function coordToString([r, c]: Coord): string {
  return `${String.fromCharCode(97 + c)}${BOARD_SIZE - r}`;
}

/** Human-readable move notation, e.g. "c3-d4" or "c3xe5" for captures. */
export function moveToString(move: Move): string {
  const sep = move.captures.length > 0 ? 'x' : '-';
  return move.path.map(coordToString).join(sep);
}
