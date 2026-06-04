import { Board, GameState, Move, Player, Position } from './types';

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) board[row][col] = { player: 'black', type: 'man' };
    }
  }
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) board[row][col] = { player: 'red', type: 'man' };
    }
  }
  return board;
}

export function createInitialState(): GameState {
  return { board: createInitialBoard(), currentPlayer: 'red', moveHistory: [], winner: null, moveCount: 0 };
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(sq => (sq ? { ...sq } : null)));
}

function inBounds(r: number, c: number) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
export function opponent(player: Player): Player { return player === 'red' ? 'black' : 'red'; }

function getJumps(board: Board, from: Position, player: Player, isKing: boolean): Move[] {
  const moves: Move[] = [];
  const dirs = isKing ? [-1, 1] : player === 'red' ? [-1] : [1];
  for (const dr of dirs) {
    for (const dc of [-1, 1]) {
      const mr = from.row + dr, mc = from.col + dc;
      const tr = from.row + dr * 2, tc = from.col + dc * 2;
      if (!inBounds(tr, tc)) continue;
      const mid = board[mr]?.[mc], dest = board[tr][tc];
      if (mid && mid.player === opponent(player) && dest === null) {
        moves.push({ from, to: { row: tr, col: tc }, captures: [{ row: mr, col: mc }] });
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
      const tr = from.row + dr, tc = from.col + dc;
      if (inBounds(tr, tc) && board[tr][tc] === null) {
        moves.push({ from, to: { row: tr, col: tc }, captures: [] });
      }
    }
  }
  return moves;
}

export function applyMoveToBoard(board: Board, move: Move): Board {
  const nb = cloneBoard(board);
  const piece = nb[move.from.row][move.from.col]!;
  nb[move.from.row][move.from.col] = null;
  nb[move.to.row][move.to.col] = { ...piece };
  for (const cap of move.captures) nb[cap.row][cap.col] = null;
  if (piece.player === 'red' && move.to.row === 0) nb[move.to.row][move.to.col]!.type = 'king';
  if (piece.player === 'black' && move.to.row === 7) nb[move.to.row][move.to.col]!.type = 'king';
  return nb;
}

function expandMultiJumps(board: Board, jumps: Move[], player: Player): Move[] {
  const result: Move[] = [];

  function recurse(cb: Board, originalFrom: Position, currentPos: Position, allCaptures: Position[]) {
    const piece = cb[currentPos.row][currentPos.col]!;
    const further = getJumps(cb, currentPos, player, piece.type === 'king').filter(
      j => !allCaptures.some(c => c.row === j.captures[0].row && c.col === j.captures[0].col)
    );
    if (further.length === 0) { result.push({ from: originalFrom, to: currentPos, captures: allCaptures }); }
    else for (const nx of further) {
      const nb = applyMoveToBoard(cb, { from: currentPos, to: nx.to, captures: nx.captures });
      recurse(nb, originalFrom, nx.to, [...allCaptures, ...nx.captures]);
    }
  }

  for (const j of jumps) {
    const nb = applyMoveToBoard(board, { from: j.from, to: j.to, captures: j.captures });
    recurse(nb, j.from, j.to, j.captures);
  }
  return result;
}

export function getLegalMoves(state: GameState): Move[] {
  const { board, currentPlayer } = state;
  const jumps: Move[] = [], simples: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.player !== currentPlayer) continue;
      const pos = { row: r, col: c }, isKing = p.type === 'king';
      jumps.push(...getJumps(board, pos, currentPlayer, isKing));
      simples.push(...getSimpleMoves(board, pos, currentPlayer, isKing));
    }
  }
  if (jumps.length > 0) return expandMultiJumps(board, jumps, currentPlayer);
  return simples;
}

export function applyMove(state: GameState, move: Move): GameState {
  const newBoard = applyMoveToBoard(state.board, move);
  const nextPlayer = opponent(state.currentPlayer);
  const newState: GameState = {
    board: newBoard, currentPlayer: nextPlayer,
    moveHistory: [...state.moveHistory, move],
    winner: null, moveCount: state.moveCount + 1,
  };
  const nextMoves = getLegalMoves(newState);
  if (nextMoves.length === 0) newState.winner = state.currentPlayer;
  else if (newState.moveCount >= 200) newState.winner = 'draw';
  else {
    const opp = newState.board.flat().filter(sq => sq && sq.player === state.currentPlayer);
    if (opp.length === 0) newState.winner = nextPlayer;
  }
  return newState;
}
