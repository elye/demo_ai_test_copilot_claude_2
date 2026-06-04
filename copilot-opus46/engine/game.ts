import { GameState, GameResult, GameOutcome, Player } from './types.js';
import { createInitialGameState, getLegalMoves, applyMove } from './board.js';
import { Strategy } from './strategy.js';

const MAX_MOVES = 300; // prevent infinite games

export async function playGame(
  redStrategy: Strategy,
  blackStrategy: Strategy,
  onMove?: (state: GameState) => void
): Promise<GameOutcome> {
  let state = createInitialGameState();

  while (state.moveCount < MAX_MOVES) {
    const legalMoves = getLegalMoves(state);

    if (legalMoves.length === 0) {
      // Current player has no moves — they lose
      const result =
        state.currentPlayer === Player.Red ? GameResult.BlackWins : GameResult.RedWins;
      return {
        result,
        moves: state.moveCount,
        reason: `${state.currentPlayer} has no legal moves`,
      };
    }

    const strategy = state.currentPlayer === Player.Red ? redStrategy : blackStrategy;
    const move = await strategy.pickMove(state, state.currentPlayer, legalMoves);

    // Validate the chosen move is legal
    const isLegal = legalMoves.some(
      m =>
        m.from.row === move.from.row &&
        m.from.col === move.from.col &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );

    if (!isLegal) {
      // Strategy returned an illegal move — it loses
      const result =
        state.currentPlayer === Player.Red ? GameResult.BlackWins : GameResult.RedWins;
      return {
        result,
        moves: state.moveCount,
        reason: `${strategy.name} made an illegal move`,
      };
    }

    state = applyMove(state, move);

    if (onMove) {
      onMove(state);
    }
  }

  // Max moves reached — draw
  return {
    result: GameResult.Draw,
    moves: state.moveCount,
    reason: 'Max moves reached',
  };
}
