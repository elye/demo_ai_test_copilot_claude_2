/**
 * Checkers board representation and rules engine (English draughts).
 *
 * Board geometry:
 *  - 8x8 grid, indexed [row][col], row 0 at the top.
 *  - Only dark squares (row + col is odd) are playable.
 *  - Red starts on rows 5,6,7 and moves "up" the board (decreasing row).
 *  - Black starts on rows 0,1,2 and moves "down" the board (increasing row).
 *  - Kings move in both diagonal directions.
 *
 * Rules implemented:
 *  - Simple diagonal moves by one square.
 *  - Jumps (captures) over an adjacent opponent piece into an empty square.
 *  - Multi-jumps (a single turn may chain several jumps).
 *  - Mandatory capture: if any jump is available, only jumps are legal.
 *  - Kinging: a man reaching the far row is promoted. If it reaches the far
 *    row in the middle of a jump chain, it is promoted and the turn ends.
 */

export enum Piece {
  Empty = 0,
  RedMan = 1,
  RedKing = 2,
  BlackMan = 3,
  BlackKing = 4,
}

export type Player = 'red' | 'black';

export type Board = Piece[][]; // 8 rows x 8 cols

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  /** Starting square. */
  from: Position;
  /** Final landing square. */
  to: Position;
  /** Landing squares in order (the last entry equals `to`). */
  path: Position[];
  /** Squares of pieces captured during the move. */
  captures: Position[];
  /** Whether this move captures at least one piece. */
  isJump: boolean;
}

export interface GameState {
  board: Board;
  currentPlayer: Player;
}

export const BOARD_SIZE = 8;

// ---------------------------------------------------------------------------
// Piece helpers
// ---------------------------------------------------------------------------

export function isRed(piece: Piece): boolean {
  return piece === Piece.RedMan || piece === Piece.RedKing;
}

export function isBlack(piece: Piece): boolean {
  return piece === Piece.BlackMan || piece === Piece.BlackKing;
}

export function isKing(piece: Piece): boolean {
  return piece === Piece.RedKing || piece === Piece.BlackKing;
}

export function pieceOwner(piece: Piece): Player | null {
  if (isRed(piece)) return 'red';
  if (isBlack(piece)) return 'black';
  return null;
}

export function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function isPlayable(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

// ---------------------------------------------------------------------------
// Board construction / cloning
// ---------------------------------------------------------------------------

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () =>
    new Array<Piece>(BOARD_SIZE).fill(Piece.Empty),
  );

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!isPlayable(row, col)) continue;
      if (row <= 2) board[row][col] = Piece.BlackMan;
      else if (row >= 5) board[row][col] = Piece.RedMan;
    }
  }

  return board;
}

export function createInitialState(): GameState {
  return { board: createInitialBoard(), currentPlayer: 'red' };
}

export function cloneBoard(board: Board): Board {
  return board.map((r) => r.slice());
}

export function cloneState(state: GameState): GameState {
  return { board: cloneBoard(state.board), currentPlayer: state.currentPlayer };
}

// ---------------------------------------------------------------------------
// Movement directions
// ---------------------------------------------------------------------------

const DIAGONALS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function moveDirections(piece: Piece): ReadonlyArray<readonly [number, number]> {
  if (isKing(piece)) return DIAGONALS;
  // Red men move up (row decreases); black men move down (row increases).
  return isRed(piece) ? [DIAGONALS[0], DIAGONALS[1]] : [DIAGONALS[2], DIAGONALS[3]];
}

function reachesKingRow(piece: Piece, row: number): boolean {
  if (isKing(piece)) return false;
  if (isRed(piece)) return row === 0;
  return row === BOARD_SIZE - 1;
}

function promoteIfNeeded(piece: Piece, row: number): Piece {
  if (isRed(piece) && row === 0) return Piece.RedKing;
  if (isBlack(piece) && row === BOARD_SIZE - 1) return Piece.BlackKing;
  return piece;
}

// ---------------------------------------------------------------------------
// Move generation
// ---------------------------------------------------------------------------

function simpleMovesFrom(board: Board, from: Position): Move[] {
  const piece = board[from.row][from.col];
  const moves: Move[] = [];
  for (const [dr, dc] of moveDirections(piece)) {
    const r = from.row + dr;
    const c = from.col + dc;
    if (inBounds(r, c) && board[r][c] === Piece.Empty) {
      const to = { row: r, col: c };
      moves.push({ from, to, path: [to], captures: [], isJump: false });
    }
  }
  return moves;
}

