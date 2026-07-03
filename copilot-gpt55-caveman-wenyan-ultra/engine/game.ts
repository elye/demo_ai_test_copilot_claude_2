import { applyMove, countPieces, getLegalMoves, opponent, serializeBoard } from './board';
import type { BoardState, GameResult, Move, Player, Strategy } from './types';

export function playGame(red: Strategy, black: Strategy, initialBoard: BoardState, maxTurns = 300): GameResult {
  let board = initialBoard;
  let player: Player = 'red';
  const moves: Move[] = [];
  const seen = new Map<string, number>();

  for (let turns = 0; turns < maxTurns; turns += 1) {
    const legalMoves = getLegalMoves(board, player);
    if (legalMoves.length === 0 || countPieces(board, player) === 0) {
      return { winner: opponent(player), moves, turns };
    }

    const strategy = player === 'red' ? red : black;
    const selected = strategy.selectMove(board, player);
    const move = selected && legalMoves.some((legal) => samePath(legal, selected)) ? selected : legalMoves[0];
    board = applyMove(board, move);
    moves.push(move);

    const key = `${player}:${serializeBoard(board)}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
    if ((seen.get(key) ?? 0) >= 3) return { winner: 'draw', moves, turns: turns + 1 };
    player = opponent(player);
  }

  return { winner: 'draw', moves, turns: maxTurns };
}

function samePath(left: Move, right: Move): boolean {
  return left.path.length === right.path.length && left.path.every((position, index) => position.row === right.path[index].row && position.col === right.path[index].col);
}