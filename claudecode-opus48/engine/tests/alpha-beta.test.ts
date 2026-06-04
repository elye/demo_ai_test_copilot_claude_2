import { describe, expect, it } from 'vitest';
import { AlphaBetaStrategy, evaluate } from '../strategies/alpha-beta';
import {
  BOARD_SIZE,
  applyMove,
  createInitialState,
  getLegalMoves,
  getWinner,
} from '../board';
import { Board, Color, GameState, Move, Piece } from '../types';

/** Build an empty 8x8 board of nulls. */
function emptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null as Piece | null),
  );
}

/** True when two coords are equal. */
function sameCoord(a: [number, number], b: [number, number]): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/** Assert a move is among the legal moves for a state. */
function isLegal(state: GameState, move: Move): boolean {
  return getLegalMoves(state).some(
    (m) => sameCoord(m.from, move.from) && sameCoord(m.to, move.to),
  );
}

describe('AlphaBetaStrategy', () => {
  it('returns a legal move from the initial position', () => {
    const strat = new AlphaBetaStrategy(3);
    const state = createInitialState();
    const move = strat.chooseMove(state);
    expect(isLegal(state, move)).toBe(true);
  });

  it('implements the Strategy interface', () => {
    const strat = new AlphaBetaStrategy(3);
    expect(typeof strat.name).toBe('string');
    expect(strat.name).toBe('Alpha-Beta');

    const state = createInitialState();
    const move = strat.chooseMove(state);
    expect(Array.isArray(move.from)).toBe(true);
    expect(Array.isArray(move.to)).toBe(true);
    expect(Array.isArray(move.captures)).toBe(true);
    expect(Array.isArray(move.path)).toBe(true);
  });

  it('takes the only available jump (mandatory capture)', () => {
    // Red man at [5,2] can jump a black man at [4,3] landing on [3,4].
    const board = emptyBoard();
    board[5][2] = { color: 'red', kind: 'man' };
    board[4][3] = { color: 'black', kind: 'man' };
    const state: GameState = { board, turn: 'red' };

    const strat = new AlphaBetaStrategy(3);
    const move = strat.chooseMove(state);

    expect(move.captures.length).toBeGreaterThan(0);
    expect(sameCoord(move.from, [5, 2])).toBe(true);
    expect(sameCoord(move.to, [3, 4])).toBe(true);
  });

  it('picks the clearly-winning capture among multiple options', () => {
    // Red king at [4,3]. A black man at [3,4] can be jumped (-> [2,5]).
    // Red also has a quiet man elsewhere that could make a simple move,
    // but mandatory-capture forces the jump; verify AB still selects a
    // capture move that increases material.
    const board = emptyBoard();
    board[4][3] = { color: 'red', kind: 'king' };
    board[3][4] = { color: 'black', kind: 'man' };
    board[3][2] = { color: 'black', kind: 'man' };
    const state: GameState = { board, turn: 'red' };

    const strat = new AlphaBetaStrategy(3);
    const move = strat.chooseMove(state);

    expect(move.captures.length).toBeGreaterThan(0);
    // After the move red is still alive and black has fewer pieces.
    const after = applyMove(state, move);
    let blackCount = 0;
    for (const r of after.board) for (const c of r) if (c?.color === 'black') blackCount++;
    expect(blackCount).toBeLessThan(2);
  });

  it('chooses a forced win-in-one (endgame)', () => {
    // Red king at [4,3] jumps the last black man at [3,4] -> [2,5],
    // leaving black with no pieces => black has no legal moves => red wins.
    const board = emptyBoard();
    board[4][3] = { color: 'red', kind: 'king' };
    board[3][4] = { color: 'black', kind: 'man' };
    const state: GameState = { board, turn: 'red' };

    const strat = new AlphaBetaStrategy(3);
    const move = strat.chooseMove(state);

    const after = applyMove(state, move);
    // Black is to move now and has lost (no pieces / no moves).
    expect(getWinner(after)).toBe<Color>('red');
  });

  it('produces the optimal value consistent with plain minimax at depth 3', () => {
    // Constructed position where alpha-beta and full minimax must agree on
    // the chosen move's value. We compute plain minimax independently here.
    const board = emptyBoard();
    board[5][2] = { color: 'red', kind: 'man' };
    board[4][3] = { color: 'black', kind: 'man' };
    board[2][1] = { color: 'black', kind: 'man' };
    const state: GameState = { board, turn: 'red' };

    // Plain minimax (no pruning), depth 3, using the strategy's evaluate.
    function minimax(s: GameState, depth: number, color: Color): number {
      const moves = getLegalMoves(s);
      if (moves.length === 0) {
        return s.turn === color ? -1_000_000 - depth : 1_000_000 + depth;
      }
      if (depth <= 0) return evaluate(s, color);
      const maximizing = s.turn === color;
      let best = maximizing ? -Infinity : Infinity;
      for (const m of moves) {
        const v = minimax(applyMove(s, m), depth - 1, color);
        best = maximizing ? Math.max(best, v) : Math.min(best, v);
      }
      return best;
    }

    const rootValue = minimax(state, 3, 'red');

    const strat = new AlphaBetaStrategy(3);
    const chosen = strat.chooseMove(state);
    const chosenValue = minimax(applyMove(state, chosen), 2, 'red');

    expect(chosenValue).toBe(rootValue);
  });
});
