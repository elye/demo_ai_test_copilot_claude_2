import { BoardState, PlayerColor, Piece, Move, Position } from './types';

// Helper to generate a unique ID
let pieceIdCounter = 0;
export function generatePieceId(): string {
  return `p_${++pieceIdCounter}`;
}

export function createInitialBoard(): BoardState {
  const board: BoardState = Array(8).fill(null).map(() => Array(8).fill(null));

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) {
          board[r][c] = {
            id: generatePieceId(),
            color: 'BLACK',
            type: 'PAWN'
          };
        } else if (r > 4) {
          board[r][c] = {
            id: generatePieceId(),
            color: 'RED',
            type: 'PAWN'
          };
        }
      }
    }
  }

  return board;
}

export function cloneBoard(board: BoardState): BoardState {
  return board.map(row => 
    row.map(piece => piece ? { ...piece } : null)
  );
}

// Convert board coordinate to algebraic/checkers notation (standard is numbered 1-32, but we can do a standard chess-like a1-h8 or checkers 1-32)
// Let's implement a standard checkers numbering (1-32) or just a simple row-col notation for the UI. (col_row or standard a1-h8)
// Let's offer standard chess-like (e.g. b8, d8...) which is easier to understand and debug.
export function getPositionNotation(pos: Position): string {
  const colLetter = String.fromCharCode(97 + pos.col); // 'a' - 'h'
  const rowNum = 8 - pos.row; // 1 - 8
  return `${colLetter}${rowNum}`;
}

export function getMoveNotation(move: Move): string {
  const start = getPositionNotation(move.from);
  const end = getPositionNotation(move.to);
  const separator = move.isJump ? 'x' : '-';
  if (move.isJump) {
    // If it's a multi-jump, path notation can show all steps e.g. b4xf4xd6
    return move.path.map(p => getPositionNotation(p)).join('x');
  }
  return `${start}${separator}${end}`;
}

export function findLegalMoves(board: BoardState, player: PlayerColor): Move[] {
  const jumps: Move[] = [];
  const simpleMoves: Move[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === player) {
        // Find jumps for this piece
        const pieceJumps = findJumpsForPiece(board, r, c, piece);
        jumps.push(...pieceJumps);

        // Find simple moves for this piece (only used if no jumps are possible in the entire board)
        if (jumps.length === 0) {
          const pieceSimples = findSimpleMovesForPiece(board, r, c, piece);
          simpleMoves.push(...pieceSimples);
        }
      }
    }
  }

  // Mandatory jumping: If there are ANY jumps on the entire board, only jumps are legal moves!
  if (jumps.length > 0) {
    return jumps;
  }

  // If no jumps, then we have to re-evaluate simple moves because we might have skipped some simple moves 
  // generated before a jump was found. Let's make sure we have ALL simple moves.
  const allSimpleMoves: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === player) {
        allSimpleMoves.push(...findSimpleMovesForPiece(board, r, c, piece));
      }
    }
  }
  return allSimpleMoves;
}

function findSimpleMovesForPiece(board: BoardState, r: number, c: number, piece: Piece): Move[] {
  const moves: Move[] = [];
  const directions: { dr: number; dc: number }[] = [];

  if (piece.type === 'KING') {
    directions.push({ dr: -1, dc: -1 }, { dr: -1, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 1 });
  } else {
    // PAWN
    const dr = piece.color === 'RED' ? -1 : 1;
    directions.push({ dr, dc: -1 }, { dr, dc: 1 });
  }

  for (const { dr, dc } of directions) {
    const nr = r + dr;
    const nc = c + dc;

    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (board[nr][nc] === null) {
        moves.push({
          from: { row: r, col: c },
          to: { row: nr, col: nc },
          path: [{ row: r, col: c }, { row: nr, col: nc }],
          captures: [],
          isJump: false
        });
      }
    }
  }

  return moves;
}

