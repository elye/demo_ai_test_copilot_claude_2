import type { Board, GameState, Move, MoveRecord, Player, Position } from './types';

const BOARD_SIZE = 8;
const MAX_MOVES_WITHOUT_PROGRESS = 80;

export function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null));

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (isDarkSquare(row, col)) {
        board[row][col] = { player: 'black', kind: 'man' };
      }
    }
  }

  for (let row = 5; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (isDarkSquare(row, col)) {
        board[row][col] = { player: 'red', kind: 'man' };
      }
    }
  }

  return board;
}

export function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: 'red',
    moveNumber: 1,
    winner: null,
    history: [],
    movesWithoutCaptureOrKinging: 0,
  };
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

export function cloneState(state: GameState): GameState {
  return {
    board: cloneBoard(state.board),
    currentPlayer: state.currentPlayer,
    moveNumber: state.moveNumber,
    winner: state.winner,
    history: state.history.map((record) => ({
      player: record.player,
      notation: record.notation,
      move: cloneMove(record.move),
    })),
    movesWithoutCaptureOrKinging: state.movesWithoutCaptureOrKinging,
  };
}

export function cloneMove(move: Move): Move {
  return {
    from: { ...move.from },
    path: move.path.map((position) => ({ ...position })),
    captures: move.captures.map((position) => ({ ...position })),
  };
}

export function isDarkSquare(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function getLegalMoves(state: GameState, player = state.currentPlayer): Move[] {
  if (state.winner) {
    return [];
  }

  const jumps: Move[] = [];
  const slides: Move[] = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const piece = state.board[row][col];
      if (!piece || piece.player !== player) {
        continue;
      }

      jumps.push(...getJumpsForPiece(state.board, { row, col }));
      slides.push(...getSlidesForPiece(state.board, { row, col }));
    }
  }

  return jumps.length > 0 ? jumps : slides;
}

export function applyMove(state: GameState, move: Move): GameState {
  const legalMoves = getLegalMoves(state);
  if (!legalMoves.some((legalMove) => movesEqual(legalMove, move))) {
    throw new Error(`Illegal move: ${moveToNotation(move)}`);
  }

  const board = cloneBoard(state.board);
  const movingPiece = board[move.from.row][move.from.col];
  if (!movingPiece) {
    throw new Error('No piece at move origin.');
  }

  board[move.from.row][move.from.col] = null;
  for (const captured of move.captures) {
    board[captured.row][captured.col] = null;
  }

  const destination = move.path[move.path.length - 1];
  const wasKing = movingPiece.kind === 'king';
  const didKing = movingPiece.kind === 'man' && shouldKing(movingPiece.player, destination.row);
  board[destination.row][destination.col] = didKing ? { ...movingPiece, kind: 'king' } : movingPiece;

  const nextPlayer = opponent(state.currentPlayer);
  const nextState: GameState = {
    board,
    currentPlayer: nextPlayer,
    moveNumber: state.currentPlayer === 'black' ? state.moveNumber + 1 : state.moveNumber,
    winner: null,
    history: [
      ...state.history,
      {
        player: state.currentPlayer,
        move: cloneMove(move),
        notation: moveToNotation(move),
      },
    ],
    movesWithoutCaptureOrKinging: move.captures.length > 0 || (!wasKing && didKing)
      ? 0
      : state.movesWithoutCaptureOrKinging + 1,
  };

  nextState.winner = getWinner(nextState);
  return nextState;
}

export function getWinner(state: GameState): Player | 'draw' | null {
  const redPieces = countPieces(state.board, 'red');
  const blackPieces = countPieces(state.board, 'black');

  if (redPieces === 0) {
    return 'black';
  }
  if (blackPieces === 0) {
    return 'red';
  }
  if (state.movesWithoutCaptureOrKinging >= MAX_MOVES_WITHOUT_PROGRESS) {
    return 'draw';
  }
  if (getLegalMoves({ ...state, winner: null }, state.currentPlayer).length === 0) {
    return opponent(state.currentPlayer);
  }
  return null;
}

export function countPieces(board: Board, player: Player): number {
  return board.flat().filter((piece) => piece?.player === player).length;
}

