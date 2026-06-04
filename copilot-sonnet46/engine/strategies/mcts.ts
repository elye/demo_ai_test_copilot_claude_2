import { Player, Board, GameState, Move, Strategy } from '../types';
import { getLegalMoves, applyMoveToBoard } from '../gameEngine';

function opp(p: Player): Player { return p === 'red' ? 'black' : 'red'; }

function evaluate(board: Board, player: Player): number {
  let score = 0;
  for (const row of board) {
    for (const piece of row) {
      if (piece === null) continue;
      if (piece.player === player) score++;
      else score--;
    }
  }
  return score;
}

function randomPlayout(state: GameState, originalPlayer: Player): number {
  let current: GameState = { ...state };
  for (let i = 0; i < 30; i++) {
    if (current.winner !== null) break;
    const moves = getLegalMoves(current);
    if (moves.length === 0) break;
    const move = moves[Math.floor(Math.random() * moves.length)];
    const newBoard = applyMoveToBoard(current.board, move);
    current = {
      board: newBoard,
      currentPlayer: opp(current.currentPlayer),
      moveHistory: [],
      winner: null,
      moveCount: current.moveCount + 1,
    };
  }
  return evaluate(current.board, originalPlayer);
}

export class MCTSStrategy implements Strategy {
  name = 'MCTS';

  selectMove(state: GameState): Move {
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      throw new Error('No legal moves available');
    }
    if (moves.length === 1) return moves[0];

    const SIMULATIONS = 1000;
    const originalPlayer = state.currentPlayer;
    const scores: number[] = new Array(moves.length).fill(0);
    const counts: number[] = new Array(moves.length).fill(0);

    for (let i = 0; i < SIMULATIONS; i++) {
      const idx = i % moves.length;
      const move = moves[idx];
      const newBoard = applyMoveToBoard(state.board, move);
      const nextState: GameState = {
        board: newBoard,
        currentPlayer: opp(originalPlayer),
        moveHistory: [],
        winner: null,
        moveCount: state.moveCount + 1,
      };
      scores[idx] += randomPlayout(nextState, originalPlayer);
      counts[idx]++;
    }

    let bestIdx = 0;
    let bestAvg = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      const avg = counts[i] > 0 ? scores[i] / counts[i] : -Infinity;
      if (avg > bestAvg) {
        bestAvg = avg;
        bestIdx = i;
      }
    }

    return moves[bestIdx];
  }
}
