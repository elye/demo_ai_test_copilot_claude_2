import type { Board, GameResult, Move, Piece, Player, Position, Strategy } from './types';

const BOARD_SIZE = 8;
const MAX_MOVES_WITHOUT_CAPTURE = 80;

export class CheckersGame {
  board: Board;
  currentPlayer: Player;
  moveHistory: Move[];
  winner: Player | 0 | null;
  movesWithoutCapture: number;

  constructor(board = createInitialBoard(), currentPlayer: Player = 1) {
    this.board = cloneBoard(board);
    this.currentPlayer = currentPlayer;
    this.moveHistory = [];
    this.winner = null;
    this.movesWithoutCapture = 0;
  }

  static initial(): CheckersGame {
    return new CheckersGame();
  }

  clone(): CheckersGame {
    const copy = new CheckersGame(this.board, this.currentPlayer);
    copy.moveHistory = this.moveHistory.map(cloneMove);
    copy.winner = this.winner;
    copy.movesWithoutCapture = this.movesWithoutCapture;
    return copy;
  }

  getLegalMoves(player = this.currentPlayer): Move[] {
    if (this.winner !== null) return [];

    const jumps: Move[] = [];
    const slides: Move[] = [];

    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        const piece = this.board[row][col];
        if (!piece || piece.player !== player) continue;
        const from = { row, col };
        jumps.push(...findJumps(this.board, from, piece, [from], []));
        slides.push(...findSlides(this.board, from, piece));
      }
    }

    return jumps.length > 0 ? jumps : slides;
  }

  applyMove(move: Move): void {
    if (!isSamePosition(move.from, move.path[0]) || !isSamePosition(move.to, move.path[move.path.length - 1])) {
      throw new Error('Invalid move path endpoints');
    }

    const legal = this.getLegalMoves(this.currentPlayer).some((candidate) => movesEqual(candidate, move));
    if (!legal) throw new Error('Illegal move');

    const piece = this.board[move.from.row][move.from.col];
    if (!piece) throw new Error('No piece at move origin');

    this.board[move.from.row][move.from.col] = null;
    for (const capture of move.captures) {
      this.board[capture.row][capture.col] = null;
    }

    const promoted = shouldKing(piece.player, move.to.row);
    this.board[move.to.row][move.to.col] = { player: piece.player, king: piece.king || promoted };
    this.moveHistory.push(cloneMove(move));
    this.movesWithoutCapture = move.captures.length > 0 ? 0 : this.movesWithoutCapture + 1;
    this.currentPlayer = opponent(this.currentPlayer);
    this.updateWinner();
  }

  isGameOver(): boolean {
    if (this.winner !== null) return true;
    if (this.movesWithoutCapture >= MAX_MOVES_WITHOUT_CAPTURE) return true;
    return this.getLegalMoves(this.currentPlayer).length === 0;
  }

  getResult(): GameResult | null {
    if (this.winner !== null) {
      return { winner: this.winner, reason: 'win', moves: this.moveHistory.map(cloneMove) };
    }
    if (this.movesWithoutCapture >= MAX_MOVES_WITHOUT_CAPTURE) {
      return { winner: 0, reason: 'draw', moves: this.moveHistory.map(cloneMove) };
    }
    if (this.getLegalMoves(this.currentPlayer).length === 0) {
      return { winner: opponent(this.currentPlayer), reason: 'win', moves: this.moveHistory.map(cloneMove) };
    }
    return null;
  }

  private updateWinner(): void {
    const playerOnePieces = countPieces(this.board, 1);
    const playerTwoPieces = countPieces(this.board, -1);
    if (playerOnePieces === 0) this.winner = -1;
    if (playerTwoPieces === 0) this.winner = 1;
  }
}

