import { applyMove, createInitialState, getLegalMoves } from './board';
import type { GameResult, GameState, Strategy } from './types';

export interface PlayGameOptions {
  maxPlies?: number;
  initialState?: GameState;
}

export function playGame(redStrategy: Strategy, blackStrategy: Strategy, options: PlayGameOptions = {}): GameResult {
  const maxPlies = options.maxPlies ?? 300;
  let state = options.initialState ?? createInitialState();

  for (let ply = 0; ply < maxPlies && !state.winner; ply += 1) {
    const strategy = state.currentPlayer === 'red' ? redStrategy : blackStrategy;
    const legalMoves = getLegalMoves(state);

    if (legalMoves.length === 0) {
      state = { ...state, winner: state.currentPlayer === 'red' ? 'black' : 'red' };
      break;
    }

    const selectedMove = strategy.chooseMove(state);
    const move = selectedMove && legalMoves.some((legalMove) => JSON.stringify(legalMove) === JSON.stringify(selectedMove))
      ? selectedMove
      : legalMoves[0];

    state = applyMove(state, move);
  }

  if (!state.winner) {
    state = { ...state, winner: 'draw' };
  }

  const winner = state.winner;
  if (!winner) {
    throw new Error('Game ended without a winner or draw result.');
  }

  return {
    winner,
    moves: state.history,
    finalState: state,
  };
}
