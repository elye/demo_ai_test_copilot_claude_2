import { Board, GameState, Move, Piece, Player, Position, Square } from './types';

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));

  // Place black pieces (rows 0-2)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { player: 'black', type: 'man' };
      }
    }
  }

  // Place red pieces (rows 5-7)
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { player: 'red', type: 'man' };
      }
    }
  }

  return board;
}

export function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: 'red',
    moveHistory: [],
    winner: null,
    moveCount: 0,
  };
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(sq => (sq ? { ...sq } : null)));
}

export function cloneState(state: GameState): GameState {
  return {
    board: cloneBoard(state.board),
    currentPlayer: state.currentPlayer,
    moveHistory: [...state.moveHistory],
    winner: state.winner,
    moveCount: state.moveCount,
  };
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function opponent(player: Player): Player {
  return player === 'red' ? 'black' : 'red';
}

function getJumps(board: Board, from: Position, player: Player, isKing: boolean): Move[] {
  const moves: Move[] = [];
  const dirs = isKing ? [-1, 1] : player === 'red' ? [-1] : [1];

  for (const dr of dirs) {
    for (const dc of [-1, 1]) {
      const midRow = from.row + dr;
      const midCol = from.col + dc;
      const toRow = from.row + dr * 2;
      const toCol = from.col + dc * 2;
      if (!inBounds(toRow, toCol)) continue;
      const mid = board[midRow]?.[midCol];
      const dest = board[toRow][toCol];
      if (mid && mid.player === opponent(player) && dest === null) {
        moves.push({
          from,
          to: { row: toRow, col: toCol },
          captures: [{ row: midRow, col: midCol }],
        });
      }
    }
  }
  return moves;
}

function getSimpleMoves(board: Board, from: Position, player: Player, isKing: boolean): Move[] {
  const moves: Move[] = [];
  const dirs = isKing ? [-1, 1] : player === 'red' ? [-1] : [1];
  for (const dr of dirs) {
    for (const dc of [-1, 1]) {
      const toRow = from.row + dr;
      const toCol = from.col + dc;
      if (inBounds(toRow, toCol) && board[toRow][toCol] === null) {
        moves.push({ from, to: { row: toRow, col: toCol }, captures: [] });
      }
    }
  }
  return moves;
}

export function getLegalMoves(state: GameState): Move[] {
  const { board, currentPlayer } = state;
  const jumps: Move[] = [];
  const simples: Move[] = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece || piece.player !== currentPlayer) continue;
      const pos: Position = { row, col };
      const isKing = piece.type === 'king';
      jumps.push(...getJumps(board, pos, currentPlayer, isKing));
      simples.push(...getSimpleMoves(board, pos, currentPlayer, isKing));
    }
  }

  // If jumps exist, they are mandatory
  if (jumps.length > 0) {
    return expandMultiJumps(board, jumps, currentPlayer);
  }
  return simples;
}

function expandMultiJumps(board: Board, initialJumps: Move[], player: Player): Move[] {
  const result: Move[] = [];

  // currentBoard: board after the LAST step move was applied
  // currentPos: where the piece currently sits on currentBoard
  // originalFrom: the starting position (for the final Move record)
  // allCaptures: accumulated captures so far
  function recurse(
    currentBoard: Board,
    originalFrom: Position,
    currentPos: Position,
    allCaptures: Position[]
  ) {
    const piece = currentBoard[currentPos.row][currentPos.col]!;
    const isKing = piece.type === 'king';
    const further = getJumps(currentBoard, currentPos, player, isKing).filter(
      j => !allCaptures.some(c => c.row === j.captures[0].row && c.col === j.captures[0].col)
    );

    if (further.length === 0) {
      result.push({ from: originalFrom, to: currentPos, captures: allCaptures });
    } else {
      for (const next of further) {
        const stepMove: Move = { from: currentPos, to: next.to, captures: next.captures };
        const nextBoard = applyMoveToBoard(currentBoard, stepMove);
        recurse(nextBoard, originalFrom, next.to, [...allCaptures, ...next.captures]);
      }
    }
  }

  for (const jump of initialJumps) {
    // Apply the first jump step
    const stepMove: Move = { from: jump.from, to: jump.to, captures: jump.captures };
    const afterFirstJump = applyMoveToBoard(board, stepMove);
    recurse(afterFirstJump, jump.from, jump.to, jump.captures);
  }
  return result;
}

export function applyMoveToBoard(board: Board, move: Move): Board {
  const newBoard = cloneBoard(board);
  const piece = newBoard[move.from.row][move.from.col]!;
  newBoard[move.from.row][move.from.col] = null;
  newBoard[move.to.row][move.to.col] = { ...piece };

  for (const cap of move.captures) {
    newBoard[cap.row][cap.col] = null;
  }

  // Kinging
  if (piece.player === 'red' && move.to.row === 0) {
    newBoard[move.to.row][move.to.col]!.type = 'king';
  }
  if (piece.player === 'black' && move.to.row === 7) {
    newBoard[move.to.row][move.to.col]!.type = 'king';
  }

  return newBoard;
}

export function applyMove(state: GameState, move: Move): GameState {
  const newBoard = applyMoveToBoard(state.board, move);
  const nextPlayer = opponent(state.currentPlayer);
  const newState: GameState = {
    board: newBoard,
    currentPlayer: nextPlayer,
    moveHistory: [...state.moveHistory, move],
    winner: null,
    moveCount: state.moveCount + 1,
  };

  // Check for win/draw
  newState.winner = checkWinner(newState);
  return newState;
}

function checkWinner(state: GameState): GameState['winner'] {
  if (state.moveCount >= 200) return 'draw';
  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    // Current player cannot move — they lose
    return opponent(state.currentPlayer);
  }
  // Check if opponent has any pieces
  const currentPieces = state.board.flat().filter(
    sq => sq && sq.player === state.currentPlayer
  );
  if (currentPieces.length === 0) {
    return opponent(state.currentPlayer);
  }
  return null;
}

export function playGame(
  strategyRed: import('./types').Strategy,
  strategyBlack: import('./types').Strategy,
  maxMoves = 200
): GameState {
  let state = createInitialState();

  while (!state.winner && state.moveCount < maxMoves) {
    const strategy = state.currentPlayer === 'red' ? strategyRed : strategyBlack;
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      state = { ...state, winner: opponent(state.currentPlayer) };
      break;
    }
    const move = strategy.selectMove(state);
    state = applyMove(state, move);
  }

  if (!state.winner) {
    state = { ...state, winner: 'draw' };
  }

  return state;
}