export function playGame(playerOne: Strategy, playerTwo: Strategy, maxTurns = 240): GameResult {
  const game = new CheckersGame();

  for (let turn = 0; turn < maxTurns && !game.isGameOver(); turn += 1) {
    const strategy = game.currentPlayer === 1 ? playerOne : playerTwo;
    const move = strategy.getMove(game.clone(), game.currentPlayer);
    if (!move) return { winner: opponent(game.currentPlayer), reason: 'win', moves: game.moveHistory.map(cloneMove) };
    game.applyMove(move);
  }

  const result = game.getResult();
  if (result) return result;
  return { winner: 0, reason: 'move-limit', moves: game.moveHistory.map(cloneMove) };
}

export function createInitialBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (_, col): Piece | null => {
      if ((row + col) % 2 === 0) return null;
      if (row <= 2) return { player: -1, king: false };
      if (row >= 5) return { player: 1, king: false };
      return null;
    }),
  );
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

export function opponent(player: Player): Player {
  return player === 1 ? -1 : 1;
}

export function movesEqual(left: Move, right: Move): boolean {
  return positionsEqual(left.path, right.path) && positionsEqual(left.captures, right.captures);
}

function findSlides(board: Board, from: Position, piece: Piece): Move[] {
  return directions(piece).flatMap(([rowDelta, colDelta]) => {
    const to = { row: from.row + rowDelta, col: from.col + colDelta };
    if (!inBounds(to) || board[to.row][to.col]) return [];
    return [{ from, to, path: [from, to], captures: [] }];
  });
}

function findJumps(board: Board, from: Position, piece: Piece, path: Position[], captures: Position[]): Move[] {
  const moves: Move[] = [];

  for (const [rowDelta, colDelta] of directions(piece)) {
    const middle = { row: from.row + rowDelta, col: from.col + colDelta };
    const landing = { row: from.row + rowDelta * 2, col: from.col + colDelta * 2 };
    if (!inBounds(middle) || !inBounds(landing)) continue;

    const jumped = board[middle.row][middle.col];
    if (!jumped || jumped.player === piece.player || board[landing.row][landing.col]) continue;

    const nextBoard = cloneBoard(board);
    nextBoard[from.row][from.col] = null;
    nextBoard[middle.row][middle.col] = null;
    const becomesKing = !piece.king && shouldKing(piece.player, landing.row);
    const nextPiece = { player: piece.player, king: piece.king || becomesKing };
    nextBoard[landing.row][landing.col] = nextPiece;
    const nextPath = [...path, landing];
    const nextCaptures = [...captures, middle];

    if (becomesKing) {
      moves.push({ from: path[0], to: landing, path: nextPath, captures: nextCaptures });
      continue;
    }

    const continuations = findJumps(nextBoard, landing, nextPiece, nextPath, nextCaptures);
    if (continuations.length > 0) moves.push(...continuations);
    else moves.push({ from: path[0], to: landing, path: nextPath, captures: nextCaptures });
  }

  return moves;
}

function directions(piece: Piece): Array<[number, number]> {
  if (piece.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return piece.player === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function shouldKing(player: Player, row: number): boolean {
  return (player === 1 && row === 0) || (player === -1 && row === BOARD_SIZE - 1);
}

function inBounds(position: Position): boolean {
  return position.row >= 0 && position.row < BOARD_SIZE && position.col >= 0 && position.col < BOARD_SIZE;
}

function countPieces(board: Board, player: Player): number {
  return board.flat().filter((piece) => piece?.player === player).length;
}

function cloneMove(move: Move): Move {
  return {
    from: { ...move.from },
    to: { ...move.to },
    path: move.path.map((position) => ({ ...position })),
    captures: move.captures.map((position) => ({ ...position })),
  };
}

function positionsEqual(left: Position[], right: Position[]): boolean {
  return left.length === right.length && left.every((position, index) => isSamePosition(position, right[index]));
}

function isSamePosition(left: Position, right: Position): boolean {
  return left.row === right.row && left.col === right.col;
}
