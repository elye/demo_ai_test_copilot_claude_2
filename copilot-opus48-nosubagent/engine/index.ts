export * from "./types";
export {
  Board,
  applyMove,
  generateMoves,
  hasMoves,
  movesEqual,
  opponent,
  toIdx,
  toCoord,
  inBounds,
  isPlayable,
  isRed,
  isBlack,
  isKing,
  cellOwner,
} from "./board";
export { playGame } from "./game";
export type { GameRecord, PlayGameOptions } from "./game";
export { STRATEGIES, createStrategy, strategyNames } from "./strategies";