export function moveToNotation(move: Move): string {
  const separator = move.captures.length > 0 ? 'x' : '-';
  return [move.from, ...move.path].map(positionToNotation).join(separator);
}

export function movesEqual(left: Move, right: Move): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function serializeBoard(board: Board): string {
  return board
    .map((row) => row.map((piece) => {
      if (!piece) {
        return '.';
      }
      if (piece.player === 'red') {
        return piece.kind === 'king' ? 'R' : 'r';
      }
      return piece.kind === 'king' ? 'B' : 'b';
    }).join(''))
    .join('/');
}

export function boardFromRows(rows: string[]): Board {
  if (rows.length !== BOARD_SIZE || rows.some((row) => row.length !== BOARD_SIZE)) {
    throw new Error('Board rows must describe an 8x8 board.');
  }

  return rows.map((row) => row.split('').map((cell) => {
    if (cell === '.') {
      return null;
    }
    if (cell === 'r') {
      return { player: 'red', kind: 'man' };
    }
    if (cell === 'R') {
      return { player: 'red', kind: 'king' };
    }
    if (cell === 'b') {
      return { player: 'black', kind: 'man' };
    }
    if (cell === 'B') {
      return { player: 'black', kind: 'king' };
    }
    throw new Error(`Unknown board cell: ${cell}`);
  }));
}

export function createStateFromBoard(board: Board, currentPlayer: Player): GameState {
  return {
    board: cloneBoard(board),
    currentPlayer,
    moveNumber: 1,
    winner: null,
    history: [],
    movesWithoutCaptureOrKinging: 0,
  };
}

function getSlidesForPiece(board: Board, from: Position): Move[] {
  const piece = board[from.row][from.col];
  if (!piece) {
    return [];
  }

  return directionsFor(piece.player, piece.kind === 'king')
    .map(([rowDelta, colDelta]) => ({ row: from.row + rowDelta, col: from.col + colDelta }))
    .filter((to) => inBounds(to.row, to.col) && board[to.row][to.col] === null)
    .map((to) => ({ from, path: [to], captures: [] }));
}

function getJumpsForPiece(board: Board, from: Position): Move[] {
  const piece = board[from.row][from.col];
  if (!piece) {
    return [];
  }

  const results: Move[] = [];
  collectJumps(board, from, from, piece.player, piece.kind === 'king', [], [], results);
  return results;
}

function collectJumps(
  board: Board,
  origin: Position,
  current: Position,
  player: Player,
  isKing: boolean,
  path: Position[],
  captures: Position[],
  results: Move[],
): void {
  let foundJump = false;

  for (const [rowDelta, colDelta] of directionsFor(player, isKing)) {
    const jumped = { row: current.row + rowDelta, col: current.col + colDelta };
    const landed = { row: current.row + rowDelta * 2, col: current.col + colDelta * 2 };

    if (!inBounds(jumped.row, jumped.col) || !inBounds(landed.row, landed.col)) {
      continue;
    }

    const jumpedPiece = board[jumped.row][jumped.col];
    if (!jumpedPiece || jumpedPiece.player === player || board[landed.row][landed.col] !== null) {
      continue;
    }

    foundJump = true;
    const nextBoard = cloneBoard(board);
    nextBoard[current.row][current.col] = null;
    nextBoard[jumped.row][jumped.col] = null;
    nextBoard[landed.row][landed.col] = { player, kind: isKing ? 'king' : 'man' };
    collectJumps(nextBoard, origin, landed, player, isKing, [...path, landed], [...captures, jumped], results);
  }

  if (!foundJump && path.length > 0) {
    results.push({ from: origin, path, captures });
  }
}

function directionsFor(player: Player, isKing: boolean): Array<[number, number]> {
  if (isKing) {
    return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  }
  return player === 'red' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function shouldKing(player: Player, row: number): boolean {
  return (player === 'red' && row === 0) || (player === 'black' && row === BOARD_SIZE - 1);
}

function positionToNotation(position: Position): string {
  return `${String.fromCharCode(97 + position.col)}${BOARD_SIZE - position.row}`;
}
