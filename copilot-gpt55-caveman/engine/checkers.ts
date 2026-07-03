import type { Board, GameResult, GameState, GameStatus, Move, Piece, Player, Position, Strategy } from './types';

const SIZE = 8;
const DRAW_AFTER_MOVES = 200;

export function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

export function createInitialBoard(): Board {
  return Array.from({ length: SIZE }, (_, row) =>
    Array.from({ length: SIZE }, (_, col): Piece | null => {
      if ((row + col) % 2 === 0) return null;
      if (row < 3) return { player: 'black', king: false };
      if (row > 4) return { player: 'red', king: false };
      return null;
    })
  );
}

export function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: 'red',
    moveNumber: 0,
    status: 'playing'
  };
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

export function inBounds(position: Position): boolean {
  return position.row >= 0 && position.row < SIZE && position.col >= 0 && position.col < SIZE;
}

function moveDirections(piece: Piece): Array<[number, number]> {
  if (piece.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const forward = piece.player === 'red' ? -1 : 1;
  return [[forward, -1], [forward, 1]];
}

function shouldKing(piece: Piece, row: number): boolean {
  return !piece.king && ((piece.player === 'red' && row === 0) || (piece.player === 'black' && row === SIZE - 1));
}

function simpleMovesForPiece(board: Board, from: Position, piece: Piece): Move[] {
  return moveDirections(piece)
    .map(([rowDelta, colDelta]) => ({ row: from.row + rowDelta, col: from.col + colDelta }))
    .filter((to) => inBounds(to) && !board[to.row][to.col])
    .map((to) => ({ from, to, path: [from, to], captures: [] }));
}

function jumpMovesForPiece(board: Board, from: Position, piece: Piece): Move[] {
  const moves: Move[] = [];

  function search(currentBoard: Board, current: Position, currentPiece: Piece, path: Position[], captures: Position[]): void {
    let extended = false;
    for (const [rowDelta, colDelta] of moveDirections(currentPiece)) {
      const jumped = { row: current.row + rowDelta, col: current.col + colDelta };
      const landing = { row: current.row + rowDelta * 2, col: current.col + colDelta * 2 };
      if (!inBounds(jumped) || !inBounds(landing)) continue;
      const target = currentBoard[jumped.row][jumped.col];
      if (!target || target.player === currentPiece.player || currentBoard[landing.row][landing.col]) continue;

      const nextBoard = cloneBoard(currentBoard);
      nextBoard[current.row][current.col] = null;
      nextBoard[jumped.row][jumped.col] = null;
      const nextPiece = { ...currentPiece };
      if (shouldKing(nextPiece, landing.row)) nextPiece.king = true;
      nextBoard[landing.row][landing.col] = nextPiece;

      const nextPath = [...path, landing];
      const nextCaptures = [...captures, jumped];
      extended = true;

      if (shouldKing(currentPiece, landing.row)) {
        moves.push({ from, to: landing, path: nextPath, captures: nextCaptures });
      } else {
        search(nextBoard, landing, nextPiece, nextPath, nextCaptures);
      }
    }

    if (!extended && captures.length > 0) {
      moves.push({ from, to: current, path, captures });
    }
  }

  search(board, from, piece, [from], []);
  return moves;
}

export function getLegalMoves(board: Board, player: Player): Move[] {
  const jumps: Move[] = [];
  const moves: Move[] = [];

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const piece = board[row][col];
      if (!piece || piece.player !== player) continue;
      const from = { row, col };
      jumps.push(...jumpMovesForPiece(board, from, piece));
      moves.push(...simpleMovesForPiece(board, from, piece));
    }
  }

  return jumps.length ? jumps : moves;
}

export function getLegalMovesFrom(board: Board, player: Player, from: Position): Move[] {
  return getLegalMoves(board, player).filter((move) => move.from.row === from.row && move.from.col === from.col);
}

export function applyMove(board: Board, move: Move): Board {
  const nextBoard = cloneBoard(board);
  const piece = nextBoard[move.from.row][move.from.col];
  if (!piece) return nextBoard;
  nextBoard[move.from.row][move.from.col] = null;
  for (const capture of move.captures) nextBoard[capture.row][capture.col] = null;
  const movedPiece = { ...piece };
  if (shouldKing(movedPiece, move.to.row)) movedPiece.king = true;
  nextBoard[move.to.row][move.to.col] = movedPiece;
  return nextBoard;
}

export function isLegalMove(board: Board, player: Player, move: Move | null): move is Move {
  if (!move) return false;
  return getLegalMoves(board, player).some((legal) => sameMove(legal, move));
}

export function sameMove(left: Move, right: Move): boolean {
  return serializeMove(left) === serializeMove(right);
}

export function serializeMove(move: Move): string {
  return move.path.map((position) => `${position.row},${position.col}`).join('x');
}

export function describeMove(move: Move): string {
  const separator = move.captures.length ? ' x ' : ' - ';
  return move.path.map((position) => `${String.fromCharCode(97 + position.col)}${8 - position.row}`).join(separator);
}

export function evaluateStatus(board: Board, playerToMove: Player, moveNumber: number): GameStatus {
  if (moveNumber >= DRAW_AFTER_MOVES) return 'draw';
  const redPieces = countPieces(board, 'red');
  const blackPieces = countPieces(board, 'black');
  if (redPieces === 0) return 'black-win';
  if (blackPieces === 0) return 'red-win';
  if (getLegalMoves(board, playerToMove).length === 0) return playerToMove === 'red' ? 'black-win' : 'red-win';
  return 'playing';
}

export function countPieces(board: Board, player: Player): number {
  return board.flat().filter((piece) => piece?.player === player).length;
}

export function winnerFromStatus(status: GameStatus): Player | null {
  if (status === 'red-win') return 'red';
  if (status === 'black-win') return 'black';
  return null;
}

export function playGame(redStrategy: Strategy, blackStrategy: Strategy, maxMoves = DRAW_AFTER_MOVES): GameResult {
  let state = createInitialState();
  const moves: Move[] = [];

  while (state.status === 'playing' && state.moveNumber < maxMoves) {
    const strategy = state.currentPlayer === 'red' ? redStrategy : blackStrategy;
    const move = strategy.chooseMove(state, state.currentPlayer);
    if (!isLegalMove(state.board, state.currentPlayer, move)) {
      const status: GameStatus = state.currentPlayer === 'red' ? 'black-win' : 'red-win';
      return { status, winner: winnerFromStatus(status), moves, finalBoard: state.board };
    }

    const nextPlayer = opponent(state.currentPlayer);
    const nextBoard = applyMove(state.board, move);
    moves.push(move);
    state = {
      board: nextBoard,
      currentPlayer: nextPlayer,
      moveNumber: state.moveNumber + 1,
      status: evaluateStatus(nextBoard, nextPlayer, state.moveNumber + 1)
    };
  }

  const status = state.status === 'playing' ? 'draw' : state.status;
  return { status, winner: winnerFromStatus(status), moves, finalBoard: state.board };
}