import { Board, Piece, PieceType, Player, Position, Move, GameState } from './types.js';

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));

  // Black pieces on rows 0-2
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { type: PieceType.Man, player: Player.Black };
      }
    }
  }

  // Red pieces on rows 5-7
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { type: PieceType.Man, player: Player.Red };
      }
    }
  }

  return board;
}

export function createInitialGameState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: Player.Red,
    moveHistory: [],
    moveCount: 0,
  };
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => (cell ? { ...cell } : null)));
}

export function cloneGameState(state: GameState): GameState {
  return {
    board: cloneBoard(state.board),
    currentPlayer: state.currentPlayer,
    moveHistory: [...state.moveHistory],
    moveCount: state.moveCount,
  };
}

export function getOpponent(player: Player): Player {
  return player === Player.Red ? Player.Black : Player.Red;
}

function isValidPosition(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function getForwardDirections(player: Player): number[] {
  // Red moves up (decreasing row), Black moves down (increasing row)
  return player === Player.Red ? [-1] : [1];
}

function getMoveDirections(piece: Piece): number[] {
  if (piece.type === PieceType.King) {
    return [-1, 1];
  }
  return getForwardDirections(piece.player);
}

function getSimpleMoves(board: Board, pos: Position, piece: Piece): Move[] {
  const moves: Move[] = [];
  const rowDirs = getMoveDirections(piece);
  const colDirs = [-1, 1];

  for (const rowDir of rowDirs) {
    for (const colDir of colDirs) {
      const newRow = pos.row + rowDir;
      const newCol = pos.col + colDir;
      if (isValidPosition(newRow, newCol) && board[newRow][newCol] === null) {
        moves.push({ from: pos, to: { row: newRow, col: newCol }, jumps: [] });
      }
    }
  }

  return moves;
}

function getJumpMoves(board: Board, pos: Position, piece: Piece): Move[] {
  const allJumpSequences: Move[] = [];

  function findJumps(
    currentBoard: Board,
    currentPos: Position,
    currentPiece: Piece,
    jumpsSoFar: Position[],
    path: Position[]
  ): void {
    const rowDirs = getMoveDirections(currentPiece);
    const colDirs = [-1, 1];
    let foundJump = false;

    for (const rowDir of rowDirs) {
      for (const colDir of colDirs) {
        const midRow = currentPos.row + rowDir;
        const midCol = currentPos.col + colDir;
        const landRow = currentPos.row + 2 * rowDir;
        const landCol = currentPos.col + 2 * colDir;

        if (!isValidPosition(landRow, landCol)) continue;

        const midPiece = currentBoard[midRow][midCol];
        if (
          midPiece &&
          midPiece.player !== piece.player &&
          currentBoard[landRow][landCol] === null &&
          !jumpsSoFar.some(j => j.row === midRow && j.col === midCol)
        ) {
          foundJump = true;
          const newBoard = cloneBoard(currentBoard);
          newBoard[midRow][midCol] = null;
          newBoard[currentPos.row][currentPos.col] = null;

          // Check for kinging mid-jump
          let jumpingPiece = currentPiece;
          if (
            currentPiece.type === PieceType.Man &&
            ((currentPiece.player === Player.Red && landRow === 0) ||
              (currentPiece.player === Player.Black && landRow === 7))
          ) {
            jumpingPiece = { ...currentPiece, type: PieceType.King };
          }
          newBoard[landRow][landCol] = jumpingPiece;

          const newJumps = [...jumpsSoFar, { row: midRow, col: midCol }];
          const newPath = [...path, { row: landRow, col: landCol }];

          findJumps(newBoard, { row: landRow, col: landCol }, jumpingPiece, newJumps, newPath);
        }
      }
    }

    if (!foundJump && jumpsSoFar.length > 0) {
      const finalPos = path[path.length - 1];
      allJumpSequences.push({
        from: pos,
        to: finalPos,
        jumps: jumpsSoFar,
        isMultiJump: jumpsSoFar.length > 1,
      });
    }
  }

  findJumps(board, pos, piece, [], [pos]);
  return allJumpSequences;
}

export function getLegalMoves(state: GameState): Move[] {
  const { board, currentPlayer } = state;
  const jumpMoves: Move[] = [];
  const simpleMoves: Move[] = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece || piece.player !== currentPlayer) continue;

      const pos: Position = { row, col };
      const jumps = getJumpMoves(board, pos, piece);
      jumpMoves.push(...jumps);

      if (jumpMoves.length === 0) {
        const moves = getSimpleMoves(board, pos, piece);
        simpleMoves.push(...moves);
      }
    }
  }

  // Forced jumps: if jumps are available, they must be taken
  return jumpMoves.length > 0 ? jumpMoves : simpleMoves;
}

export function applyMove(state: GameState, move: Move): GameState {
  const newBoard = cloneBoard(state.board);
  const piece = newBoard[move.from.row][move.from.col]!;

  // Remove piece from origin
  newBoard[move.from.row][move.from.col] = null;

  // Remove captured pieces
  for (const jump of move.jumps) {
    newBoard[jump.row][jump.col] = null;
  }

  // Check for kinging
  let newPiece = piece;
  if (
    piece.type === PieceType.Man &&
    ((piece.player === Player.Red && move.to.row === 0) ||
      (piece.player === Player.Black && move.to.row === 7))
  ) {
    newPiece = { ...piece, type: PieceType.King };
  }

  // Place piece at destination
  newBoard[move.to.row][move.to.col] = newPiece;

  return {
    board: newBoard,
    currentPlayer: getOpponent(state.currentPlayer),
    moveHistory: [...state.moveHistory, move],
    moveCount: state.moveCount + 1,
  };
}

export function getPieceCounts(board: Board): { red: number; black: number; redKings: number; blackKings: number } {
  let red = 0, black = 0, redKings = 0, blackKings = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      if (piece.player === Player.Red) {
        red++;
        if (piece.type === PieceType.King) redKings++;
      } else {
        black++;
        if (piece.type === PieceType.King) blackKings++;
      }
    }
  }
  return { red, black, redKings, blackKings };
}