/**
 * Recursively expands all jump chains starting from a given square.
 * `piece` and `board` reflect the state mid-chain (captured pieces removed).
 */
function jumpMovesFrom(
  board: Board,
  origin: Position,
  current: Position,
  piece: Piece,
  player: Player,
  pathSoFar: Position[],
  capturesSoFar: Position[],
): Move[] {
  const results: Move[] = [];
  let extended = false;

  for (const [dr, dc] of moveDirections(piece)) {
    const midR = current.row + dr;
    const midC = current.col + dc;
    const landR = current.row + 2 * dr;
    const landC = current.col + 2 * dc;
    if (!inBounds(landR, landC)) continue;
    if (board[landR][landC] !== Piece.Empty) continue;

    const midPiece = board[midR][midC];
    if (midPiece === Piece.Empty) continue;
    if (pieceOwner(midPiece) !== opponent(player)) continue;
    if (capturesSoFar.some((c) => c.row === midR && c.col === midC)) continue;

    extended = true;
    const landing: Position = { row: landR, col: landC };
    const nextCaptures = [...capturesSoFar, { row: midR, col: midC }];
    const nextPath = [...pathSoFar, landing];

    // A man promoted mid-chain stops jumping.
    if (reachesKingRow(piece, landR)) {
      results.push({
        from: origin,
        to: landing,
        path: nextPath,
        captures: nextCaptures,
        isJump: true,
      });
      continue;
    }

    // Continue the chain from the landing square.
    const nextBoard = cloneBoard(board);
    nextBoard[midR][midC] = Piece.Empty;
    const continued = jumpMovesFrom(
      nextBoard,
      origin,
      landing,
      piece,
      player,
      nextPath,
      nextCaptures,
    );
    if (continued.length > 0) {
      results.push(...continued);
    } else {
      results.push({
        from: origin,
        to: landing,
        path: nextPath,
        captures: nextCaptures,
        isJump: true,
      });
    }
  }

  if (!extended && pathSoFar.length > 0) {
    return [];
  }
  return results;
}

/**
 * Returns all legal moves for the current player, enforcing mandatory captures.
 * If any jump exists, only jumps are returned.
 */
export function getLegalMoves(state: GameState): Move[] {
  const { board, currentPlayer } = state;
  const jumps: Move[] = [];
  const simple: Move[] = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      if (pieceOwner(piece) !== currentPlayer) continue;
      const from = { row, col };
      const pieceJumps = jumpMovesFrom(board, from, from, piece, currentPlayer, [], []);
      if (pieceJumps.length > 0) {
        jumps.push(...pieceJumps);
      } else {
        simple.push(...simpleMovesFrom(board, from));
      }
    }
  }

  return jumps.length > 0 ? jumps : simple;
}

/** Convenience: legal moves originating from a specific square. */
export function getLegalMovesFrom(state: GameState, from: Position): Move[] {
  return getLegalMoves(state).filter(
    (m) => m.from.row === from.row && m.from.col === from.col,
  );
}

// ---------------------------------------------------------------------------
// Applying moves
// ---------------------------------------------------------------------------

export function applyMove(state: GameState, move: Move): GameState {
  const board = cloneBoard(state.board);
  let piece = board[move.from.row][move.from.col];

  board[move.from.row][move.from.col] = Piece.Empty;
  for (const cap of move.captures) {
    board[cap.row][cap.col] = Piece.Empty;
  }

  piece = promoteIfNeeded(piece, move.to.row);
  board[move.to.row][move.to.col] = piece;

  return { board, currentPlayer: opponent(state.currentPlayer) };
}

// ---------------------------------------------------------------------------
// Game status
// ---------------------------------------------------------------------------

export function countPieces(board: Board, player: Player): number {
  let count = 0;
  for (const rowArr of board) {
    for (const piece of rowArr) {
      if (pieceOwner(piece) === player) count++;
    }
  }
  return count;
}

/**
 * Returns the winning player if the game is over, or null if it continues.
 * A player loses when they have no pieces or no legal moves on their turn.
 */
export function getWinner(state: GameState): Player | null {
  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    return opponent(state.currentPlayer);
  }
  return null;
}

export function isGameOver(state: GameState): boolean {
  return getLegalMoves(state).length === 0;
}

export function positionsEqual(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function movesEqual(a: Move, b: Move): boolean {
  if (!positionsEqual(a.from, b.from) || !positionsEqual(a.to, b.to)) return false;
  if (a.captures.length !== b.captures.length) return false;
  return a.captures.every((c, i) => positionsEqual(c, b.captures[i]));
}
