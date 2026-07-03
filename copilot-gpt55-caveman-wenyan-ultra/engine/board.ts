import type { BoardState, Move, Piece, Player, Position } from './types';

export const BOARD_SIZE = 8;

export function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

export function createInitialBoard(): BoardState {
  const cells: (Piece | null)[][] = Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null));
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if ((row + col) % 2 === 0) continue;
      if (row < 3) cells[row][col] = { player: 'red', king: false };
      if (row > 4) cells[row][col] = { player: 'black', king: false };
    }
  }
  return { cells };
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    cells: board.cells.map((row) => row.map((piece) => (piece ? { ...piece } : null)))
  };
}

export function inBounds(position: Position): boolean {
  return position.row >= 0 && position.row < BOARD_SIZE && position.col >= 0 && position.col < BOARD_SIZE;
}

function reachesKingRow(piece: Piece, row: number): boolean {
  return !piece.king && ((piece.player === 'red' && row === BOARD_SIZE - 1) || (piece.player === 'black' && row === 0));
}

function directions(piece: Piece): Position[] {
  if (piece.king) {
    return [
      { row: 1, col: 1 },
      { row: 1, col: -1 },
      { row: -1, col: 1 },
      { row: -1, col: -1 }
    ];
  }
  const row = piece.player === 'red' ? 1 : -1;
  return [
    { row, col: 1 },
    { row, col: -1 }
  ];
}

export function getLegalMoves(board: BoardState, player: Player): Move[] {
  const jumps: Move[] = [];
  const slides: Move[] = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const piece = board.cells[row][col];
      if (!piece || piece.player !== player) continue;
      const from = { row, col };
      jumps.push(...findJumps(board, from, piece, [from], []));
      for (const direction of directions(piece)) {
        const to = { row: row + direction.row, col: col + direction.col };
        if (inBounds(to) && !board.cells[to.row][to.col]) {
          slides.push({ from, to, path: [from, to], captures: [] });
        }
      }
    }
  }

  return jumps.length > 0 ? jumps : slides;
}

function findJumps(board: BoardState, from: Position, piece: Piece, path: Position[], captures: Position[]): Move[] {
  if (reachesKingRow(piece, from.row) && captures.length > 0) {
    return [{ from: path[0], to: from, path, captures }];
  }

  const results: Move[] = [];
  for (const direction of directions(piece)) {
    const middle = { row: from.row + direction.row, col: from.col + direction.col };
    const landing = { row: from.row + direction.row * 2, col: from.col + direction.col * 2 };
    if (!inBounds(middle) || !inBounds(landing)) continue;
    const target = board.cells[middle.row][middle.col];
    if (!target || target.player === piece.player || board.cells[landing.row][landing.col]) continue;

    const nextBoard = cloneBoard(board);
    nextBoard.cells[from.row][from.col] = null;
    nextBoard.cells[middle.row][middle.col] = null;
    nextBoard.cells[landing.row][landing.col] = { ...piece };
    results.push(...findJumps(nextBoard, landing, piece, [...path, landing], [...captures, middle]));
  }

  if (results.length === 0 && captures.length > 0) {
    return [{ from: path[0], to: from, path, captures }];
  }
  return results;
}

export function applyMove(board: BoardState, move: Move): BoardState {
  const next = cloneBoard(board);
  const piece = next.cells[move.from.row][move.from.col];
  if (!piece) return next;
  next.cells[move.from.row][move.from.col] = null;
  for (const capture of move.captures) next.cells[capture.row][capture.col] = null;
  const promoted = piece.king || reachesKingRow(piece, move.to.row);
  next.cells[move.to.row][move.to.col] = { player: piece.player, king: promoted };
  return next;
}

export function isLegalMove(board: BoardState, player: Player, move: Move | null): boolean {
  if (!move) return false;
  return getLegalMoves(board, player).some((legal) => sameMove(legal, move));
}

export function sameMove(left: Move, right: Move): boolean {
  return serializeMove(left) === serializeMove(right);
}

export function serializeMove(move: Move): string {
  return move.path.map((position) => `${position.row},${position.col}`).join('x');
}

export function serializeBoard(board: BoardState): string {
  return board.cells
    .flatMap((row) => row.map((piece) => (piece ? `${piece.player[0]}${piece.king ? 'K' : 'M'}` : '..')))
    .join('|');
}

export function countPieces(board: BoardState, player: Player): number {
  return board.cells.flat().filter((piece) => piece?.player === player).length;
}

export function makeBoard(pieces: Array<{ row: number; col: number; player: Player; king?: boolean }>): BoardState {
  const cells: (Piece | null)[][] = Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null));
  for (const piece of pieces) {
    cells[piece.row][piece.col] = { player: piece.player, king: piece.king ?? false };
  }
  return { cells };
}