function findJumpsForPiece(
  board: BoardState,
  startRow: number,
  startCol: number,
  piece: Piece
): Move[] {
  const paths: Move[] = [];

  function search(
    currentBoard: BoardState,
    r: number,
    c: number,
    isFirstStep: boolean,
    currentPath: Position[],
    currentCaptures: Position[],
    currentPieceType: PieceType
  ) {
    const directions: { dr: number; dc: number }[] = [];
    if (currentPieceType === 'KING') {
      directions.push({ dr: -1, dc: -1 }, { dr: -1, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 1 });
    } else {
      const dr = piece.color === 'RED' ? -1 : 1;
      directions.push({ dr, dc: -1 }, { dr, dc: 1 });
    }

    let foundChildJump = false;

    for (const { dr, dc } of directions) {
      const overRow = r + dr;
      const overCol = c + dc;
      const landRow = r + 2 * dr;
      const landCol = c + 2 * dc;

      // Check board boundaries
      if (landRow >= 0 && landRow < 8 && landCol >= 0 && landCol < 8) {
        const overPiece = currentBoard[overRow][overCol];
        const landPiece = currentBoard[landRow][landCol];

        // Must jump an opponent piece and land on an empty square
        // Exception: standard rule prevents jumping the same piece twice in one move.
        // We ensure we don't jump a piece that's already in currentCaptures list!
        const isAlreadyCaptured = currentCaptures.some(pos => pos.row === overRow && pos.col === overCol);

        if (overPiece && overPiece.color !== piece.color && !isAlreadyCaptured && landPiece === null) {
          foundChildJump = true;

          const nextCaptures = [...currentCaptures, { row: overRow, col: overCol }];
          const nextPath = [...currentPath, { row: landRow, col: landCol }];

          // Handle coronation during jump
          let nextPieceType = currentPieceType;
          let isCoronated = false;
          if (currentPieceType === 'PAWN') {
            if ((piece.color === 'RED' && landRow === 0) || (piece.color === 'BLACK' && landRow === 7)) {
              nextPieceType = 'KING';
              isCoronated = true;
            }
          }

          if (isCoronated) {
            // Coronation terminates the move! The piece becomes a king, but is not allowed to make any further jumps.
            paths.push({
              from: currentPath[0],
              to: { row: landRow, col: landCol },
              path: nextPath,
              captures: nextCaptures,
              isJump: true
            });
          } else {
            // Simulate the capture and recurrence
            const newBoard = cloneBoard(currentBoard);
            // Move piece to the landed square
            newBoard[landRow][landCol] = newBoard[r][c];
            newBoard[r][c] = null;
            // Remove captured piece
            newBoard[overRow][overCol] = null;

            // Search recursively for more jumps from landRow, landCol
            search(newBoard, landRow, landCol, false, nextPath, nextCaptures, nextPieceType);
          }
        }
      }
    }

    // If we couldn't find any further jumps and it is check for terminal path (not the starting position)
    if (!foundChildJump && !isFirstStep) {
      paths.push({
        from: currentPath[0],
        to: { row: r, col: c },
        path: currentPath,
        captures: currentCaptures,
        isJump: true
      });
    }
  }

  search(
    board,
    startRow,
    startCol,
    true,
    [{ row: startRow, col: startCol }],
    [],
    piece.type
  );

  return paths;
}

export function applyMove(board: BoardState, move: Move): BoardState {
  const newBoard = cloneBoard(board);
  const { from, to, captures } = move;

  const piece = newBoard[from.row][from.col];
  if (!piece) {
    throw new Error(`No piece at starting move square (${from.row}, ${from.col})`);
  }

  // Remove standard starting piece
  newBoard[from.row][from.col] = null;

  // Set standard landing piece
  let finalType = piece.type;
  if (piece.type === 'PAWN') {
    if ((piece.color === 'RED' && to.row === 0) || (piece.color === 'BLACK' && to.row === 7)) {
      finalType = 'KING';
    }
  }

  newBoard[to.row][to.col] = {
    ...piece,
    type: finalType
  };

  // Remove all captured pieces
  for (const cap of captures) {
    newBoard[cap.row][cap.col] = null;
  }

  return newBoard;
}

// Return true if game is over (no legal moves or no pieces left)
export function checkWinner(board: BoardState, turn: PlayerColor): PlayerColor | 'DRAW' | null {
  const activeMoves = findLegalMoves(board, turn);
  if (activeMoves.length === 0) {
    // If the active player has no moves, their opponent wins!
    return turn === 'RED' ? 'BLACK' : 'RED';
  }
  return null;
}
